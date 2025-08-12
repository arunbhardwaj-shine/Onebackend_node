// src/prisma/client.js
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient({
  // log: ['query', 'info', 'warn', 'error'],
});

prisma.$use(async (params, next) => {
  const result = await next(params);

  const convertBigIntToNumber = (obj) => {
    if (Array.isArray(obj)) {
      return obj.map(convertBigIntToNumber);
    } else if (obj !== null && typeof obj === 'object') {
      for (const key in obj) {
        if (typeof obj[key] === 'bigint') {
          obj[key] = Number(obj[key]);
        } else if (typeof obj[key] === 'object') {
          obj[key] = convertBigIntToNumber(obj[key]);
        }
      }
    }
    return obj;
  };

  return convertBigIntToNumber(result);
});

export default prisma;
