// src/prisma/client.js
import { PrismaClient } from "@prisma/client";
import { prismaMiddleware } from "../middlewares/prisma/users.js";
import { globalMiddleware } from "../middlewares/prisma/global.js";
import { softDelete } from "../middlewares/prisma/softdelete.js";
const prisma = new PrismaClient({
  // log: ['query', 'info', 'warn', 'error'],
});

prisma.$use(softDelete);
prisma.$use(prismaMiddleware);
prisma.$use(globalMiddleware);

export default prisma;
