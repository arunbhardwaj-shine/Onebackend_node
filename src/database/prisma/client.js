import { PrismaClient } from "@prisma/client";
import { userExtension } from "../../core/extensions/users.js";
import { globalExtension } from "../../core/extensions/global.js";
import { softDeleteAndTimestamps } from "../../core/extensions/softDelete.js";



const prisma = new PrismaClient({
  // log: ["query", "info", "warn", "error"],
})
  .$extends(userExtension)
  .$extends(globalExtension)
  .$extends(softDeleteAndTimestamps);

export default prisma;
