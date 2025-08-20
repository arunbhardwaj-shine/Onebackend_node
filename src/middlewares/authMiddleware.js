import jwt from "jsonwebtoken";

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
    return res.status(403).json({ status: 403, message: "Invalid or expired token" });
  }
};
