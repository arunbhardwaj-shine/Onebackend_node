import prisma from "../../database/prisma/client.js";
import Tracking from "../../database/models/mongodb/Tracking.js";
// import { asyncHandler, validateFields, sendResponse } from "../../../core/utils/shared.js";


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

export const getBaseSearchQuery = async (
  req,
  tableName,
  searchColumns = [],
  extraWhere = {}
) => {
  try {
    let page = Math.max(parseInt(req.query.page) || 1, 1);
    let perPage = Math.max(parseInt(req.query.per_page) || 10, 10);

    if (req.query.download === "true") {
      page = 1;
      perPage = 1000000; // large download
    }

    const search = req.query.q || "";
    const filter = req.query.filter ? JSON.parse(req.query.filter) : {};

    const sortColumn =
      tableName === "one_source_events" ? "date" : "created_at";

    const baseWhere = {
      ...extraWhere,
      user_id: req.owner?.authId || 0,
    };

    if (search && searchColumns.length > 0) {
      baseWhere.OR = searchColumns.map((col) => ({
        [col]: { contains: search, mode: "insensitive" },
      }));
    }

    if (filter && Object.keys(filter).length > 0) {
      Object.entries(filter).forEach(([key, val]) => {
        if (val !== null && val !== "") {
          baseWhere[key] = val;
        }
      });
    }

    // Config map for models with live fields
    const liveFieldMap = {
      one_source_events: "live_status",
      highlight: "live_status",
    };

    const liveField = liveFieldMap[tableName];

    let where = baseWhere;

    if (liveField) {
      // Return both live + non-live results merged
      const [liveResults, nonLiveResults] = await Promise.all([
        prisma[tableName].findMany({
          where: { ...baseWhere, [liveField]: 1 },
          orderBy: { [sortColumn]: "desc" },
        }),
        prisma[tableName].findMany({
          where: { ...baseWhere, [liveField]: { not: 1 } },
          orderBy: { [sortColumn]: "desc" },
        }),
      ]);

      const merged = [...liveResults, ...nonLiveResults];
      const total = merged.length;
      const start = (page - 1) * perPage;
      const end = start + perPage;
      const sliced = merged.slice(start, end);

      return [
        sliced,
        {
          current_page: page,
          per_page: perPage,
          total,
          last_page: Math.ceil(total / perPage),
        },
      ];
    }

    // Simple query if no liveField
    const [data, total] = await Promise.all([
      prisma[tableName].findMany({
        where,
        orderBy: { [sortColumn]: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      prisma[tableName].count({ where }),
    ]);

    return [
      data,
      {
        current_page: page,
        per_page: perPage,
        total,
        last_page: Math.ceil(total / perPage),
      },
    ];
  } catch (err) {
    return [
      [],
      {
        current_page: 1,
        per_page: 10,
        total: 0,
        last_page: 1,
        error: err.message,
      },
    ];
  }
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
      id: { in: userIds },
    },
    select: { id: true },
  });
  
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

export const getIp = async (req) => {
  let ip =
    req.headers["x-forwarded-for"] ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    (req.connection.socket ? req.connection.socket.remoteAddress : null);

  if (ip && ip.includes(",")) {
    ip = ip.split(",")[0].trim();
  }

  if (ip.startsWith("::ffff:")) {
    ip = ip.split(":").pop();
  }

  return ip || "UNKNOWN";
};

export async function ignoreIds() {
  // Step 1: Get unique user_ids from profiles
  const profileIds = await getIgnoreList();

  // Step 2: If empty, fallback to dummy ID
  const idsToSearch = profileIds.length > 0 ? profileIds : [99999999999];

  // Step 3: Get users from users table
  const users = await prisma.users.findMany({
    where: { id: { in: idsToSearch } },
    select: { id: true },
  });

  const userIds = users.map((u) => u.id);

  // Step 4: Merge with static IDs and return
  return [
    ...userIds,
    2147501158,
    2147518406,
    2147532264,
    2147501106,
    2147532412,
    2147528355,
    2147530520,
    2147530480,
    2147530479,
    2147530478,
    2147528353,
    2147528347,
    2147528345,
    2147528335,
    2147487329,
    2147528333,
    2147528283,
    2147528291,
    2147518423,
    2147528258,
    2147528255,
    2147528274,
    2147528275,
    2147528276,
    2147528277,
    2147528278,
    29510,
    29837060,
    2147532266,
    2147528327,
    2147528312,
    2147528295,
    2147528260,
    2147528257,
    2147528235,
    2147528252,
    2147528257,
    2147528260,
    2147528272,
    2147528273,
    2147528290,
    2147528292,
    2147528295,
    2147528296,
    2147528301,
    2147528302,
    2147528303,
    2147528312,
    2147528313,
    2147528348,
    2147528363,
    296646,
  ];

  
}


export const validateTrackingBody = (body = {}) => {
  const filtered = {};

  for (const [key, value] of Object.entries(body)) {
    if (value === null || value === undefined) continue;
    if (typeof value === "number" && value === 0) continue;
    if (typeof value === "string" && value.trim() === "") continue;

    // keep Yes/No always
    if (typeof value === "string" && ["yes", "no"].includes(value.toLowerCase())) {
      filtered[key] = value;
      continue;
    }

    // keep everything else truthy
    if (value) {
      filtered[key] = value;
    }
  }

  return filtered;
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
        if(key =='deleted_at') {
          delete obj[key];
        }
      }
    }
    return obj;
  };
export function checkIgnoreCondition(userId, ipAddress) {
  if (getIgnoreCondition(userId, ipAddress)) {
    return true;
  }
  return false;  
}

export async function getIgnoreCondition(userId, ipAddress) { 
  const ignoreList = await getIgnoreList(); 
  return ignoreList.includes(userId) || ipAddress == null;
}

 export function getTimeNow() {
  const now = new Date();
  return now.toISOString().slice(0, 19).replace("T", " ");
}


export function getPdfIds()
{
    return [
        3672,
        3673,
        3674,
        3675,
        3676,
        3677,
        3678,
        3912,
        3913,
        3914,
        3915,
        4047,
        4309,
        4310,
        4311,
        4312,
        4313,
        1237,
        1238,
        1239,
        1240,
        1241,
        1242,
        1249,
        916,
        917,
        918,
        919,
        920,
        921,
        3719,
        3720,
        3721,
        3722,
        3427,
        3428,
        3429,
        3430,
        3431,
        3432,
        3433,
        1333,
        1334,
        1503,
        1505,
        1504,
        1506,
        1194,
        1195,
        1480,
        1653,
        1675,
        1742,
        1743,
        1911,
        2739,
        2740,
        2871,
        2644,
        2643,
        2923,
        3679,
        3179,
        3091,
        3188,
        3475,
        3476,
        3477,
        3479,
        3481,
        3482,
        3483,
        3290,
        3719,
        3720,
        3721,
        3722,
        3420,
        3421,
        3423,
        3424,
        3425,
        3426,
        3434,
        3435,
        3436,
        3437,
        3438,
        3439,
        3441,
        3440,
        3442,
        3669,
        3670,
        3414,
        3413,
        3460,
        3459,
        3542,
        3543,
        3544,
        3545,
        3546,
        3547,
        3549,
        3684,
        3531,
        3653,
        3654,
        3686,
        3779,
        3830,
        3788,
        3787,
        3910,
        4189,
        4209,
        4305,
        4306,
        4477,
        4540,
        4772,
        4773,
        4775,
        4776,
        4777,
        4794,
        4866,
        4902,
        4903,
        4904,
        4905,
        4906,
        4907,
        4908,
        4915
    ];
}


export function getSelectedDatesQuery(query, column = "Created", year = 0, req) {
  let selectedDates;

  if (year !== 0) {
    selectedDates = [year];
  } else {
    selectedDates = getSelectedDatesFilters(req);
  }

  if (selectedDates.length > 0) {
    if (column === "registrering") {
      return query.whereIn(
        query.client.raw("YEAR(FROM_UNIXTIME(registrering))"),
        selectedDates
      );
    }
    return query.whereIn(
      query.client.raw(`YEAR(${column})`),
      selectedDates
    );
  }

  return query;
}

export function getSelectedDatesFilters(req) {
  const filters = req.session?.filters || { selected_date: [] };

  if (req.query.selectedDates && req.query.selectedDates.trim() !== "") {
    let selectedDates = req.query.selectedDates;

    if (typeof selectedDates === "string") {
      selectedDates = selectedDates
        .split(",")
        .map((d) => d.trim())
        .filter((d) => d !== "");
    }
    return selectedDates;
  }
  else if (req.query.year && req.query.year !== "all") {
    let year = req.query.year;

    if (typeof year === "string") {
      year = year
        .split(",")
        .map((d) => d.trim())
        .filter((d) => d !== "");
    }

    if (Array.isArray(year)) {
      return year.map((d) => parseInt(d, 10)).filter((n) => !isNaN(n));
    }

    return [parseInt(year, 10)];
  }

  let selectedDates = (filters.selected_date || []).map((d) => parseInt(d, 10));
  selectedDates = selectedDates.filter((n) => !isNaN(n));

  if (selectedDates.length > 0) {
    return selectedDates;
  }

  return [];
}

export function getSelectedDatesMongoQuery(query, year = null) {
  const selectedDates = getSelectedDatesFilters();

  if (year !== null) {
    return query.where("year").equals(year);
  } else if (selectedDates.length > 0 && year === null) {
    return query.where("year").in(selectedDates);
  }

  return query;
}
