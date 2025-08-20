// src/extensions/users.js
import { Prisma } from "@prisma/client";
import { convertBigIntToNumber, getIgnoreList } from "../utils/helper.js";
import mergeWhere from "../utils/mergeWhere.js";

export const userExtension = Prisma.defineExtension({
  name: "userFilter",
  query: {
    users: {
      async findMany({ args, query }) {
        const ignoreList = await getIgnoreList();

        const extraWhere = {
          id: { notIn: ignoreList },
          AND: [
            { email: { not: { contains: "octapharma.com" } } },
            { email: { not: { contains: "shinedezign" } } },
            { email: { not: { contains: "docintel" } } },
            { email: { not: { contains: "julien" } } },
          ],
        };

        args.where = mergeWhere(args.where || {}, extraWhere);
        return query(args);
      },
      async findFirst({ args, query }) {
        const ignoreList = await getIgnoreList();
        args.where = mergeWhere(args.where || {}, { id: { notIn: ignoreList } });
        return query(args);
      },
    },
   async $allOperations({ model, operation, args, query }) {
      const result = await query(args)
      return convertBigIntToNumber(result)

    },
  },
  
});

 