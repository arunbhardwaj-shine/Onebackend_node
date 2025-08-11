export const sendRequestLumen = async (data, method) => {
  const res = await fetch(`https://webinar.docintel.app/lmn/api/Webservice/${method}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': 'CAKEPHP=5cof6lngl6bhe8mabnos5fbts4'
    },
    body: JSON.stringify(data)
  });

  const response = await res.json();
  return response.data ?? response;
};

// Helper: sendRequest
export const sendRequest = async (data) => {
  const res = await fetch('https://medarkive.com/WebServices/index', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': 'CAKEPHP=5cof6lngl6bhe8mabnos5fbts4'
    },
    body: JSON.stringify(data)
  });

  return res.json();
};

// loginEventData (from earlier conversion)
export const loginEventData = async (userId, userAgent, ipAddress) => {
  const event = await prisma.event.findFirst({
    where: { real_event_id: { not: 0 }, mode: 1, live_status: { not: 0 } },
    orderBy: [{ date: 'asc' }, { start_time: 'asc' }]
  });

  if (!event) return null;

  const now = new Date();
  const eventStart = new Date(`${event.date} ${event.start_time}`);
  const eventEnd = new Date(`${event.end_date} ${event.end_time}`);

  if (now >= eventStart && now <= eventEnd) {
    await prisma.onesourceEventLogin.create({
      data: {
        user_id: userId,
        event_id: event.real_event_id,
        login_time: now,
        user_agent: userAgent,
        ip_address: ipAddress
      }
    });

    return prisma.customEvent.findUnique({
      where: { id: event.real_event_id },
      select: { id: true, event_code: true }
    });
  }

  return null;
};