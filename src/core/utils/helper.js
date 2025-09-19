import prisma from "../../database/prisma/client.js";
import Tracking from "../../database/models/mongodb/Tracking.js";
import SymposiumTracking from "../../database/models/mongodb/SymposiumTracking.js";
import { testUsers } from "./variables/testusers.js";
import { countryRegionMap } from "./variables/countryRegionMap.js";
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

export const getBaseSearchQuery = (
  req,
  searchColumns = [],
  extraWhere = {}
) => {
  let page = Math.max(parseInt(req.query?.page) || 1, 1);
  let perPage = Math.max(parseInt(req.query?.per_page) || 10, 10);

  if (req.query?.download == "true") {
    page = 1;
    perPage = 1000000;
  }

  const search = req.query?.q || "";
  const filter = req.body?.filter ? req.body.filter : {};

  const baseWhere = {
    ...extraWhere,
  };

  if (search && searchColumns.length > 0) {
    baseWhere.OR = searchColumns.map((col) => ({
      [col]: { contains: search },
    }));
  }

  if (filter && Object.keys(filter).length > 0) {
    for (const [key, val] of Object.entries(filter)) {
      if (val !== null && val !== "") {
        baseWhere[key] = val;
      }
    }
  }

  const year = req?.body?.year;
  if (year && year?.toLowerCase() != "all") {
    baseWhere.created_at = {
      gte: new Date(`${year}-01-01`),
      lte: new Date(`${year}-12-31`),
    };
  }

  return {
    where: baseWhere,
    pagination: {
      skip: (page - 1) * perPage,
      take: perPage,
    },
    meta: {
      page,
      perPage,
    },
  };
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

export const getTopViewedItem = async (items, action, body = {}) => {
  const itemIds = items.map((post) => Number(post.id));
  const countries = getSelectedCountriesFilters(body);
  const year = body.year && body.year !== "all" ? Number(body.year) : null;

  let activity;
  if (action === "Symposium") {
    activity = await SymposiumTracking.find({
      article_id: { $in: itemIds },
      ...(year && { year }),
    })
      .sort({ created_at: -1 })
      .lean();
  } else {
    activity = await Tracking.find({
      action,
      article_id: { $in: itemIds },
      ...(year && { year }),
    })
      .sort({ created_at: -1 })
      .lean();
  }

  if (!activity.length) {
    return {
      heading: "NA",
      views: 0,
      allCounts: 0,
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
      ...(countries.length > 0 && { country: { in: countries } }),
    },
    select: { id: true },
  });

  const validUserSet = new Set(validUsers.map((u) => u.id));
  const filteredActivity = activity.filter((a) => validUserSet.has(a.user_id));

  const groupedCounts = {};
  const allCounts = {};
  const uniqueUserIds = new Set();

  for (const a of filteredActivity) {
    if (!groupedCounts[a.article_id]) groupedCounts[a.article_id] = new Set();
    groupedCounts[a.article_id].add(a.user_id);

    allCounts[a.article_id] = (allCounts[a.article_id] || 0) + 1;
    uniqueUserIds.add(a.user_id);
  }

  for (const id in groupedCounts) {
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

  const getTopId = (counts) =>
    Object.keys(counts).length > 0
      ? Object.keys(counts).reduce((a, b) => (counts[a] > counts[b] ? a : b))
      : null;

  const topViewedItemId = getTopId(groupedCounts);
  const allCountsItemId = getTopId(allCounts);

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
  const profileIds = await getIgnoreList();

  const idsToSearch = profileIds.length > 0 ? profileIds : [99999999999];

  const users = await prisma.users.findMany({
    where: { id: { in: idsToSearch } },
    select: { id: true },
  });

  const userIds = users.map((u) => u.id);

  return [...userIds, ...testUsers];
}

export const validateTrackingBody = (body = {}) => {
  const filtered = {};

  for (const [key, value] of Object.entries(body)) {
    if (value === null || value === undefined) continue;
    if (typeof value === "number" && value === 0) continue;
    if (typeof value === "string" && value.trim() === "") continue;

    // keep Yes/No always
    if (
      typeof value === "string" &&
      ["yes", "no"].includes(value.toLowerCase())
    ) {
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
      if (key == "deleted_at") {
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

export function getPdfIds() {
  return [
    3672, 3673, 3674, 3675, 3676, 3677, 3678, 3912, 3913, 3914, 3915, 4047,
    4309, 4310, 4311, 4312, 4313, 1237, 1238, 1239, 1240, 1241, 1242, 1249, 916,
    917, 918, 919, 920, 921, 3719, 3720, 3721, 3722, 3427, 3428, 3429, 3430,
    3431, 3432, 3433, 1333, 1334, 1503, 1505, 1504, 1506, 1194, 1195, 1480,
    1653, 1675, 1742, 1743, 1911, 2739, 2740, 2871, 2644, 2643, 2923, 3679,
    3179, 3091, 3188, 3475, 3476, 3477, 3479, 3481, 3482, 3483, 3290, 3719,
    3720, 3721, 3722, 3420, 3421, 3423, 3424, 3425, 3426, 3434, 3435, 3436,
    3437, 3438, 3439, 3441, 3440, 3442, 3669, 3670, 3414, 3413, 3460, 3459,
    3542, 3543, 3544, 3545, 3546, 3547, 3549, 3684, 3531, 3653, 3654, 3686,
    3779, 3830, 3788, 3787, 3910, 4189, 4209, 4305, 4306, 4477, 4540, 4772,
    4773, 4775, 4776, 4777, 4794, 4866, 4902, 4903, 4904, 4905, 4906, 4907,
    4908, 4915,
  ];
}

export function getSelectedDatesFilters(req) {
  let selectedDates = [];

  if (req.query.selectedDates && req.query.selectedDates.length > 0) {
    if (typeof req.query.selectedDates === "string") {
      selectedDates = req.query.selectedDates
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean);
    } else {
      selectedDates = Array.isArray(req.query.selectedDates)
        ? req.query.selectedDates
        : [];
    }
    return selectedDates.map(Number);
  }

  if (req.query.year && req.query.year !== "all") {
    let year = req.query.year;

    if (typeof year === "string" && year.includes(",")) {
      return year.split(",").map((y) => parseInt(y.trim(), 10));
    }

    return [parseInt(year, 10)];
  }

  return [];
}

export function getSelectedDatesQuery(
  where = {},
  column = "createdAt",
  year = 0,
  req = null
) {
  let selectedDates = [];

  if (year !== 0) {
    selectedDates = [parseInt(year, 10)];
  } else if (req) {
    selectedDates = getSelectedDatesFilters(req);
  }

  if (selectedDates.length > 0) {
    return {
      ...where,
      [column]: {
        gte: new Date(`${Math.min(...selectedDates)}-01-01T00:00:00.000Z`),
        lte: new Date(`${Math.max(...selectedDates)}-12-31T23:59:59.999Z`),
      },
    };
  }

  return where;
}

export function getSelectedDatesQueryRaw(
  column = "created_at",
  alias = null,
  year = 0,
  req = null
) {
  let selectedDates = [];

  if (year !== 0) {
    selectedDates = [parseInt(year, 10)];
  } else if (req) {
    if (req.query.selectedDates && req.query.selectedDates.length > 0) {
      if (typeof req.query.selectedDates === "string") {
        selectedDates = req.query.selectedDates
          .split(",")
          .map((d) => parseInt(d.trim(), 10))
          .filter(Boolean);
      } else {
        selectedDates = Array.isArray(req.query.selectedDates)
          ? req.query.selectedDates.map(Number)
          : [];
      }
    } else if (req.query.year && req.query.year !== "all") {
      let yearVal = req.query.year;
      if (typeof yearVal === "string" && yearVal.includes(",")) {
        selectedDates = yearVal.split(",").map((y) => parseInt(y.trim(), 10));
      } else {
        selectedDates = [parseInt(yearVal, 10)];
      }
    }
  }

  if (selectedDates.length > 0) {
    const yearsList = selectedDates.filter((y) => !isNaN(y));
    if (yearsList.length > 0) {
      return {
        sql: `AND YEAR(${alias || column}) IN (${yearsList
          .map(() => "?")
          .join(",")})`,
        params: yearsList,
      };
    }
  }

  return { sql: "", params: [] };
}

export async function getValidUserCount(userIds) {
  if (!Array.isArray(userIds) || userIds.length === 0) return [];

  const userAnswers = await prisma.users.findMany({
    where: { id: { in: userIds } },
    select: { id: true },
  });

  const existingIds = userAnswers.map((u) => u.id);
  return userIds.filter((id) => existingIds.includes(id));
}

export function getSelectedCountriesFilters(body) {
  body.filter = body.filter || {};
  let selectedCountries = body.filter.countries || null;
  let selectedRegions = body.filter.regions || null;
  if (selectedCountries && selectedCountries.length > 0) {
    if (typeof selectedCountries === "string") {
      selectedCountries = selectedCountries
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
    }

    if (!selectedRegions || selectedRegions.length === 0) {
      const regions = Object.entries(countryRegionMap)
        .filter(([country]) => selectedCountries.includes(country))
        .map(([, region]) => region);

      body.filter = { ...(body.filter || {}), regions };
    }

    return selectedCountries;
  }

  if (
    (!selectedCountries || selectedCountries.length === 0) &&
    selectedRegions &&
    selectedRegions.length > 0
  ) {
    if (typeof selectedRegions === "string") {
      selectedRegions = selectedRegions
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);
    }

    const countries = Object.entries(countryRegionMap)
      .filter(([, region]) => selectedRegions.includes(region))
      .map(([country]) => country);

    return countries;
  }

  return [];
}

export function getSelectedRegionsFilters(req) {
  let selectedRegions = body["filter.regions"];

  if (selectedRegions && selectedRegions.length > 0) {
    if (typeof selectedRegions === "string") {
      selectedRegions = selectedRegions
        .split(",")
        .map((r) => r.trim())
        .filter(Boolean);
    }
    return selectedRegions;
  }

  return [];
}

export const getItemViews = async (items, action, body = {}) => {
  const itemIds = items.map((post) => Number(post.id));
  let activity;
  if (action === "Symposium") {
    activity = await SymposiumTracking.find({
      article_id: { $in: itemIds },
    })
      .sort({ created_at: -1 })
      .lean();
  } else {
    activity = await Tracking.find({
      action,
      article_id: { $in: itemIds },
    })
      .sort({ created_at: -1 })
      .lean();
  }

  if (!activity.length) {
    return {
      heading: "NA",
      views: 0,
      allCounts: 0,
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

  for (const a of filteredActivity) {
    if (!groupedCounts[a.article_id]) groupedCounts[a.article_id] = new Set();
    groupedCounts[a.article_id].add(a.user_id);

    allCounts[a.article_id] = (allCounts[a.article_id] || 0) + 1;
    uniqueUserIds.add(a.user_id);
  }

  for (const id in groupedCounts) {
    groupedCounts[id] = groupedCounts[id].size;
  }

  

   const itemViews = items.map((item) => {
    const totalViews = allCounts[item.id] || [];
    const uniqueViews = groupedCounts[item.id] || [];

    const viewData = {
      id: item.id,
      title: item.heading || item.title,
      unique: uniqueViews,
      total: totalViews,
    };

    // Preserve extra fields if present
    [
      "thumbnail",
      "sub_heading",
      "location",
      "days_left",
      "total_days",
      "days_progress_percentage",
      "cover_image",
    ].forEach((field) => {
      if (item[field] && item[field] !== 0) {
        viewData[field] = item[field];
      }
    });

    return viewData;
  });

  return itemViews;
};
