// src/extensions/softDeleteAndTimestamps.js
import { Prisma } from "@prisma/client";

const modelsWithTimestamps = [
  "one_source_events",
  "one_source_answers",
  "one_source_event_materials",
  "one_source_podcasts",
  "Highlight",
  "one_source_questions",
  "one_source_ratings",
  "one_source_tracking",
  "one_source_user_activity",
  "one_source_user_answers",
  "one_source_video_tracking",
  "one_source_videos",
  "one_source_visiters",
  "symposium_highlights",
  "symposium_videos",
  "symposium_materials",
];

export const softDeleteAndTimestamps = Prisma.defineExtension({
  name: "softDeleteAndTimestamps",
  query: {
    async $allOperations({ model, operation, args, query }) {
      if (modelsWithTimestamps.includes(model)) {
        const now = new Date();

        // CREATE / CREATE MANY
        if (operation === "create") {
          args.data = {
            ...args.data,
            created_at: now,
            updated_at: now,
          };
        } else if (operation === "createMany") {
          if (Array.isArray(args.data)) {
            args.data = args.data.map((item) => ({
              ...item,
              created_at: now,
              updated_at: now,
            }));
          } else {
            args.data = {
              ...args.data,
              created_at: now,
              updated_at: now,
            };
          }
        }

        // UPDATE / UPDATE MANY
        else if (operation === "update" || operation === "updateMany") {
          args.data = { ...args.data, updated_at: now };
          args.where = { ...(args.where || {}), deleted_at: null };
        }

        // DELETE → soft delete
        else if (operation === "delete") {
          return query({
            ...args,
            action: "update",
            data: { deleted_at: now, updated_at: now },
          });
        } else if (operation === "deleteMany") {
          return query({
            ...args,
            action: "updateMany",
            data: { deleted_at: now, updated_at: now },
          });
        }

        // READ OPERATIONS → exclude soft deleted
        else if (
          ["findUnique", "findFirst", "findMany", "aggregate", "count"].includes(operation)
        ) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
      }

      return query(args);
    },
  },
});
