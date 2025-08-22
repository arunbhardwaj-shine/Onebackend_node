import Tracking from "../models/mongodb/Tracking.js";
import VideoTracking from "../models/mongodb/VideoTracking.js";
import SymposiumTracking from "../models/mongodb/SymposiumTracking.js";
import prisma from "../prisma/client.js";
import { getIp } from "../utils/shared.js";
import Visiters from "../models/mongodb/Visiters.js";
import { ignoreIds } from "../utils/helper.js";
import EventRegistrationPageTracking from "../models/mongodb/EventRegistrationPageTracking.js";

export const insertTracking = async (data) => {
  return await Tracking.create(data);
};

export async function createTimelineData(
  userId,
  articleId,
  action,
  mongoTrackingId
) {
  return await prisma.timeline_reader.create({
    data: {
      user_id: userId,
      pdf_id: 0,
      article_id: articleId ?? 0,
      article_heading: action ?? "",
      distribute_id: 0,
      Created: new Date(),
      send_by: 22899,
      poll_query: "",
      mongo_tracking_id: mongoTrackingId,
      action: action,
    },
  });
}

export const insertVideoTracking = async (data) => {
  return await VideoTracking.create(
    data,
  );
};

export const getTrackingRecords = async (userId, startDate, endDate) => {
  return await Tracking.find({
    user_id: userId,
    created_at: { $gte: startDate, $lte: endDate },
  });
};

export const getVideoTrackingRecords = async (userId, startDate, endDate) => {
  return await VideoTracking.find({
    user_id: userId,
    created_at: { $gte: startDate, $lte: endDate },
  });
};

export const trackingRecords = async (userId) => {
  return await Tracking.find({ user_id: userId });
};

export const fetchTrackingDetails = async (id) => {
  console.log("tracking",id)
  return await Tracking.findById(id);
};

export const updateTrackingEndTime = async (record) => {
  if (!record) return null;
  const formattedTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
  await record.updateOne({ end_time: formattedTime,  timestamps: true  });
  return record;
};

export const videoTrackingRecords = async (userId) => {
  return await VideoTracking.find({ user_id: userId });
};

export const getVideoTrackingById = async (id) => {
  console.log("tracking",id)
  return await VideoTracking.findById(id);
};

export const updateVideoEndTime = async (record, videoEndTimeInput) => {
  if (!record) throw new Error("Record not found");

  const date = new Date(`1970-01-01T${videoEndTimeInput}Z`);
  const pad = (num) => (num < 10 ? '0' + num : num);
  const videoEndTime = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;

  await record.updateOne({ video_end_time: videoEndTime , timestamps: true });
  return record;
};


export const fetchSymposiumTracking = async (id) => {
  return await SymposiumTracking.findById(id);
};

export const storeVisters = async (req) => {
  const ipAddress = getIp(req);
  const userAgent = req.headers["user-agent"];

  if (ipAddress === "14.99.243.210" || ipAddress === "103.66.211.179") {
    return {
      message: "Local IP",
      status: 200,
      data: { code: 0, message: "Local IP" },
    };
  }


  // check if record exists in last 10 minutes
  const recentRecord = await Visiters.exists({
    ip_address: ipAddress,
    created_at: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
  });

  // get location info
  // const currentUserInfo = geoip.lookup(ipAddress);
    const locationResult = await fetch(
    `http://www.geoplugin.net/json.gp?ip=${ipAddress}&position=true`
  );
  const locationData = await locationResult.json();
  if (!locationData) {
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

  await Visiters.create(data);

  return {
    status: 201,
    data: { code: 2 },
  };
};

export const storeTimelineTracking = async (req) => {

    const { userId, action} = req.body;
    if (!userId || isNaN(userId)) {
     return {  status: 400,  data: { code: 0,message: "Invalid userId" }};
    }
    if (!action || typeof action !== "string") {
      return {  status: 400,  data: { code: 0,message: "Invalid action" }};  
    }

    const ipAddress = getIp(req);
    if (ipAddress === "103.66.211.179") {
      return {  status: 200,  data: { code: 0,message:"Local IP" }};
    }


    const extractedUserId = String(userId).slice(4, -2);

    const userExists = await prisma.users.findUnique({
      where: { id: Number(extractedUserId) },
    });

    if (!userExists) {
      return {  status: 422,  data: { code: 0,message:"Invalid userId" }};  
    }


    await prisma.timeline_reader.create({
      data: {
        user_id: parseInt(extractedUserId, 10),
        pdf_id: 0,
        article_id: 0,
        article_heading: "",
        distribute_id: 0,
        Created: new Date(),
        send_by: 22899,
        poll_query: "",
        mongo_tracking_id: "",
        action: action,
      },
    });

    return { status: 201,data: { code: 2,id: 0,message: "Created" }};
};

export const storeEventRegistrationPageVisitorsData = async (req) => {
  const ip = getIp(req);
  const ignored = await ignoreIds();

  if (ignored.includes(0) || ip == null) {
    return {
      message: "Local IP",
      status: 200,
      data: { code: 0, message: "Local IP" },
    };
  }


    let existing = null;
    if (req.body.id) {
      existing = await EventRegistrationPageTracking.findById(req.body.id);
    }

    if (!existing) {
        const locationResult = await fetch(
         `http://www.geoplugin.net/json.gp?ip=${ip}&position=true`
       );
      const locationData = await locationResult.json();

      const data = {
        user_id: req.body.user_id || 0,
        ip_address: ip,
        country: locationData.geoplugin_countryName || "NA",
        city: locationData.geoplugin_city || "NA",
        event_id: req.body.event_id,
        medium: req.body.medium || "direct",
        type: req.body.type || "unknown",
        page: req.body.page || "unknown",
        user_agent: req.headers["user-agent"],
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
      };
      const created = await EventRegistrationPageTracking.create(data);
      return {  status: 201, data: { code: 2, id: created._id, message: "Created new activity record"}};
    }

    // Update user_id if provided
    if (req.body.user_id) {
      existing.user_id = req.body.user_id;
      await existing.save();
      return {  status: 200, data: { code: 4, id: existing._id, message: "Updated user_id in existing record"}}; 
    }
    return {  status: 200, data: { code: 5, message: "No changes made to existing record"}};  
};

export const storeLinkTraking = async (req) => {
  const { url_code, email_autoresponder_id, template_id, slug_value } =
    req.body;

  // Validate required field
  if (!url_code || typeof url_code !== "string") {
    return {
      status: 400,
      success: false,
      data : {message: "url_code is required."}
    };
  }

  // Resolve templateId (similar to Laravel logic)
  const resolvedTemplateId = email_autoresponder_id ?? template_id ?? 0;

  if (resolvedTemplateId === 0) {
    return {
      status: 400,
      success: false,
      data : {message: "No template found."}
    };
  }

  // Sanitize slug_value (replace non-alphanumeric characters with '-')
  const safeSlug = slug_value
    ? slug_value.replace(/[^A-Za-z0-9-]+/g, "-")
    : null;

  // Insert record with Prisma
  await prisma.tracking_links.create({
    data: {
      template_id: template_id ?? 0,
      email_autoresponder_id: email_autoresponder_id ?? 0,
      link_id: url_code,
      slug_value: safeSlug,
    },
  });

  return {
    status: 201,
    success: true,
    data : { message: "Data successfully inserted."},
  };
};

export const deleteTracking = async (req) => {
    const { url_code, email_autoresponder_id, template_id } = req.body;

    if (!url_code || typeof url_code !== "string") {
      return {
        status : 400,
        success: false,
        data : {message: "url_code is required and must be a string."},
      }
    }

    if (email_autoresponder_id !== undefined && email_autoresponder_id !== null) {
      await prisma.tracking_links.deleteMany({
        where: {
          email_autoresponder_id: email_autoresponder_id,
          link_id: url_code,
        },
      });
    }

    if (template_id !== undefined && template_id !== null) {
      await prisma.tracking_links.deleteMany({
        where: {
          template_id: template_id,
          link_id: url_code,
        },
      });
    }
    return {
      success: true,
      status: 201,
      data : { message: "Link deleted."},
    }
}
