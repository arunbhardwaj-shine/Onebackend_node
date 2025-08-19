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
  return `${formatted.datePart.replace(/\//g, ".")} <span class='divide-line'>|</span> ${formatted.timePart}`;
}

function getFormattedDate(createdAt) {
  const formatted = formatDateTime(createdAt, { longMonth: true });
  if (!formatted) return "NA";
  return `${formatted.datePart} ${formatted.timePart}`;
}

export { formatDateTime, getUploadedAt, getFormattedDate };