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
    $allModels: {
      async create({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.data = {
            ...args.data,
            created_at: new Date(),
            updated_at: new Date(),
          };
        }
        return query(args);
      },
      async createMany({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
            if (Array.isArray(args.data)) {
                 args.data = args.data.map(item => ({
                    ...item,
                    created_at: new Date(),
                    updated_at: new Date(),
                }));
            }
        }
        return query(args);
      },
      async update({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.data = { ...args.data, updated_at: new Date() };
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async updateMany({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.data = { ...args.data, updated_at: new Date() };
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async upsert({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
            args.create = { ...args.create, created_at: new Date(), updated_at: new Date() };
            args.update = { ...args.update, updated_at: new Date() };
        }
        return query(args);
      },
      async delete({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          return query({
            ...args,
            action: "update",
            data: { deleted_at: new Date(), updated_at: new Date() },
          });
        }
        return query(args);
      },
      async deleteMany({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          return query({
            ...args,
            action: "updateMany",
            data: { deleted_at: new Date(), updated_at: new Date() },
          });
        }
        return query(args);
      },
      async findUnique({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async findFirst({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async findMany({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async aggregate({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
      async count({ model, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          args.where = { ...(args.where || {}), deleted_at: null };
        }
        return query(args);
      },
    },
       async $allOperations({ model, operation, args, query }) {
        if (modelsWithTimestamps.includes(model)) {
          if (operation === "create" || operation === "createMany") {
            args.data = {
              ...args.data,
              created_at: new Date(),
              updated_at: new Date(),
            };
          } else if (operation === "update" || operation === "updateMany") {
            args.data = { ...args.data, updated_at: new Date() };
            args.where = { ...(args.where || {}), deleted_at: null };
          } else if (operation === "delete") {
            return query({
              ...args,
              action: "update",
              data: { deleted_at: new Date(), updated_at: new Date() },
            });
          } else if (operation === "deleteMany") {
            return query({
              ...args,
              action: "updateMany",
              data: { deleted_at: new Date(), updated_at: new Date() },
            });
          }
        }
        return query(args);
      },
  },
  
});
