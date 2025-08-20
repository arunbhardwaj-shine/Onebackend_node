// src/extensions/global.js
import { Prisma } from "@prisma/client";

export const globalExtension = Prisma.defineExtension({
  name: "globalExtension",
  query: {
    one_source_events: {
      async findMany({ args, query }) {
        args.where = { ...(args.where || {}), deleted_at: null, user_id: 18207 };
        return query(args);
      },
    },
    highlight: {
      async findMany({ args, query }) {
        args.where = { ...(args.where || {}), user_id: 3 };
        return query(args);
      },
    },
  },
});
