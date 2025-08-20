// src/extensions/global.js
import { Prisma } from "@prisma/client";

export const globalExtension = Prisma.defineExtension({
  name: "globalFilter",
  query: {
    one_source_events: {
      async findMany({ args, query }) {
        args.where = {
          ...args.where,
          deleted_at: null,
          user_id: 18207,
        };
        return query(args);
      },
    },
    highlights: {
      async findMany({ args, query }) {
        args.where = {
          ...args.where,
          deleted_at: null,
          user_id: 18207,
        };
        return query(args);
      },
    },
  },
});
