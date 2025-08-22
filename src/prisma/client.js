// src/prisma/client.js
import { PrismaClient } from "@prisma/client";
import { userExtension } from "../extensions/users.js";
import { globalExtension } from "../extensions/global.js";
import { softDeleteAndTimestamps } from "../extensions/softDelete.js";



const prisma = new PrismaClient({
  // log: ["query", "info", "warn", "error"],
})
  .$extends(userExtension)
  .$extends(globalExtension)
  .$extends(softDeleteAndTimestamps);

export default prisma;
