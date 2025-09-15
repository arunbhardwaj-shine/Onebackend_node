import jwt from "jsonwebtoken";
import axios from "axios";
import S3Config from "../../config/awsConfig.js"; 
import crypto from "crypto";
import prisma from "../../database/prisma/client.js"; 
import { validationResult, body } from "express-validator";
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

export const sendResponse = (
  res,
  status,
  message,
  data = null,
  extraKeys = {}
) => {
  res.status(status).json({ status, message, ...extraKeys, data });
};

export const sendPromotionalResponse = (res, status, data = null) => {
  res.status(status).json({ ...data });
};

// Common JWT helper
export const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "1d" });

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
  console.log(file);
  const filetypes = /jpeg|jpg|png|gif|svg/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);
  if (!mimetype || !extname) {
    throw new Error("Error: Images Only!");
  }
  const folderName = "images";
  const fileName = `${Date.now()}${path.extname(file.originalname)}`;
  const fullPath = `${folderName}/${fileName}`;
  const params = {
    Bucket: "onesourcedoc",
    Key: fullPath,
    Body: file.buffer,
  };
  const uploadedFile = await S3Config.upload(params).promise();
  res.status(200).json({
    imageUrl: uploadedFile.Location,
  });
};

export const imageuploadaws = async (req, res) => {
  upload(req, res, (err) => {
    if (err) {
      res.status(400).json({ message: err });
    } else {
      if (req.file == undefined) {
        res.status(400).json({ message: "No file selected" });
      } else {
        if (!req.file.location) {
          return res.status(400).json({ error: "File location not found" });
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

function myDecrypt(encryptedB64, keyStr, ivStr) {
  // Laravel side does: str_replace(" ", "+", $encrypted) then base64_decode
  const normalized = encryptedB64.replace(/ /g, "+");
  const ciphertext = Buffer.from(normalized, "base64");
  const key = Buffer.from(keyStr, "utf8"); // must be 32 bytes
  const iv = Buffer.from(ivStr, "utf8"); // must be 16 bytes

  if (key.length !== 32 || iv.length !== 16) {
    throw new Error("AES key/iv length mismatch (expected 32/16 bytes)");
  }

  const decipher = crypto.createDecipheriv("aes-256-cbc", key, iv);
  decipher.setAutoPadding(true); // PKCS7, matches PHP default
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

// Upload helper
export async function uploadTemplateImage(template_id, file) {
  try {
    if (!file || !file.buffer) {
      throw new Error("No file provided");
    }

    const orig = file.originalname || "upload";
    const ext = (
      orig.includes(".") ? orig.split(".").pop() : "bin"
    ).toLowerCase();
    const ts = Math.floor(Date.now() / 1000); // PHP time() equivalent
    const uniq = Math.random().toString(16).slice(2); // PHP uniqid() equivalent
    const name = `${ts}_${uniq}.${ext}`;
    const fullPath = `template_images/${name}`;

    // Upload to S3
    const params = {
      Bucket: "onesourcedoc",
      Key: fullPath,
      Body: file.buffer,
    };

    const uploadedFile = await S3Config.upload(params).promise();

    // Update DB
    await prisma.email_autoresponders.update({
      where: { id: Number(template_id) },
      data: { template_img: name },
    });

    return { status_code: 200, message: "success", uploadedFile };
  } catch (err) {
    console.error("Upload error:", err);
    return { status_code: 400, message: err.message };
  }
}

export const updateTemplate = async (req, res) => {
  const { user_id, template_id, template_name } = req.body;

  if (!user_id) {
    return res.json({
      status_code: 402,
      success: false,
      message: "The user_id field is required.",
    });
  }
  if (!template_id || isNaN(Number(template_id)) || Number(template_id) === 0) {
    return res.json({
      status_code: 402,
      success: false,
      message: "The template_id field must be a non-zero number.",
    });
  }

  // Decrypt user id to match PHP implementation
  const key = "01234567890123456789012345678901"; // 32 bytes
  const iv = "1234567890123412"; // 16 bytes
  const decryptedUserId = Number(myDecrypt(user_id, key, iv));
  console.log(decryptedUserId, "decryptedUserId");

  if (!Number.isFinite(decryptedUserId) || decryptedUserId < 0) {
    return res.json({
      status_code: 402,
      success: false,
      message: "Invalid user id.",
    });
  }

  // Confirm user exists
  const user = await prisma.users.findUnique({
    where: { id: decryptedUserId },
  });
  if (!user) {
    return res.json({
      status_code: 404,
      success: false,
      message: "User not found.",
    });
  }
  // Case 1: file uploaded -> update S3 + DB
  if (req.file) {
    const result = await uploadTemplateImage(Number(template_id), req.file);
    if (result.status_code === 200) {
      return res.json({
        status_code: 200,
        success: true,
        message: "Image uploaded successfully",
        url: result?.uploadedFile?.Location,
      });
    }
    return res.json({
      status_code: 403,
      success: false,
      message: result.message,
    });
  }

  // Case 2: name provided -> update DB name
  if (typeof template_name === "string" && template_name.trim() !== "") {
    const updated = await prisma.email_autoresponders.update({
      where: { id: Number(template_id) },
      data: { name: template_name.trim() },
    });

    if (updated) {
      return res.json({
        status_code: 200,
        success: true,
        message: "Name updated successfully",
      });
    }
    return res.json({
      status_code: 403,
      success: false,
      message: "Something went wrong.",
    });
  }
  return res.json({
    status_code: 400,
    success: false,
    message: "Invalid request.",
  });
};

export const validatePreviewFields = (fields, res) => {
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null && typeof value !== "string") {
      sendResponse(res, 422, `${key} must be a string`);
      return false;
    }
  }
  return true;
};


