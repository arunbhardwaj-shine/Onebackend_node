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
  "symposium_videos"

]; 
export const softDelete = async (params, next) => {
  if (
    params.action === "delete" &&
    modelsWithSoftDelete.includes(params.model)
  ) {
    params.action = "update";
    params.args.data = { deleted_at: new Date() };
  }

  if (
    params.action === "deleteMany" &&
    modelsWithSoftDelete.includes(params.model)
  ) {
    params.action = "updateMany";
    params.args.data = { deleted_at: new Date() };
  }

  if (
    ["findUnique", "findFirst", "findMany"].includes(params.action) &&
    modelsWithSoftDelete.includes(params.model)
  ) {
    if (!params.args) params.args = {};
    if (!params.args.where) params.args.where = {};
    params.args.where = {
      ...params.args.where,
      deleted_at: null,
    };
  }

  if (
    ["update", "updateMany"].includes(params.action) &&
    modelsWithSoftDelete.includes(params.model)
  ) {
    if (!params.args) params.args = {};
    if (!params.args.data) params.args.data = {};
    if (!("deleted_at" in params.args.data)) {
      params.args.where = {
        ...params.args.where,
        deleted_at: null,
      };
    }
  }

  if (
    params.action === "create" &&
    modelsWithSoftDelete.includes(params.model)
  ) {
    if (!params.args) params.args = {};
    if (!params.args.data) params.args.data = {};
    params.args.data.deleted_at = null;
  }

  return await next(params);
};
