import geoip from "geoip-lite";
import countries from "i18n-iso-countries";
import { createRequire } from "module";
import EahadTracking from "../models/mongodb/EahadTracking.js";
import { getIp, ignoreIds, validateTrackingBody } from "../utils/helper.js";
import WfhTracking from "../models/mongodb/WfhTracking.js";
import UserPromotionalPageActivity from "../models/mongodb/UserPromotionalPageActivity.js";
import fetch from "node-fetch";
const require = createRequire(import.meta.url);
const enLocale = require("i18n-iso-countries/langs/en.json");
// Register English locale
countries.registerLocale(enLocale);

export const updateEhadTracking = async (id, body) => {
  const data = {};
  if (body.calendarClicked == 1) data.calendar_clicked = 1;
  if (body.downloadClicked == 1) data.download_clicked = 1;
  if (body.videoClicked == 1) data.video_clicked = 1;
  if (body.linkClicked == 1) data.link_clicked = 1;

  const existingData = await EahadTracking.findById(id);
  if (existingData) {
    await existingData.updateOne(data);
    return existingData._id;
  }
  return null;
};

export const createEhadTracking = async (body, ipAddress, userAgent) => {
  // const geo = geoip.lookup(ipAddress) || {};

  // const countryName = geo.country
  //   ? countries.getName(geo.country, "en", { select: "official" })
  //   : "Unknown";

  const locationResult = await fetch(
    `http://www.geoplugin.net/json.gp?ip=${ipAddress}&position=true`
  );
  const locationData = await locationResult.json();

  const data = {
    ip_address: ipAddress,
    country: locationData.geoplugin_countryName || "Unknown",
    city: locationData.geoplugin_city || "Unknown",
    user_agent: userAgent || "",
    calendar_clicked: body.calenderClicked || 0,
    download_clicked: body.downloadClicked || 0,
    video_clicked: body.videoClicked || 0,
    link_clicked: body.linkClicked || 0,
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  };

  return (await EahadTracking.create(data))._id;
};

export const storeEheadDataService = async (req) => {
  const ipAddress = await getIp(req);

  if (req.body.id) {
    const updatedId = await updateEhadTracking(req.body.id, req.body);

    if (updatedId) {
      return {
        status: 200,
        data: { id: updatedId, code: 1, message: "Update" },
      };
    }
  }

  const insertedId = await createEhadTracking(
    req.body,
    ipAddress,
    req.headers["user-agent"]
  );
  if (!insertedId) {
    return {
      status: 400,
      data: { code: 0, message: "Failed to create tracking" },
    };
  }
  return {
    status: 201,
    data: { id: insertedId, code: 2, message: "Create" },
  };
};

export const storeWFHDataService = async (req) => {
  const ipAddress = await getIp(req);
  const ignored = await ignoreIds();

  // Blocked / Local IP
  if (ignored.includes(0) || ipAddress == null) {
    return {
      code: 0,
      message: "Local IP",
      status: 200,
      data: { code: 0, message: "Local IP" },
    };
  }

  // ✅ Validate body first
  const validatedBody = validateTrackingBody(req.body);
  const data = {};

  // Map fixed keys with DB snake_case naming
  const fixedKeys = {
    calendarClicked: "calendar_clicked",
    downloadClicked: "download_clicked",
    videoClicked: "video_clicked",
    linkClicked: "link_clicked",
  };

  Object.entries(validatedBody).forEach(([key, value]) => {
    if (key === "id") return;
    if (fixedKeys[key]) {
      data[fixedKeys[key]] = value;
    } else {
      data[key] = value;
    }
  });

  // Update if ID exists
  if (req.body.id) {
    const existingData = await WfhTracking.findById(req.body.id);
    if (existingData) {
      await existingData.updateOne(data);
      return {
        status: 200,
        data: { id: existingData._id, code: 1, message: "Update" },
      };
    }
  }

  // New entry
  data.ip_address = ipAddress;
  if (validatedBody.type) data.type = validatedBody.type;
  if (validatedBody.userId && validatedBody.userId != 0) {
    data.user_id = parseInt(validatedBody.userId);
  }
  const locationResult = await fetch(
    `http://www.geoplugin.net/json.gp?ip=${ipAddress}&position=true`
  );
  const locationData = await locationResult.json();
  console.log(locationData);
  data.country = locationData.geoplugin_countryName || "Unknown";
  data.city = locationData.geoplugin_city || "Unknown";
  data.user_agent = req.headers["user-agent"];
  data.year = new Date().getFullYear();
  data.month = new Date().getMonth() + 1;

  const insertedData = await WfhTracking.create(data);
  return {
    status: 201,
    data: { id: insertedData._id, code: 2, message: "Create" },
  };
};

// storeOrUpdate controller
export const storeUserPromotionalPageActivity = async (req, res) => {
  const sessionId = req.body.session_id;
  if (!sessionId) {
    return res.status(400).json({ code: 4, message: "Session ID is required" });
  }

  const ipAddress = await getIp(req);
  const ignored = await ignoreIds();

  if (ignored.includes(0) || ipAddress == null) {
    return {
      message: "Local IP",
      status: 200,
      data: { code: 0, message: "Local IP" },
    };
  }

  const {
    session_id,
    user_id,
    type,
    page,
    device_type,
    clicks,
    downloads,
    views,
    video_watch,
  } = req.body;
  const { frontendId } = req.query;

  let existing = await UserPromotionalPageActivity.findOne({ session_id });

  if (!existing) {
    // const location = geoip.lookup(ipAddress);
    //   const countryName = location.country ? countries.getName(location.country, "en", { select: "official" }): "NA";

    const locationResult = await fetch(
      `http://www.geoplugin.net/json.gp?ip=${ipAddress}&position=true`
    );
    const locationData = await locationResult.json();

    const data = {
      session_id,
      user_id: user_id || null,
      ip_address: ipAddress,
      type: type || "unknown",
      page: page || "unknown",
      user_agent: req.headers["user-agent"],
      device_type: device_type || "unknown",
      country: locationData.geoplugin_countryName || "NA",
      city: locationData.geoplugin_city || "NA",
      clicks: clicks || [],
      downloads: downloads || [],
      views: views || [],
      video_watch: video_watch || [],
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
    };
    const created = await UserPromotionalPageActivity.create(data);

    return {
      status: 201,
      data: {
        code: 2,
        id: created._id,
        message: "Created new activity record",
      },
    };
  }

  // --- Update flow ---
  let updates = {};
  const { eventType, ...eventPayload } = req.body;

  if (eventType) {
    if (["click", "download", "view", "video_watch"].includes(eventType)) {
      const eventKey = {
        click: "clicks",
        download: "downloads",
        view: "views",
        video_watch: "video_watch",
      }[eventType];

      const existingArray = existing[eventKey] || [];
      existingArray.push({ ...eventPayload, frontendId: frontendId || null });
      updates[eventKey] = existingArray;
    }

    await existing.updateOne(updates);

    return {
      status: 200,
      data: {
        code: 1,
        id: existing._id,
        message: "Updated existing session activity",
      },
    };
  }

  return {
    status: 400,
    data: { code: 5, message: "No valid event type provided" },
  };
};

const storeVisters = async (req, res) => {
  const ipAddress = getIp(req);
  const userAgent = req.headers["user-agent"];

  // Skip local IPs
  if (ipAddress === "14.99.243.210" || ipAddress === "103.66.211.179") {
    return {
      message: "Local IP",
      status: 200,
      data: { code: 0, message: "Local IP" },
    };
  }

  // check if record exists in last 10 minutes
  const recentRecord = await Visiter.exists({
    ip_address: ipAddress,
    createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) }, // 10 min ago
  });

  // get location info
  const currentUserInfo = geoip.lookup(ipAddress);
  if (!currentUserInfo) {
    return {
      status: 200,
      data: { code: 0 },
    };
  }

  if (recentRecord) {
    return {
      status: 200,
      data: { code: 1 },
    };
  }

  const locationResult = await fetch(
    `http://www.geoplugin.net/json.gp?ip=${ipAddress}&position=true`
  );
  const locationData = await locationResult.json();

  // build data
  const data = {
    medium: req.body.medium || null,
    ip_address: ipAddress,
    country: locationData.geoplugin_countryName || "NA",
    city: locationData.geoplugin_city || "NA",
    // country: currentUserInfo.country || "NA",
    // city: currentUserInfo.city || null,
    user_agent: userAgent,
  };

  await Visiter.create(data);

  return {
    status: 201,
    data: { code: 2 },
  };
};
