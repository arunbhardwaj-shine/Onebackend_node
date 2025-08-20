import prisma from "../prisma/client.js";
import Tracking from "../models/mongodb/Tracking.js";

export function getImageUrl(path, folderName) {
  if (!path) return null;
  // If it's already a full URL
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `https://onesourcedoc.s3.eu-west-1.amazonaws.com/${folderName}/${path.replace(
    /^\/+/,
    ""
  )}`;
}

export const getBaseSearchQuery = async (req, query, searchColumns = []) => {
  const page = Math.max(parseInt(req.query.page || 1), 1);
  const perPage = Math.max(parseInt(req.query.per_page || 10), 10);
  const search = req.query.q || "";

  const where = search
    ? {
        OR: searchColumns.map((col) => ({
          [col]: { contains: search, mode: "insensitive" },
        })),
      }
    : {};

  const skip = (page - 1) * perPage;
  const take = perPage;

  // const [data, total] = await Promise.all([
  //   prisma.highlight.findMany({ ...query, where, skip, take, orderBy: { created_at: 'desc' } }),
  //   // prisma.highlight.count({ where })
  // ]);
  const data = [];
  const total = 0;

  return [
    query,
    {
      current_page: page,
      per_page: perPage,
      total,
      last_page: Math.ceil(total / perPage),
    },
  ];
};

function processClicks(
  entries,
  materialData,
  uniqueUsers,
  clickPrefix,
  totalKey,
  uniqueKey
) {
  entries.forEach((entry) => {
    const clickedKeys = Object.keys(entry).filter(
      (key) => key.startsWith(clickPrefix) || key === clickPrefix
    );

    clickedKeys.forEach(() => {
      const userId = entry.user_id;
      const articleId = entry.article_id;

      // Init counts
      if (!materialData[articleId]) {
        materialData[articleId] = { [totalKey]: 0, [uniqueKey]: 0 };
      }
      materialData[articleId][totalKey]++;

      // Track unique users
      if (!uniqueUsers[articleId]) {
        uniqueUsers[articleId] = new Set();
      }
      if (!uniqueUsers[articleId].has(userId)) {
        uniqueUsers[articleId].add(userId);
        materialData[articleId][uniqueKey]++;
      }
    });
  });
}

export const getTopViewedItem = async (items, action) => {
  const itemIds = items.map((post) => Number(post.id));
  const activity = await Tracking.find({
    action,
    article_id: { $in: itemIds },
  })
    .sort({ created_at: -1 })
    .lean();

  if (!activity.length) {
    return {
      heading: "NA",
      views: "NA",
      allCounts: "NA",
      groupedCounts: {},
      allCountsData: {},
      totalUniqueViews: 0,
      totalViews: 0,
      totalSharedViews: {},
      uniqueSharedViews: {},
    };
  }
  const userIds = [...new Set(activity.map((a) => a.user_id))];
  
  const validUsers = await prisma.users.findMany({
    where: {
      id: { in: userIds }
    },
    select: { id: true },
  });
  console.log(validUsers, 'validUsers');
  
  const validUserSet = new Set(validUsers.map((u) => u.id));
  const filteredActivity = activity.filter((a) => validUserSet.has(a.user_id));
  const groupedCounts = {};
  const allCounts = {};
  const uniqueUserIds = new Set();

  filteredActivity.forEach((a) => {
    if (!groupedCounts[a.article_id]) groupedCounts[a.article_id] = new Set();
    groupedCounts[a.article_id].add(a.user_id);

    allCounts[a.article_id] = (allCounts[a.article_id] || 0) + 1;
    uniqueUserIds.add(a.user_id);
  });
  for (let id in groupedCounts) {
    groupedCounts[id] = groupedCounts[id].size;
  }
  const totalShares = {};
  const uniqueTotalShares = {};
  processClicks(
    filteredActivity,
    totalShares,
    uniqueTotalShares,
    "sharedClicked",
    "sharedViews",
    "uniqueSharedViews"
  );
  const topViewedItemId =
    Object.keys(groupedCounts).length > 0
      ? Object.keys(groupedCounts).reduce((a, b) =>
          groupedCounts[a] > groupedCounts[b] ? a : b
        )
      : null;

  const allCountsItemId =
    Object.keys(allCounts).length > 0
      ? Object.keys(allCounts).reduce((a, b) =>
          allCounts[a] > allCounts[b] ? a : b
        )
      : null;

  const heading = topViewedItemId
    ? items.find((p) => p.id === Number(topViewedItemId))?.heading ||
      items.find((p) => p.id === Number(topViewedItemId))?.title ||
      ""
    : "NA";

  return {
    heading,
    views: topViewedItemId ? groupedCounts[topViewedItemId] : 0,
    allCounts: allCountsItemId ? allCounts[allCountsItemId] : 0,
    groupedCounts,
    allCountsData: allCounts,
    totalUniqueViews: uniqueUserIds.size,
    totalViews: filteredActivity.length,
    totalSharedViews: totalShares,
    uniqueSharedViews: Object.fromEntries(
      Object.entries(uniqueTotalShares).map(([id, set]) => [id, set.size])
    ),
  };
};



export const getIgnoreList = async (req) => {
  const allCisIds = [
    29836198, 2147494219, 2147494218, 2147494217, 2147498474, 22899,
  ];
  const userStatusFilter = [1, 3, 4, 5];
  let ignoreUserIds = await prisma.profiles.findMany({
    select: { user_id: true },
    where: {
      created_by: {
        in: allCisIds,
      },
      webinar_event_id: 0,
      user_status: { in: userStatusFilter },
    },
  });

  ignoreUserIds = ignoreUserIds.map((u) => u.user_id);
  return ignoreUserIds;
};




export const convertBigIntToNumber = (obj) => {
    if (Array.isArray(obj)) {
      return obj.map(convertBigIntToNumber);
    } else if (obj !== null && typeof obj === "object") {
      for (const key in obj) {
        if (typeof obj[key] === "bigint") {
          obj[key] = Number(obj[key]);
        } else if (typeof obj[key] === "object") {
          obj[key] = convertBigIntToNumber(obj[key]);
        }
      }
    }
    return obj;
  };
