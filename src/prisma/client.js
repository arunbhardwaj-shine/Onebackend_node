// src/prisma/client.js
import { PrismaClient } from "@prisma/client";
import { prismaMiddleware } from "../middlewares/primsa/users.js";
import { globalMiddleware } from "../middlewares/primsa/global.js";
import { softDelete } from "../middlewares/primsa/softdelete.js";
const prisma = new PrismaClient({
  // log: ['query', 'info', 'warn', 'error'],
});

prisma.$use(softDelete);
prisma.$use(prismaMiddleware);
prisma.$use(globalMiddleware);

export default prisma;
