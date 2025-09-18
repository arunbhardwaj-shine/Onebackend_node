import dayjs from "dayjs";
import prisma from "../../database/prisma/client.js";
import {
  getEventDate,
  getFormattedDate,
  getUploadedAt,
} from "../../core/utils/datetime.js";
import {
  getBaseSearchQuery,
  getImageUrl,
  getTopViewedItem,
} from "../../core/utils/helper.js";
import {
  getCurrentEventStatus,
  getDaysLeft,
  getDaysProgressPercentage,
  getTotalDays,
} from "./eventService.js";
const processEvent = async (event, allCountsData, groupedCounts) => {
  const startTime = event.start_time.toISOString().slice(11, 16);
  const endTime = event.end_time.toISOString().slice(11, 16);
  const formattedDate = dayjs(event.date).format("YYYY-MM-DD");
  const formattedEndDate = dayjs(event.end_date).format("YYYY-MM-DD");

  return {
    ...event,
    totalUniqueViews: groupedCounts || 0,
    totalViews: allCountsData || 0,
    image_url: getImageUrl(event.image_url, "event_images"),
    event_image: getImageUrl(event.image_url, "event_images"),
    thumbnail: getImageUrl(event.image_url, "event_images"),
    total_days: getTotalDays(event.date, event.created_at),
    days_progress_percentage: await getDaysProgressPercentage(event),
    days_left: getDaysLeft(event.date),
    uploaded_at: getUploadedAt(event.created_at),
    formatted_date: getFormattedDate(event.created_at),
    current_event_status: await getCurrentEventStatus(event),
    modified_date: dayjs(event.end_date).format("ddd MMM DD YYYY HH:mm:ss"),
    time: `${startTime} - ${endTime} ${event.timezone}`,
    start_time: startTime,
    end_time: endTime,
    created_at: dayjs(event.created_at).format("MMMM DD . YYYY"),
    current_time: dayjs().format("YYYY-MM-DD HH:mm:ss"),
    event_date: getEventDate(event),
    event_date_only: dayjs(event.date).format("DD.MMM.YYYY"),
    event_end_date: dayjs(event.end_date).format(
      "ddd MMM DD YYYY HH:mm:ss [GMT]ZZ"
    ),
    date: formattedDate,
    end_date: formattedEndDate,
  };
};

export const getEventById = (id, createdById) =>
  prisma.one_source_events.findFirst({
    where: { id: Number(id), user_id: createdById },
  });

export const getAllEvents = async (req, createdById) => {
  const body = req.body || {};
  const select = {
    id: true,
    heading: true,
    date: true,
    end_date: true,
    start_time: true,
    end_time: true,
    mode: true,
    image_url: true,
    live_status: true,
    created_at: true,
    poster_url: true,
    timezone: true,
    address: true,
  };

  const { where, pagination, meta } = getBaseSearchQuery(req, ["heading"], {
    user_id: createdById,
  });

  const [liveEvents, nonLiveEvents, total] = await Promise.all([
    prisma.one_source_events.findMany({
      where: { ...where, mode: 1 },
      select,
      orderBy: { created_at: "desc" },
    }),
    prisma.one_source_events.findMany({
      where: { ...where, NOT: { mode: 1 } },
      select,
      orderBy: { created_at: "desc" },
      ...pagination,
    }),
    prisma.one_source_events.count({ where }),
  ]);

  const events = [...liveEvents, ...nonLiveEvents];

  const trackingData = await getTopViewedItem(events, "Event", body);

  const updatedEvents = await Promise.all(
    events.map(async (event) =>
      processEvent(
        event,
        trackingData.allCountsData[event.id],
        trackingData.groupedCounts[event.id]
      )
    )
  );

  return {
    events: updatedEvents,
    filter: await getFilters(),
    pagination: {
      current_page: meta.page,
      per_page: meta.perPage,
      total,
      last_page: Math.ceil(total / meta.perPage),
    },
  };
};


export const createOrUpdateEvent = async (data, id = null, createdById) => {
  const isRegistered = data.is_registered === "Yes" || data.is_registered === 1;

  const eventData = {
    heading: data.heading,
    article: data.article || "",
    date: new Date(data.date),
    end_date: new Date(data.event_end_date),
    timezone: data.timezone,
    start_time: new Date(`${data.date}T${data.start_time}:00Z`),
    end_time: new Date(`${data.date}T${data.end_time}:00Z`),
    address: data.address,
    image_url: data.image_url,
    is_registered: isRegistered ? 1 : 0,
    link: isRegistered ? data.link || "" : "",
    user_id: createdById,
  };

  const updatedEvent = await prisma.$transaction(async (tx) => {
    const event = await tx.one_source_events.upsert({
      where: { id: parseInt(id) || -1, user_id: createdById },
      update: eventData,
      create: eventData,
    });

    if (data.event_material?.length) {
      const materialPromises = data.event_material.map((material) =>
        tx.one_source_event_materials.upsert({
          where: { id: material.id || -1 },
          update: {
            file_type: material.file_type,
            title: material.title,
            event_url: material.event_url,
            description: material.description || null,
          },
          create: {
            event_id: event.id,
            file_type: material.file_type,
            title: material.title,
            event_url: material.event_url,
            description: material.description || null,
          },
        })
      );

      const updatedMaterials = await Promise.all(materialPromises);
      const updatedMaterialIds = updatedMaterials.map((m) => m.id);

      await tx.one_source_event_materials.updateMany({
        where: {
          event_id: event.id,
          id: { notIn: updatedMaterialIds },
          deleted_at: null,
        },
        data: {
          deleted_at: new Date(),
        },
      });
    }

    return tx.one_source_events.findUnique({
      where: { id: event.id },
      include: {
        one_source_event_materials: {
          where: { deleted_at: null },
        },
      },
    });
  });

  return updatedEvent;
};

export const deleteEvent = async (id, createdById) => {
  const event = await prisma.one_source_events.findUnique({
    where: { id: Number(id), user_id: createdById },
  });

  if (!event) {
    throw new Error("Event not found");
  }

  return prisma.one_source_events.update({
    where: { id: Number(id) },
    data: {
      deleted_at: new Date(),
    },
  });
};

async function getFilters() {
  const filterDateResult = await prisma.one_source_events.findMany({
    select: { date: true },
    distinct: ["date"],
    orderBy: { date: "desc" },
  });

  const filterAddressResult = await prisma.one_source_events.findMany({
    select: { address: true },
    distinct: ["address"],
    orderBy: { address: "asc" },
  });

  const filterDate = [
    ...new Set(
    filterDateResult.map((event) => new Date(event.date).toISOString().slice(0, 10))
  )];
  const filterAddress = [
    ...new Set(
    filterAddressResult.map((event) => event.address)
  )];

  return {
    Location: filterAddress,
    Date: filterDate,
    Status: ["Live", "Upcoming", "Ended"],
  };
}

