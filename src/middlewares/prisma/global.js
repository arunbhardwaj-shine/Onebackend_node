

export const  globalMiddleware =async (params, next) => {
  if (["one_source_events", "highlights"].includes(params.model)) {
    if (!params.args) params.args = {};

    params.args.where = params.args.where || {};
    params.args.where = {
      ...params.args.where,
      deleted_at: null,
      user_id: 18207,
    };
  }
  const result = await next(params);
}