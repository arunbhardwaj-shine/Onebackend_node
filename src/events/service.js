import dayjs from "dayjs";
import prisma from "../prisma/client.js";
import { getEventDate, getFormattedDate, getUploadedAt } from "../utils/datetime.js";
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
    event_end_date: dayjs(event.end_date).format("ddd MMM DD YYYY HH:mm:ss [GMT]ZZ"),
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

  return eventStartTime > currentTime && eventEndTime > currentTime ? 1 :
         currentTime > eventStartTime && eventEndTime > currentTime ? 2 : 0;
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

  const [events, pagination] = await getBaseSearchQuery(req, eventsQuery, ["heading"]);
  const updatedEvents = await Promise.all(events.map(processEvent));

  return { events: updatedEvents, pagination };
};

export const checkLiveEvent = async (requestedStatus) => {
  const userId = 28992555;

  if (requestedStatus !== undefined) {
    await updateUserActivity(userId, requestedStatus);
  }

  const upcomingEvents = await prisma.one_source_events.findMany({
    where: { live_status: { not: 1 }, mode: 1 },
    take: 2,
    orderBy: [{ date: "asc" }, { start_time: "asc" }],
  });

  const statusMap = {
    0: { code: 2, message: "Event is Live" },
    1: { code: 1, message: "Timer is Live" },
    3: { code: 3, message: "Event is ended" },
    4: { code: 4, message: "Preview video is live" },
  };

  const selectedEvent = upcomingEvents.find(ev => statusMap[ev.live_status]);
  
  if (!selectedEvent) {
    return {
      status: 200,
      code: 0,
      message: "No live event",
      data: [],
    };
  }

  const { code, message } = statusMap[selectedEvent.live_status];
  const processedEvent = await processEvent(selectedEvent);

  const enhancedEvent = {
    ...processedEvent,
    modifiedData: processedEvent.date,
    currentTime: new Date(),
    mode: selectedEvent.mode === 0 ? "Online" : "Offline",
    event_status_flag: getEventStatusFlag(selectedEvent),
    company_id: 0,
  };

  if (selectedEvent.real_event_id) {
    const company = await prisma.customevent.findFirst({
      where: { id: selectedEvent.real_event_id },
      select: { user_id: true },
    });
    if (company?.user_id) {
      enhancedEvent.company_id = company.user_id;
    }
  }

  return {
    status: 200,
    code,
    message: code === 1 ? "Upcoming Event" : message,
    data: { upcoming_event: enhancedEvent },
  };
};


export const checkLiveEventRD = async (req, eventCode = null) => {
    console.log(`Validating event code: ${eventCode}`);
    if (eventCode) {
      if (typeof eventCode !== 'string' || eventCode.length > 255) {
        return {
          status: 400,
          message: 'Invalid event code',
          errors: { eventCode: 'Event code must be a string up to 255 characters' },
        };
      }
    }

    const { type } = req.query;

    const selectFields = {
      id: true,
      title: true,
      live_status: true,
      streaming_url: true,
      location: true,
      poster_url: true,
      created_at: true,
      dateStart: true,
      dateEnd: true,
      user_id: true,
      dateStartHour: true,
      dateStartMin: true,
      dateEndHour: true,
      dateEndMin: true,
    };

    let whereCondition = {};
    if (eventCode) {
      whereCondition.event_code = eventCode;
    }

    const upcomingEvents = await prisma.customevent.findMany({
      select: selectFields,
      where: whereCondition,
      orderBy: { created_at: 'desc' },
      // include: {
      //   timezoneRelation: {
      //     select: {
      //       timezone_name: true,
      //       country_timezone: true,
      //     },
      //   },
      // },
    });

    console.log(upcomingEvents,'upcomingEvents');
    

    if (upcomingEvents.length === 0) {
      return {
        status: 200,
        message: 'Event Not Found',
        code: 0,
        data: [],
      };
    }

    // Format the events (reusing logic from processEvent)
    const formattedEvents = await Promise.all(
      upcomingEvents.map(async (event) => {
        const startTime = `${event.dateStartHour.toString().padStart(2, '0')}:${event.dateStartMin.toString().padStart(2, '0')}`;
        const endTime = `${event.dateEndHour.toString().padStart(2, '0')}:${event.dateEndMin.toString().padStart(2, '0')}`;
        
        const baseEvent = {
          id: event.id,
          real_event_id: event.id,
          title: event.title,
          live_status: event.live_status,
          streaming_url: event.streaming_url,
          address: event.location,
          poster_url: event.poster_url,
          timezone_name: event.timezoneRelation?.timezone_name,
          timezone: event.timezoneRelation?.country_timezone,
          created_at: event.created_at,
          date: dayjs(event.dateStart).format('YYYY-MM-DD'),
          eventDate: dayjs(event.dateStart).format('YYYY-MM-DD'),
          end_date: dayjs(event.dateEnd).format('YYYY-MM-DD'),
          company_id: event.user_id,
          start_time: startTime,
          end_time: endTime,
        };

        // Reuse the existing processEvent logic
        return processEvent(baseEvent);
      })
    );

    // Determine event status with priority
    let statusPriority = [2, 1, 3, 4];
    if (type) {
      statusPriority.push(0);
    }

    let selectedEvent = null;
    let eventStatus = 0;

    for (const status of statusPriority) {
      selectedEvent = formattedEvents.find(event => event.live_status === status);
      if (selectedEvent) {
        eventStatus = status;
        break;
      }
    }

    if (eventStatus === 0 && !type) {
      return {
        status: 200,
        message: 'No live event',
        code: 0,
        data: [],
      };
    }

    // Apply additional processing (similar to processUpcomingEvent)
    if (selectedEvent) {
      selectedEvent = {
        ...selectedEvent,
        event_status_flag: getEventStatusFlag(selectedEvent),
        mode: 'Offline', // Assuming default mode
        modifiedData: selectedEvent.date,
        currentTime: new Date(),
      };
    }

    const data = { upcoming_event: selectedEvent || [] };
    const message = eventStatus === 1 ? 'Upcoming Event' : 'Event is live';

    return {
      status: 200,
      message,
      code: eventStatus,
      data,
    };


};

