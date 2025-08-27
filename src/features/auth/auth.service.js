import prisma from "../../database/prisma/client.js";
// import { sendRequestLumen } from "../utils/request.js";

import { getEventTime, getEventTimeZone } from "../../core/utils/eventTime.js";
import { formatLoginResponse, generateToken } from "../../core/utils/shared.js";
import { sendRequestLumen } from "../../core/utils/request.js";

export const login = async (email, password, userAgent, ipAddress) => {
  const logindata = {
    method: "docintel_login",
    username: email,
    password: password,
    device: "web",
    App_used: "OneSource",
  };
  const decode = await sendRequestLumen(logindata, "docintel_login");

  if (!decode?.success || decode.login_status !== 1) {
    return { status: 400, message: "error", error: "Invalid password" };
  }

  const user = await prisma.users.findUnique({ where: { id: decode.user_id } });
  if (!user) return { status: 400, message: "User not found" };

  const token = generateToken(user.id);
  const event_id = await loginEventData(decode.user_id, userAgent, ipAddress);
  return formatLoginResponse(decode, token, event_id);
};

export async function loginEventData(userId, userAgent, ipAddress) {
  const upComingEvent = await prisma.one_source_events.findFirst({
    where: { real_event_id: { not: 0 }, mode: 1, live_status: { not: 0 } },
    orderBy: [{ date: "asc" }, { start_time: "asc" }],
  });

  if (!upComingEvent) return null;

  const currentDateTime = new Date();
  const customEvent = await prisma.customevent.findUnique({
    where: { id: upComingEvent.real_event_id },
  });

  if (!customEvent) return null;

  const eventStart = new Date(
    `${customEvent.dateStart}T${customEvent.dateStartHour}:${customEvent.dateStartMin}:00`
  );
  const eventEnd = new Date(
    `${customEvent.dateEnd}T${customEvent.dateEndHour}:${customEvent.dateEndMin}:00`
  );

  if (currentDateTime >= eventStart && currentDateTime <= eventEnd) {
    return await prisma.one_source_event_logins.create({
      data: {
        user_id: userId,
        event_id: customEvent.id,
        login_time: currentDateTime,
        user_agent: userAgent,
        ip_address: ipAddress || "0.0.0.0",
      },
    });
  }
  return null;
}

export async function logout(eventId, userId, speed, userAgent, ipAddress) {
  userId = Number(userId);
  eventId = Number(eventId);

  const loginRecord = await prisma.one_source_event_logins.findFirst({
    where: { event_id: eventId, user_id: userId },
    orderBy: { id: "desc" },
  });

  const extraDetails = loginRecord?.extra_details
    ? JSON.parse(loginRecord.extra_details)
    : {};
  if (speed) {
    extraDetails.speed = speed;
  } else {
    extraDetails.logout = new Date().toISOString();
  }

  if (loginRecord) {
    await prisma.one_source_event_logins.update({
      where: { id: loginRecord.id },
      data: { extra_details: JSON.stringify(extraDetails) },
    });
  } else {
    await prisma.one_source_event_logins.create({
      data: {
        user_id: userId,
        event_id: eventId,
        user_agent: userAgent,
        ip_address: ipAddress,
        extra_details: JSON.stringify({ speed }),
      },
    });
  }

  return { status: 200, message: "Logout Successful" };
}

export async function logoutFromLive(eventId, userId) {
  const loginRecord = await prisma.one_source_event_logins.findFirst({
    where: { event_id: eventId, user_id: userId },
    orderBy: { id: "desc" },
  });

  if (loginRecord) {
    const extraDetails = loginRecord.extra_details
      ? JSON.parse(loginRecord.extra_details)
      : {};
    if (!extraDetails.logout) {
      extraDetails.logout = new Date().toISOString();
    }

    await prisma.one_source_event_logins.update({
      where: { id: loginRecord.id },
      data: { extra_details: JSON.stringify(extraDetails) },
    });
  }

  return { status: 200, message: "Logout Successful" };
}

export const checkPasswordLink = async (email, token, user_id, LangCode) => {
  if (!email || !token)
    return { status: 400, success: false, message: "Invalid input" };

  const decode = await sendRequestLumen(
    {
      method: "docintel_login",
      username: email,
      password: token,
      device: "web",
      LangCode,
    },
    "docintel_login"
  );

  return decode.login_status === 2
    ? { status: 200, success: false, message: "LINK_EXPIRED" }
    : { status: 200, success: true, message: "done" };
};

export const changePassword = async (email, password, token, user_id) => {
  if (!email || !password || !token)
    return { status: 400, success: false, message: "Invalid input" };

  const decode = await sendRequestLumen(
    {
      method: "docintel_login",
      username: email,
      password: token,
      device: "web",
    },
    "docintel_login"
  );

  if (!decode.success)
    return { status: 400, success: false, message: "LINK_EXPIRED" };

  const changeRes = await sendRequestLumen(
    {
      method: "change_password_docdirect",
      emailid: email,
      new_password: password,
    },
    "change_password_docdirect"
  );

  return {
    status: 200,
    success: changeRes.success,
    message: changeRes.message,
  };
};

export const oneClickLogin = async (user_id, userAgent, ipAddress) => {
  const trailUserId = user_id.slice(4, -2);
  const decode = await sendRequestLumen(
    {
      method: "docintel_login",
      username: "",
      password: "",
      App_used: "OneSource",
      device: "web",
      trailuserid: trailUserId,
    },
    "docintel_login"
  );

  if (!decode.success || decode.success !== 1) {
    return {
      status: 400,
      success: false,
      message: decode.success ? "Not a valid user" : "Invalid password",
    };
  }

  const user = await prisma.users.findFirst({ where: { id: decode.user_id } });
  const token = generateToken(user.id);
  const eventData = await loginEventData(decode.user_id, userAgent, ipAddress);

  return formatLoginResponse(decode, token, eventData);
};

export const register = async (
  email,
  name,
  country,
  consent,
  userAgent,
  ipAddress
) => {
  if (!email || !name || !country || consent === undefined) {
    return { status: 400, success: false, message: "Invalid input" };
  }

  const details = await sendRequestLumen(
    {
      method: "registration",
      speciality: "",
      docintel_user: 1,
      name,
      emailid: email,
      device_id: "12311",
      social_login: 0,
      push_token: "123",
      country,
      consent,
      certify: 0,
      LangCode: "en",
      App_used: "OneSource",
    },
    "registration"
  );

  if (!details.success)
    return {
      status: 400,
      success: false,
      message: "Email address already exists.",
    };

  const user = await prisma.users.findFirst({ where: { id: details.user_id } });
  const token = generateToken(user.id);
  const eventData = await loginEventData(details.user_id, userAgent, ipAddress);

  return {
    status: 200,
    success: true,
    message: "register",
    data: details,
    token,
    event_id: eventData?.id || 0,
    event_code: eventData?.event_code || "",
  };
};

export async function storeLoginDataFromLiveStreaming(
  userId = 0,
  userAgent,
  speed,
  ipAddress,
  real_event_id
) {
  const upComingEvent = await prisma.one_source_events.findFirst({
    where: {
      real_event_id: { not: 0 },
      mode: 1,
      // live_status: { not: 0 },
    },
    select: {
      id: true,
      heading: true,
      article: true,
      date: true,
      end_date: true,
      start_time: true,
      is_registered: true,
      end_time: true,
      image_url: true,
      link: true,
      timezone: true,
      address: true,
      mode: true,
      real_event_id: true,
      list_timezones: { select: { timezone_name: true } },
    },
    orderBy: [{ date: "asc" }, { start_time: "asc" }],
  });

  const event_id = upComingEvent?.real_event_id || real_event_id;
  const currentDateTime = new Date(
    getEventTime(await getEventTimeZone(event_id))
  );
  const customEvent = await prisma.customevent.findUnique({
    where: { id: event_id },
    select: {
      id: true,
      user_id: true,
      event_code: true,
      dateStart: true,
      dateEnd: true,
      dateStartHour: true,
      dateStartMin: true,
      dateEndHour: true,
      dateEndMin: true,
    },
  });

  if (!customEvent) return { status: "data not found" };

  const eventStartDateTime = new Date(
    `${customEvent.dateStart} ${customEvent.dateStartHour}:${customEvent.dateStartMin}`
  );
  eventStartDateTime.setMinutes(eventStartDateTime.getMinutes() - 2);
  const eventEndDateTime = new Date(
    `${customEvent.dateEnd} ${customEvent.dateEndHour}:${customEvent.dateEndMin}`
  );

  let doesEntryExist = await prisma.one_source_event_logins.findFirst({
    where: { user_id: userId, event_id: customEvent.id },
    orderBy: { login_time: "desc" },
  });

  if (!doesEntryExist) {
    const createdLogin = await prisma.one_source_event_logins.create({
      data: {
        user_id: userId,
        event_id: customEvent.id,
        login_time: currentDateTime,
        user_agent: userAgent,
        ip_address: ipAddress || "0.0.0.0",
        extra_details: JSON.stringify(speed ? { speed } : {}),
      },
    });

    return {
      ...customEvent,
      status: "created",
      eventDate: customEvent.dateStart,
      company_id: customEvent.user_id,
    };
  }

  if (ipAddress && doesEntryExist.ip_address === "0:0:0:0") {
    doesEntryExist.ip_address = ipAddress;
  }

  const previousObj = doesEntryExist.extra_details
    ? JSON.parse(doesEntryExist.extra_details)
    : {};
  if (speed && !isNaN(speed)) {
    previousObj.speed = speed;
    doesEntryExist.extra_details = JSON.stringify(previousObj);
  }

  await prisma.one_source_event_logins.update({
    where: { id: doesEntryExist.id },
    data: {
      ip_address: doesEntryExist.ip_address,
      extra_details: doesEntryExist.extra_details,
    },
  });

  return {
    ...customEvent,
    status: "update",
    eventDate: customEvent.dateStart,
    company_id: customEvent.user_id,
  };
}

export async function storeFirebaseId(userId, firebaseId) {
  const user = await prisma.users.findUnique({
    where: { id: userId },
  });

  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  // Update firebase_id
  await prisma.users.update({
    where: { id: userId },
    data: { firebase_id: firebaseId },
  });

  return { message: "Firebase ID stored successfully" };
}
