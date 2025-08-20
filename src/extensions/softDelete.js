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
  query: Object.fromEntries(
    modelsWithSoftDelete.map((model) => [
      model,
      {
        async delete({ args, query }) {
          return query({
            ...args,
            data: { deleted_at: new Date() },
          });
        },
        async deleteMany({ args, query }) {
          return query({
            ...args,
            data: { deleted_at: new Date() },
          });
        },
        async findMany({ args, query }) {
          args.where = { ...args.where, deleted_at: null };
          return query(args);
        },
        async findFirst({ args, query }) {
          args.where = { ...args.where, deleted_at: null };
          return query(args);
        },
        async findUnique({ args, query }) {
          args.where = { ...args.where, deleted_at: null };
          return query(args);
        },
        async update({ args, query }) {
          args.where = { ...args.where, deleted_at: null };
          return query(args);
        },
        async updateMany({ args, query }) {
          args.where = { ...args.where, deleted_at: null };
          return query(args);
        },
        async create({ args, query }) {
          args.data = { ...args.data, deleted_at: null };
          return query(args);
        },
      },
    ])
  ),
});
