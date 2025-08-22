import jwt from "jsonwebtoken";
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch((err) =>
    sendResponse(res, 400, err.message)
  );

export const validateFields = (fields, res) => {
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === "") {
      sendResponse(res, 400, `${key} is required`);
      return false;
    }
  }
  return true;
};

export const getIp = function (req) {
  return req.headers["x-forwarded-for"] || req.socket.remoteAddress;
};
export const getClientMeta = async (req) => ({
  ipAddress: await getIp(req),
  userAgent: req.headers["user-agent"],
});

export const sendResponse = (res, status, message, data = null, extraKeys = {}) => {
  res.status(status).json({ status, message, ...extraKeys, data });
};

export const sendPermotionResponse = (res, status,data = null) => {
  res.status(status).json({...data});
};


// Common JWT helper
export const generateToken = (userId) => jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "1d" });

// Common login response formatter
export const formatLoginResponse = (data, token, eventData) => ({
  status: 200,
  message: "login",
  data,
  token,
  event_id: eventData?.id || 0,
  event_code: eventData?.event_code || "",
});