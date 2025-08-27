import prisma from "../../database/prisma/client.js";

export function getEventTime(timeZone) {
    if (timeZone) {
        const date = new Date();
        // Convert UTC → target timezone
        const options = {
            timeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        };

        // Format to match PHP's Y-m-d H:i:s
        const parts = new Intl.DateTimeFormat('en-GB', options).formatToParts(date);
        const obj = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
        return `${obj.year}-${obj.month}-${obj.day} ${obj.hour}:${obj.minute}:${obj.second}`;
    }
    return formatDateUTC(new Date());
}

export async function getEventTimeZone(eventId) {
    const event = await prisma.customevent.findUnique({
        where: { id: eventId },
        select: { country_timezone: true }
    });

    if (event && event.country_timezone && isValidTimezoneID(event.country_timezone)) {
        return event.country_timezone;
    }
    return null;
}


export function isValidTimezoneID(tz) {
    try {
        Intl.DateTimeFormat(undefined, { timeZone: tz });
        return true;
    } catch (e) {
        return false;
    }
}

function formatDateUTC(date) {
    return date.toISOString().slice(0, 19).replace('T', ' ');
}
