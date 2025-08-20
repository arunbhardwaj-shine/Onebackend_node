// src/prisma/client.js
import { PrismaClient } from "@prisma/client";
import { userExtension } from "../extensions/users.js";
import { globalExtension } from "../extensions/global.js";
import { softDelete } from "../extensions/softDelete.js";



const prisma = new PrismaClient({})
  .$extends(userExtension)
  .$extends(globalExtension)
  .$extends(softDelete);

export default prisma;
