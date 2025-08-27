// /src/services/eventService.js
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import timezone from "dayjs/plugin/timezone.js";
import isSameOrAfter from "dayjs/plugin/isSameOrAfter.js";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore.js";
import duration from "dayjs/plugin/duration.js";
import prisma from "../../database/prisma/client.js";

[utc, timezone, isSameOrAfter, isSameOrBefore, duration].forEach(p => dayjs.extend(p));

export async function getCurrentEventStatus({ date, end_date, start_time, end_time }) {
  const now = dayjs();
  const start = dayjs(`${dayjs(date).format("YYYY-MM-DD")} ${dayjs(start_time).format("HH:mm:ss")}`);
  const end = dayjs(`${dayjs(end_date).format("YYYY-MM-DD")} ${dayjs(end_time).format("HH:mm:ss")}`);

  if (now.isSameOrAfter(start) && now.isSameOrBefore(end)) return "Live";
  return now.isBefore(start) ? "Upcoming" : "Ended";
}

export const getDaysLeft = date => Math.max(dayjs(date).diff(dayjs(), "day"), 0);

export const getTotalDays = (date, created_at) =>
  dayjs(date.toISOString()).isAfter(dayjs()) ? dayjs(date).diff(dayjs(created_at.toISOString()), "day") : 0;

export async function getDaysProgressPercentage({ real_event_id, date, created_at }) {
  let eventDate, startDate;
  if (real_event_id) {
    const e = await prisma.customevent.findUnique({
      where: { id: real_event_id },
      select: { dateStart: true, dateStartHour: true, dateStartMin: true, created_at: true }
    });
    if (!e) return 0;
    eventDate = dayjs(`${dayjs(e.dateStart).format("YYYY-MM-DD")} ${e.dateStartHour}:${e.dateStartMin}`);
    startDate = dayjs(e.created_at);
  } else {
    eventDate = dayjs(date);
    startDate = dayjs(created_at);
  }

  const now = dayjs();
  if (now.isSameOrAfter(eventDate)) return 100;

  const total = eventDate.diff(startDate, "day");
  const passed = now.diff(startDate, "day");
  return total ? Math.min(100, Math.round((passed / total) * 100)) : 0;
}

export const getCurrentTime = () => dayjs().format("YYYY-MM-DD HH:mm:ss");

export function getEventEndDate(e) {
  if (!e?.end_date) return "";
  return dayjs(e.end_date)
    .hour(dayjs(e.end_time, "HH:mm:ss").hour())
    .minute(dayjs(e.end_time, "HH:mm:ss").minute())
    .second(dayjs(e.end_time, "HH:mm:ss").second())
    .tz("Asia/Kolkata")
    .format("ddd MMM DD YYYY HH:mm:ss [GMT]Z");
}

export const getEventDateOnly = e => (e?.date ? dayjs(e.date).format("DD.MMM.YYYY") : "");

export function getTime(e) {
  try {
    const s = e?.start_time ? dayjs(e.start_time, "HH:mm:ss").format("HH:mm") : "";
    const t = e?.end_time ? dayjs(e.end_time, "HH:mm:ss").format("HH:mm") : "";
    return s && t ? `${s} - ${t} ${e?.timezone || ""}` : s || t;
  } catch {
    return "";
  }
}