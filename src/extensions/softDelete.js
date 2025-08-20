// src/extensions/softDelete.js
import { Prisma } from "@prisma/client";

const modelsWithSoftDelete = [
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
];

export const softDelete = Prisma.defineExtension({
  name: "softDelete",
  query: {
    $allModels: {
      async delete({ model, args, query }) {
        if (modelsWithSoftDelete.includes(model)) {
          return query({
            ...args,
            data: { deleted_at: new Date() },
          });
        }
        return query(args);
      },
      async deleteMany({ model, args, query }) {
        if (modelsWithSoftDelete.includes(model)) {
          return query({
            ...args,
            data: { deleted_at: new Date() },
          });
        }
        return query(args);
      },
      async findMany({ model, args, query }) {
        if (modelsWithSoftDelete.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async update({ model, args, query }) {
        if (modelsWithSoftDelete.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async updateMany({ model, args, query }) {
        if (modelsWithSoftDelete.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async create({ model, args, query }) {
        if (modelsWithSoftDelete.includes(model)) {
          args.data = { ...(args.data || {}), deleted_at: null };
        }
        return query(args);
      },
    },
  },
});
