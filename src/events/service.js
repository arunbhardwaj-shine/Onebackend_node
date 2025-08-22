import dayjs from "dayjs";
import prisma from "../prisma/client.js";
import {
  getEventDate,
  getFormattedDate,
  getUploadedAt,
} from "../utils/datetime.js";
import {
  getBaseSearchQuery,
  getImageUrl,
  getTopViewedItem,
} from "../utils/helper.js";
import {
  getCurrentEventStatus,
  getDaysLeft,
  getDaysProgressPercentage,
  getTotalDays,
} from "./eventService.js";
// Shared utility function for event processing
const processEvent = async (event) => {
  const startTime = event.start_time.toISOString().slice(11, 16);
  const endTime = event.end_time.toISOString().slice(11, 16);
  const formattedDate = dayjs(event.date).format("YYYY-MM-DD");
  const formattedEndDate = dayjs(event.end_date).format("YYYY-MM-DD");

  const eventData = await getTopViewedItem([event], "Event");

  return {
    ...event,
    totalUniqueViews: eventData.groupedCounts[event.id] || 0,
    totalViews: eventData.allCountsData[event.id] || 0,
    image_url: getImageUrl(event.image_url, "event_images"),
    event_image: getImageUrl(event.image_url, "event_images"),
    thumbnail: getImageUrl(event.image_url, "event_images"),
    total_days: getTotalDays(event.date, event.created_at),
    days_progress_percentage: await getDaysProgressPercentage(event),
    days_left: getDaysLeft(event.date),
    uploaded_at: getUploadedAt(event.created_at),
    formatted_date: getFormattedDate(event.created_at),
    current_event_status: await getCurrentEventStatus(event),
    modified_date: getFormattedDate(event.created_at),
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

const updateUserActivity = async (userId, requestedStatus) => {
  const currentTime = new Date();
  const userActivity = await prisma.one_source_user_activity.findFirst({
    where: { user_id: userId },
  });

  const data = {
    status: requestedStatus,
    last_update: currentTime,
    ...(requestedStatus === "0" ? { logout_time: currentTime } : {}),
  };

  if (userActivity) {
    await prisma.one_source_user_activity.update({
      where: { id: userActivity.id },
      data,
    });
  } else {
    await prisma.one_source_user_activity.create({
      data: { user_id: userId, ...data },
    });
  }
};

const getEventStatusFlag = (event) => {
  const eventStartTime = dayjs(event.start_time, "HH:mm:ss").unix();
  const eventEndTime = dayjs(event.end_time, "HH:mm:ss").unix();
  let currentTime = dayjs().unix();

  if ([384, 383].includes(event.real_event_id)) {
    currentTime = dayjs().subtract(5, "hour").unix();
  }

  return eventStartTime > currentTime && eventEndTime > currentTime
    ? 1
    : currentTime > eventStartTime && eventEndTime > currentTime
    ? 2
    : 0;
};

export const getAllEvents = async (req, id = null) => {
  const search = req.query.q || "";
  const eventsQuery = await prisma.one_source_events.findMany({
    select: {
      id: true,
      heading: true,
      created_at: true,
      end_date: true,
      image_url: true,
      date: true,
      start_time: true,
      end_time: true,
      timezone: true,
      live_status: true,
      mode: true,
      address: true,
      poster_url: true,
    },
    where: {
      ...(!!search && { OR: [{ heading: { contains: search } }] }),
    },
  });

  const [events, pagination] = await getBaseSearchQuery(req, eventsQuery, [
    "heading",
  ]);
  const updatedEvents = await Promise.all(events.map(processEvent));

  return { events: updatedEvents, pagination };
};

export const createOrUpdateEvent = async (data, id = null, userId) => {
  return await prisma.$transaction(async (tx) => {
    let event;

    const eventDate = new Date(data.date); // e.g., 2025-09-20

    // Combine date with time
    const startTimeISO = new Date(
      `${eventDate.toISOString().split("T")[0]}T${data.start_time}:00Z`
    );
    const endTimeISO = new Date(
      `${eventDate.toISOString().split("T")[0]}T${data.end_time}:00Z`
    );

    if (id) {
      event = await one_source_events.findUnique({
        where: { id: parseInt(id) },
      });
      if (!event) throw new Error("Event not found");

      event = await one_source_events.update({
        where: { id: parseInt(id) },
        data: {
          heading: data.heading,
          article: data.article || "",
          date: new Date(data.date),
          end_date: new Date(data.event_end_date),
          timezone: data.timezone,
          start_time: startTimeISO,
          end_time: endTimeISO,
          address: data.address,
          image_url: data.image_url,
          is_registered: data.is_registered === "Yes" ? 1 : data.is_registered === 1 ? 1 : 0,
          link: data.is_registered === "Yes" || data.is_registered === 1 ? data.link || "" : "",
          user_id: userId,
        },
      });
    } else {
      event = await tx.one_source_events.create({
        data: {
          heading: data.heading,
          article: data.article || "",
          date: new Date(data.date),
          end_date: new Date(data.event_end_date),
          timezone: data.timezone,
          start_time: startTimeISO,
          end_time: endTimeISO,
          address: data.address,
          image_url: data.image_url,
          is_registered: data.is_registered === "Yes" ? 1 : data.is_registered === 1 ? 1 : 0,
          link: data.is_registered === "Yes" || data.is_registered === 1 ? data.link || "" : "",
          user_id: userId,
        },
      });
    }

    const incomingMaterialIds = [];

    if (data.event_material?.length) {
      for (const material of data.event_material) {
        let eventMaterial;

        if (material.id) {
          eventMaterial = await tx.one_source_event_materials.findFirst({
            where: { id: material.id, event_id: event.id },
          });
        }

        if (eventMaterial) {
          eventMaterial = await tx.one_source_event_materials.update({
            where: { id: material.id },
            data: {
              file_type: material.file_type,
              title: material.title,
              event_url: material.event_url,
              description: material.description || null,
            },
          });
        } else {
          eventMaterial = await tx.one_source_event_materials.create({
            data: {
              event_id: event.id,
              file_type: material.file_type,
              title: material.title,
              event_url: material.event_url,
              description: material.description || null,
            },
          });
        }

        incomingMaterialIds.push(eventMaterial.id);
      }

      await tx.one_source_event_materials.deleteMany({
        where: {
          event_id: event.id,
          id: { notIn: incomingMaterialIds },
        },
      });
    }

    const eventWithMaterials = await one_source_events.findUnique({
      where: { id: event.id },
      include: { eventMaterial: true },
    });

    return eventWithMaterials;
  });
};
