// src/extensions/users.js
import { Prisma } from "@prisma/client";
import { getIgnoreList } from "../utils/helper.js";

export const userExtension = Prisma.defineExtension({
  name: "userFilter",
  query: {
    user: {
      async findMany({ args, query }) {
        args.where = {
          ...args.where,
          id: { notIn: await getIgnoreList() },
          AND: [
            { email: { not: { contains: "octapharma.com" } } },
            { email: { not: { contains: "shinedezign" } } },
            { email: { not: { contains: "docintel" } } },
            { email: { not: { contains: "julien" } } },
          ],
        };
        return query(args);
      },
      async findFirst({ args, query }) {
        args.where = {
          ...args.where,
          id: { notIn: await getIgnoreList() },
        };
        return query(args);
      },
    },
  },
});
