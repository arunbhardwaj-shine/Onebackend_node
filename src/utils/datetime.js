import dayjs from "dayjs";

function formatDateTime(createdAt, options = {}) {
  if (!createdAt) return null;

  const date = new Date(createdAt);
  if (isNaN(date)) return null;

  const datePart = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: options.longMonth ? "long" : "2-digit",
    year: "numeric",
  });

  const timePart = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return { datePart, timePart };
}

function getUploadedAt(createdAt) {
  const formatted = formatDateTime(createdAt);
  if (!formatted) return null;
        // "modified_date": "Thu Oct 02 2025 14:30:00 GMT+0530",

  return `${formatted.datePart.replace(/\//g, ".")} <span class='divide-line'>|</span> ${formatted.timePart} `;
}

function getFormattedDate(createdAt) {

  const formatted = formatDateTime(createdAt, { longMonth: true });
  if (!formatted) return "NA";
  return `${formatted.datePart} ${formatted.timePart}`;
}


 function getEventDate(event) {
  if (!event?.date) return "";

  const startDate = dayjs(event.date);
  if (!event?.end_date) {
    return startDate.format("MMMM DD . YYYY");
  }

  const endDate = dayjs(event.end_date);

  if (startDate.isSame(endDate, "day")) {
    return startDate.format("MMMM DD . YYYY");
  }

  if (startDate.month() === endDate.month() && startDate.year() === endDate.year()) {
    return `${startDate.format("MMMM DD")}-${endDate.format("DD . YYYY")}`;
  }

  if (startDate.year() === endDate.year()) {
    return `${startDate.format("MMMM DD")}-${endDate.format("MMMM DD . YYYY")}`;
  }

  return `${startDate.format("MMMM DD . YYYY")} - ${endDate.format("MMMM DD . YYYY")}`;
}
export { formatDateTime, getUploadedAt, getFormattedDate, getEventDate };