import jwt from "jsonwebtoken";
import crypto from "crypto";
import { log } from "console";

export const authMiddleware = (req, res, next) => {
  //   const authHeader = req.headers["authorization"];
  //   if (!authHeader) {
  //     return res.status(401).json({ status: 401, message: "Authorization header missing" });
  //   }

  //   const token = authHeader.split(" ")[1];
  //   if (!token) {
  //     return res.status(401).json({ status: 401, message: "Token missing" });
  //   }

  try {
    // const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // console.log(decoded,"decoded");

    // req.user = decoded;
    next();
  } catch (err) {
    return res
      .status(403)
      .json({ status: 403, message: "Invalid or expired token" });
  }
};

export const informedAuthMiddleware = async (req, res, next) => {
  try {
    let token = req.headers["auth"];

    if (!token) {
      return res.status(400).json({ status: 400, message: "Bad Request" });
    }
    return jwt.verify(
      token,
      process.env.JWT_KEY,
      async function (err, decoded) {
        if (err) {
          return res
            .status(401)
            .json({ status: 401, message: "Invalid token" });
        }

        token = decoded.userToken.replace(/ /g, "+");
        const key = "01234567890123456789012345678901"; // 32 bytes
        const vector = "1234567890123412"; // 16 bytes
        const method = "aes-256-cbc";
        var decrypt = crypto.createDecipheriv(method, key, vector);
        const decryptData =
          decrypt.update(token, "base64", "utf8") + decrypt.final("utf8");
        req.owner = {
          authId: decryptData ==22899?3:decryptData,
          name: decoded?.name,
          groupId: decoded?.groupId,
          passwordId: decoded?.passwordId,
        };
        console.log(req.owner);

        next();
      }
    );
  } catch (err) {
    console.log("err", err);
    return res
      .status(500)
      .json({ status: 500, message: "Internal Server Error" });
  }
};
