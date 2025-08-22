import jwt from "jsonwebtoken";
import axios from "axios";
import S3Config from "../config/awsConfig.js";
import path from "path";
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





const upload = async (req, res) => {

    const file = req.file;
    console.log(file)
    const filetypes = /jpeg|jpg|png|gif|svg/;
    const extname = filetypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = filetypes.test(file.mimetype);
    if (!mimetype || !extname) {
      throw new Error('Error: Images Only!');
    }
    const folderName = 'images';
    const fileName = `${Date.now()}${path.extname(file.originalname)}`;
    const fullPath = `${folderName}/${fileName}`;
    const params = {
      Bucket: 'onesourcedoc',
      Key: fullPath,
      Body: file.buffer,
    };
    const uploadedFile = await S3Config.upload(params).promise();
    res.status(200).json({
       imageUrl : uploadedFile.Location
    });
  }

  export const imageuploadaws = async (req, res) => {
  upload(req, res, (err) => {
    if (err) {
      res.status(400).json({ message: err });
    } else {
      if (req.file == undefined) {
        res.status(400).json({ message: 'No file selected' });
      } else {
        if (!req.file.location) {
          return res.status(400).json({ error: 'File location not found' });
        }
        res.json({
          // body: req.body,
          data: req.file.location,
        });
      }
    }
  });
};



export const getUserDetailsFromIp = async (ipAddress) => {
  if (!ipAddress) return null;

  try {
    const { data } = await axios.get(
      `http://www.geoplugin.net/json.gp?ip=${ipAddress}&position=true`
    );

    if (!data) return null;

    return {
      country: data?.geoplugin_countryName,
      city: data?.geoplugin_city,
    };
  } catch (err) {
    console.error("Error fetching IP details:", err.message);
    return null;
  }
};