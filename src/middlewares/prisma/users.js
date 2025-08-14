import { getIgnoreList } from "../../utils/helper.js";

export const 
prismaMiddleware = async (params, next) => {
    if (["users"].includes(params.model)) {
        if (!params.args) params.args = {};

        params.args.where = params.args.where || {};
        params.args.where = {
            ...params.args.where,
            id: {
                notIn: await getIgnoreList(),
            },
            AND: [
                { email: { not: { contains: "octapharma.com" } } },
                { email: { not: { contains: "shinedezign" } } },
                { email: { not: { contains: "docintel" } } },
                { email: { not: { contains: "julien" } } },
            ],
        };
    }
    return await next(params);
};