import prisma from "../prisma/client.js";
import { getBaseSearchQuery, getTopViewedItem } from "../utils/helper.js";
export async function getEventById(id) {
  return prisma.one_source_events.findUnique({ where: { id: Number(id) } });
}
export const getAllEvents = async (req, id = null) => {
  if (id) {
    const event = await prisma.one_source_events.findUnique({
      where: { id: Number(id) },
    });
    return event || null;
  }

  let eventsQuery = await prisma.one_source_events.findMany();

  const [events, pagination] = await getBaseSearchQuery(req, eventsQuery, [
    "heading",
  ]);

  const eventData = await getTopViewedItem(events, "Event");

  const updatedEvents = events.map((event) => ({
    ...event,
    totalUniqueViews: eventData.groupedCounts[event.id] || 0,
    totalViews: eventData.allCountsData[event.id] || 0,
  }));

  return { events: updatedEvents, pagination };
};

export const deleteEvent = async (id) => {
  return prisma.one_source_events.delete({ where: { id: Number(id) } });
};
