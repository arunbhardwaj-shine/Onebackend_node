// remove all comments before running linting/formatting tools

import prisma from "../../database/prisma/client.js";
import Tracking from "../../database/models/mongodb/Tracking.js";
import SymposiumTracking from "../../database/models/mongodb/SymposiumTracking.js";
import VideoTracking from "../../database/models/mongodb/VideoTracking.js";

import {
  ignoreIds,
  getSelectedDatesQueryRaw,
  getItemViews,
} from "../../core/utils/helper.js";
import { countryRegionMap } from "../../core/utils/variables/countryRegionMap.js";
import dayjs from "dayjs";

export const totalHcpNew = async (req) => {
  let year = null;
  const requestYear = req.query.year ?? req.body.year ?? null;
  if (requestYear && requestYear !== "All" && !isNaN(requestYear)) {
    year = parseInt(requestYear);
  }

  const currentYear = new Date().getFullYear();
  if (year && (year > currentYear || year < 2022)) {
    year = null;
  }

  let graphData = await prisma.cis_hcp_graph.findMany({
    where: {
      uploaded_by: 0,
      ibu: "onesource_country",
      month: { not: 0 },
      ...(year ? { year: year } : {}),
    },
    orderBy: { id: "asc" },
  });

  const startMonthYear = "2023-05";
  let currentMonthYear = `${currentYear}-${String(
    new Date().getMonth() + 1
  ).padStart(2, "0")}`;

  if (year && year < currentYear) {
    currentMonthYear = `${year}-12`;
  }

  const startDate = new Date(startMonthYear + "-01");
  const endDate = new Date(currentMonthYear + "-01");
  const totalMonthsDifference =
    (endDate.getFullYear() - startDate.getFullYear()) * 12 +
    (endDate.getMonth() - startDate.getMonth());

  const maxMonths = totalMonthsDifference >= 12 ? 11 : totalMonthsDifference;
  const yearMonthArray = {};
  let previousMonth = null;
  let previousYear = null;

  for (let offset = maxMonths; offset >= 0; offset--) {
    const dt = new Date(endDate);
    dt.setMonth(dt.getMonth() - offset);
    const formatted = `${dt.getMonth() + 1}-${dt.getFullYear()}`;
    yearMonthArray[formatted] = formatted;

    if (offset === 11) {
      const prev = new Date(endDate);
      prev.setMonth(prev.getMonth() - (offset + 1));
      previousMonth = prev.toLocaleString("en-US", { month: "short" });
      previousYear = prev.getFullYear();
    }
  }

  const monthLabels = {
    12: "Dec",
    11: "Nov",
    10: "Oct",
    9: "Sep",
    8: "Aug",
    7: "Jul",
    6: "Jun",
    5: "May",
    4: "Apr",
    3: "Mar",
    2: "Feb",
    1: "Jan",
    2021: "2021",
    2020: "2020",
    2019: "2019",
  };

  let allData = {};
  let totalRegionData = {};
  let totalHeaderRegionData = {};
  let allMonths = {};

  const regions = getSelectedRegionsFilters(req) || [];
  const countries = getSelectedCountriesFilters(req) || [];

  for (const entry of graphData) {
    const totalReaders = JSON.parse(entry.total_reader);
    const formattedEntryMonth = `${entry.month}-${entry.year}`;

    let monthKey, dataMonth;
    if (!yearMonthArray[formattedEntryMonth]) {
      monthKey = `${previousMonth}_${previousYear}`;
      dataMonth = `Before ${previousMonth} (${previousYear})`;
    } else {
      monthKey = `${entry.month}_${entry.year}`;
      dataMonth = `${monthLabels[entry.month]} (${entry.year})`;
    }

    allMonths[monthKey] = dataMonth;
    allData[monthKey] = allData[monthKey] || {};

    for (let [regionKey, data] of Object.entries(totalReaders)) {
      if (regionKey === "EE/CIS") regionKey = "CEE/CIS";
      if (regions.length && !regions.includes(regionKey)) continue;

      allData[monthKey][regionKey] = allData[monthKey][regionKey] || {};

      for (let [readerKey, value] of Object.entries(data)) {
        if (countries.length && !countries.includes(readerKey)) continue;

        allData[monthKey][regionKey][readerKey] =
          (allData[monthKey][regionKey][readerKey] || 0) + value;
      }
    }
  }

  for (const [monthKey, regionData] of Object.entries(allData)) {
    totalRegionData[monthKey] = totalRegionData[monthKey] || {
      Category: allMonths[monthKey],
    };

    for (const [regionKey, countryData] of Object.entries(regionData)) {
      if (regions.length && !regions.includes(regionKey)) continue;

      totalRegionData[monthKey][regionKey] =
        totalRegionData[monthKey][regionKey] || 0;
      totalHeaderRegionData[regionKey] = totalHeaderRegionData[regionKey] || 0;

      for (const count of Object.values(countryData)) {
        totalRegionData[monthKey][regionKey] += count;
        totalHeaderRegionData[regionKey] += count;
      }
    }
  }

  totalHeaderRegionData["Total"] = Object.values(totalHeaderRegionData).reduce(
    (a, b) => a + b,
    0
  );

  return {
    message: "HCPs Analytics fetched successfully.",
    status: 200,
    data: {
      totalHeaderRegionData,
      totalRegionData: Object.fromEntries(
        Object.entries(totalRegionData).reverse()
      ),
      allMonths: Object.keys(allMonths),
      allowedRegions: regions,
    },
  };
};

function getSelectedRegionsFilters(req) {
  let filter = req.body?.filter || { selected_region: [] };
  let selectedRegions = req.body?.filter?.regions ?? null;
  if (selectedRegions) {
    if (typeof selectedRegions === "string") {
      selectedRegions = selectedRegions.split(",").map((r) => r.trim());
    }
    return selectedRegions;
  }
  return filter.selected_region;
}

function getSelectedCountriesFilters(req) {
  let filter = req.body?.filter || { selected_countries: [] };
  let selectedCountries = req.body?.filter?.countries ?? null;
  let selectedRegions = req.body?.filter?.regions ?? null;

  if (selectedCountries && selectedCountries.length) {
    if (typeof selectedCountries === "string") {
      selectedCountries = selectedCountries.split(",").map((c) => c.trim());
    }

    // if regions not set, derive from selectedCountries
    if (!selectedRegions || !selectedRegions.length) {
      selectedRegions = Array.from(
        new Set(
          selectedCountries.map((c) => countryRegionMap[c]).filter((r) => !!r)
        )
      );
      req.body.filter.regions = selectedRegions;
    }
    return selectedCountries;
  } else if (
    (!selectedCountries || !selectedCountries.length) &&
    selectedRegions &&
    selectedRegions.length
  ) {
    // derive countries from selected regions
    const countries = Object.keys(countryRegionMap).filter((c) =>
      selectedRegions.includes(countryRegionMap[c])
    );
    return countries;
  }

  return filter.selected_countries;
}

export const countryRegistrationV2 = async (req, res) => {
  try {
    const countries = (await getSelectedCountriesFilters(req)) || [];
    const regions = (await getSelectedRegionsFilters(req)) || [];

    let year = null;
    const requestedYear = req.body.year;

    if (requestedYear && requestedYear !== "All" && !isNaN(requestedYear)) {
      year = parseInt(requestedYear, 10);
    }

    const currentYear = new Date().getFullYear();
    if (year && (year > currentYear || year < 2022)) {
      year = null;
    }

    // base query
    let countryDataQuery = await prisma.cis_hcp_graph.findMany({
      where: {
        ibu: "onesource_country",
        uploaded_by: 0,
      },
    });

    let graphData = await prisma.cis_hcp_graph.findMany({
      where: {
        ibu: "onesource_country",
        uploaded_by: 0,
        month: 0,
      },
    });

    let allData = [];
    if (year) {
      allData = await prisma.cis_hcp_graph.findMany({
        where: {
          ibu: "onesource_country",
          uploaded_by: 0,
          year: year,
        },
      });

      let modifiedData = null;
      const clonedData = JSON.parse(JSON.stringify(allData));

      for (const data of clonedData) {
        const totalReader = JSON.parse(data.total_reader);

        if (!modifiedData) {
          modifiedData = totalReader;
        } else {
          for (const [region, countriesData] of Object.entries(totalReader)) {
            for (const [country, value] of Object.entries(countriesData)) {
              if (modifiedData[region] && modifiedData[region][country]) {
                modifiedData[region][country] += value;
              } else {
                if (!modifiedData[region]) modifiedData[region] = {};
                modifiedData[region][country] = value;
              }
            }
          }
        }
      }

      graphData = graphData.map((d) => ({
        ...d,
        total_reader: JSON.stringify(modifiedData),
      }));
    } else {
      allData = await countryDataQuery;
    }

    let totalReadersByCountry = {};
    const countryDataList = [
      { name: "LATAM", id: "LATAM" },
      { name: "African Group 1", id: "African Group 1" },
      { name: "US", id: "US" },
      { name: "SEA", id: "SEA" },
      { name: "MENA", id: "MENA" },
      { name: "EU", id: "EU" },
      { name: "ZAF", id: "ZAF" },
      { name: "Mexico", id: "Mexico" },
      { name: "TINBS", id: "TINBS" },
      { name: "Other", id: "Other" },
      { name: "CEE/CIS", id: "CEE/CIS" },
      { name: "Russian Federation", id: "Russian Federation" },
      { name: "Canada", id: "Canada" },
      { name: "Brazil", id: "Brazil" },
    ];

    let countryDataArrays = {};
    for (const c of countryDataList) {
      countryDataArrays[c.name] = {
        name: c.name,
        id: c.id,
        data: [],
        series: [],
        categories: [],
      };
    }

    // region/country filtering
    if (regions.length > 0 || countries.length > 0) {
      const filteredCountries = countryDataList.filter(
        (c) => regions.length === 0 || regions.includes(c.name)
      );

      countryDataArrays = Object.fromEntries(
        filteredCountries.map((c) => [c.name, countryDataArrays[c.name]])
      );
    }

    // calculate totals by country
    for (const entry of graphData) {
      let decodedData = JSON.parse(entry.total_reader);

      if (decodedData["EE/CIS"]) {
        decodedData["CEE/CIS"] = decodedData["EE/CIS"];
        delete decodedData["EE/CIS"];
      }

      for (const [country, data] of Object.entries(decodedData)) {
        if (countryDataArrays[country]) {
          if (!totalReadersByCountry[country]) {
            totalReadersByCountry[country] = 0;
          }

          let filteredData = data;
          if (countries.length > 0) {
            filteredData = Object.fromEntries(
              Object.entries(data).filter(([key]) => countries.includes(key))
            );
          }

          totalReadersByCountry[country] += Object.values(filteredData).reduce(
            (a, b) => a + b,
            0
          );
        }
      }
    }

    // process each country
    for (const [countryKey, countryArray] of Object.entries(
      countryDataArrays
    )) {
      if (totalReadersByCountry[countryKey]) {
        for (const entry of graphData) {
          let decodedData = JSON.parse(entry.total_reader);

          if (decodedData["EE/CIS"]) {
            decodedData["CEE/CIS"] = decodedData["EE/CIS"];
            delete decodedData["EE/CIS"];
          }

          if (decodedData[countryKey]) {
            for (const [key, value] of Object.entries(
              decodedData[countryKey]
            )) {
              if (countries.length > 0 && !countries.includes(key)) {
                continue;
              }

              if (value !== 0) {
                const percentage =
                  Math.round(
                    ((value * 100) / totalReadersByCountry[countryKey]) * 100
                  ) / 100;

                countryArray.data.push([key, value]);
                countryArray.categories.push(key);
                countryArray.series.push(value);
              }
            }
          }
        }
      }
    }

    return {
      status: 200,
      message: "Data fetched successfully.",
      data: {
        sumArray: totalReadersByCountry,
        countryDataArrays,
      },
    };
  } catch (error) {
    console.error("Error in countryRegistrationV2:", error);
    return res.status(500).json({
      status: "500",
      message: "Internal server error",
    });
  }
};

export const calculateUserRegionStatsService = async () => {
  const ignoreList = await ignoreIds();

  // first run for overall data (0,0)
  let users = await commonQuery(ignoreList);

  let regionUserCounts = buildRegionStats(users);
  await saveOrUpdateGraphData(regionUserCounts, 0, 0);

  // monthly breakdown
  let start = new Date("2023-05-01");
  let end = new Date();
  let monthCursor = new Date(start);

  while (monthCursor < end) {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth() + 1;

    let usersByMonth = await commonQuery(ignoreList, year, month);
    let regionUserCountsByMonth = buildRegionStats(usersByMonth);

    await saveOrUpdateGraphData(regionUserCountsByMonth, month, year);

    monthCursor.setMonth(monthCursor.getMonth() + 1);
  }

  return { status: 200, message: "data inserted", data: "done" };
};

// helper to build stats (similar to PHP loops)
const buildRegionStats = (users) => {
  // init
  let regionUserCounts = {};
  Object.values(regionMappings).forEach((region) => {
    regionUserCounts[region] = {};
  });

  let userRegionStats = {};

  for (let user of users) {
    let tempRegion = "Other";
    if (regionMappings[user.country]) {
      tempRegion = regionMappings[user.country];
    }
    let tempCountry =
      user.country === "0" || user.country === "" ? "Unknown" : user.country;

    if (!userRegionStats[tempRegion]) userRegionStats[tempRegion] = {};
    if (!userRegionStats[tempRegion][tempCountry])
      userRegionStats[tempRegion][tempCountry] = 0;

    userRegionStats[tempRegion][tempCountry]++;
  }

  for (let region in userRegionStats) {
    for (let country in userRegionStats[region]) {
      regionUserCounts[region][country] = userRegionStats[region][country];
    }
  }

  return regionUserCounts;
};

const saveOrUpdateGraphData = async (regionUserCounts, month, year) => {
  const existing = await prisma.cis_hcp_graph.findFirst({
    where: {
      ibu: "onesource_country",
      month,
      year,
      // uploaded_by: "0",
      uploaded_by: "18207",
    },
  });

  if (existing) {
    await prisma.cis_hcp_graph.update({
      where: { id: existing.id },
      data: {
        total_reader: JSON.stringify(regionUserCounts),
      },
    });
  } else {
    await prisma.cis_hcp_graph.create({
      data: {
        ibu: "onesource_country",
        // uploaded_by: "0",
        uploaded_by: "18207",
        month,
        year,
        total_reader: JSON.stringify(regionUserCounts),
      },
    });
  }
};

const commonQuery = async (ignoreList, year = null, month = null) => {
  let dateFilter = "";
  if (year && month) {
    dateFilter = ` AND YEAR(tr.\`Created\`) = ${year} AND MONTH(tr.\`Created\`) = ${month}`;
  }

  const query = `
  SELECT DISTINCT u.id AS user_id, u.country, u.email, u.name, tr.Created
  FROM users u
  JOIN (
    SELECT tr1.*
    FROM timeline_reader tr1
    JOIN (
      SELECT user_id, MAX(id) AS max_id
      FROM timeline_reader
      WHERE app_used LIKE 'onesource'
      GROUP BY user_id
    ) t2 ON tr1.id = t2.max_id
  ) tr ON tr.user_id = u.id
  WHERE tr.app_used LIKE 'onesource'
    AND u.country != ''
    AND u.country != '0'
    AND u.email NOT LIKE '%@octapharma%'
    AND u.email NOT LIKE '%shinedezign%'
    AND u.email NOT LIKE '%docintel%'
    AND u.email NOT LIKE '%julien%'
    AND tr.Created != '0000-00-00 00:00:00'
    AND u.id NOT IN (${ignoreList.join(",")})
    ${dateFilter}
  ORDER BY tr.Created DESC
`;

  return await prisma.$queryRawUnsafe(query);
};

export const getDashboardDataService = async (createdBy) => {
  const result = await prisma.cis_graph_data.findFirst({
    where: {
      graph_name: "dashboard_analytics",
      send_by: createdBy,
    },
  });

  if (!result) return null;

  let parsedGraphData = null;
  try {
    parsedGraphData =
      typeof result.graph_data === "string"
        ? JSON.parse(result.graph_data)
        : result.graph_data;
  } catch (err) {
    console.error("Error parsing graph_data:", err);
  }

  return {
    ...result,
    graph_data: parsedGraphData,
  };
};


export const getDashboardAnalytics = async (isCron = false ,body ,createdBy) => {
    const data = {};
    console.log(createdBy,'createdBy');
    const posts = await prisma.highlight.findMany({
      where: { live_status: 1 , user_id : createdBy},
      select: {
        id: true,
        heading: true,
        sub_heading: true,
        image_url: true,
      },
    });
    data.highlights = await getItemViews(posts, "Highlights", body);
    return data;
    let events = await prisma.event.findMany({
      select: {
        id: true,
        heading: true,
        date: true,
        end_date: true,
        start_time: true,
        end_time: true,
        mode: true,
        image_url: true,
        live_status: true,
        created_at: true,
        poster_url: true,
        timezone: true,
        address: true,
        real_event_id: true,
      },
    });

    events = events
      .filter((event) => event.current_event_status === "Upcoming")
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    data.events = await getItemViews(
      events,
      await prisma.tracking.findMany({ where: { action: "Event" } })
    );

    const videos = await prisma.video.findMany({
      where: { live_status: 1 },
      select: {
        id: true,
        heading: true,
        sub_heading: true,
        video_url: true,
        poster_url: true,
        video_duration: true,
        live_status: true,
      },
    });

    const videoViews = await getItemViews(
      videos,
      await prisma.video_tracking.findMany({ where: { action: "Expert opinions" } })
    );
    data.expert_opinions = await getVideosRatings(videoViews);
    const questions = await prisma.question.findMany({
      where: { live_status: 1 },
      orderBy: { created_at: "desc" },
      take: 1,
      include: {
        option: {
          select: {
            id: true,
            question_id: true,
            question_option: true,
            created_at: true,
            userAnswers: {
              select: {
                id: true,
                option_id: true,
                user_id: true,
              },
            },
          },
        },
      },
    });

    data.your_opinions = await graphDataTable(questions);
    if (isCron) {
      return data;
    }

    return data;
    
};
export const dashboardCronService = async (req) => {
  const createdBy = req.createdBy.id;
  const analyticsData = {
    dashboard_analytics: await getDashboardAnalytics(true,req.body,createdBy),
    // hcp_analytics: await getHcpsAnalytics(true),
    // symposium_analytics: await getSymposiumAnalytics(true),
  };
  return analyticsData;

  // return prisma.cis_graph_data.upsert({
  //   where: {
  //     graph_name_send_by: { graph_name: "dashboard_analytics", send_by: createdBy },
  //   },
  //   update: {
  //     distribute_id: 0,
  //     graph_data: JSON.stringify(analyticsData),
  //     updated: new Date(),
  //   },
  //   create: {
  //     graph_name: "dashboard_analytics",
  //     send_by: createdBy,
  //     distribute_id: 0,
  //     graph_data: JSON.stringify(analyticsData),
  //     updated: new Date(),
  //   },
  // });
};

export const processAnalytics = async (req) => {
  const sectionName = req.body.sectionName || "";
  const sectionId = req.body.sectionId ? parseInt(req.body.sectionId) : 0;
  const symposiumId = req.body.symposiumId
    ? parseInt(req.body.symposiumId)
    : null;
  const isRatingPage = req.body.isRatingPage || "";
  let year =
    req.body.year && req.body.year !== "all" ? parseInt(req.body.year) : null;

  let method = sectionName;
  if (method === "HCPs") {
    return await countryRegistrationV2(req);
  }

  method = methodMapping[method] || method;
  let allUsers = [];

  if (["rating", "symposium-rating"].includes(method)) {
    allUsers = await getUsersRatingQuery(
      sectionId,
      isRatingPage,
      symposiumId,
      req
    );
  } else if (method === "Your opinion") {

    allUsers = await getUserAnswersWithOptions(year, sectionId);
  } else if (method === "Symposium Materials") {
    const [activity, titles, liveStatus] = await symposiumMaterialAnalytics(
      symposiumId,
      sectionId,
      year,
      req
    );

    const userIds = activity.map((a) => a.user_id);

    const usersArray = await prisma.users.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true, country: true },
    });
    const users = new Map(usersArray.map((u) => [u.id, u]));

    const activityData = activity.filter((a) => users.has(a.user_id));
    allUsers = buildUserActivityData(
      method,
      activityData,
      Object.fromEntries(users)
    );
  } else {
    const [activity, titles, liveStatus] = await getActivityQuery(
      method,
      sectionId,
      year
    );

    const userIds = activity.map((a) => a.user_id);
    const users = await prisma.users.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true, country: true },
    });

    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
    const activityData = activity.filter((a) => userMap[a.user_id]);

    allUsers = buildUserActivityData(method, activityData, userMap);

    allUsers = allUsers.map((entry) => ({
      ...entry,
      title: titles[entry.article_id] || "Unknown Title",
      live_status: liveStatus[entry.article_id] || 0,
    }));
  }

  return allUsers;
};
async function symposiumMaterialAnalytics(
  symposiumId,
  key = null,
  year = "all",
  req
) {
  let activity;
  console.log("Fetching symposium material analytics...");

  if (!symposiumId) {
    activity = await SymposiumTracking.find({
      [`viewClicked_${key}`]: key,
    });
  } else {
    if (!Array.isArray(symposiumId)) {
      symposiumId = parseInt(symposiumId);
      activity = await SymposiumTracking.find({
        article_id: symposiumId,
      });
    } else {
      symposiumId = symposiumId.map((id) => parseInt(id));
      activity = await SymposiumTracking.find({
        article_id: { $in: symposiumId },
      });
    }
  }

  // const selectedDates = getSelectedDatesFilters(req);

  // if (year !== null) {
  //   activity = activity.filter((doc) => doc.year === year);
  // } else if (selectedDates.length > 0 && year === null) {
  //   activity = activity.filter((doc) => selectedDates.includes(doc.year));
  // }

  if (!symposiumId) {
    const sortedData = activity.sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
    const count = activity.length;
    return [sortedData, count, key];
  }

  // If symposiumId exists, get latest (sort by created_at descending)
  activity = activity.sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );

  const userIds = activity.map((act) => act.user_id);
  const users = await prisma.users
    .find({ id: { $in: userIds } })
    .select("id name email country")
    .lean();

  const allUsers = [];
  for (const act of activity) {
    const userData = users.find((u) => u.id === act.user_id);
    if (userData) {
      userData.created_at = act.created_at;
      allUsers.push({ ...userData, ...act });
    }
  }

  const materialData = {};
  const uniqueViewers = {};

  for (const entry of allUsers) {
    const clickedKeys = Object.keys(entry).filter((k) =>
      k.startsWith("viewClicked_")
    );

    for (const key of clickedKeys) {
      const materialId = entry[key];

      if (!materialData[materialId]) {
        const material = await SymposiumMaterial.findOne({ id: materialId })
          .select("title cover_image")
          .lean();

        materialData[materialId] = {
          material_id: materialId,
          title: material ? material.title : null,
          thumbnail: material ? material.cover_image : null,
          total: 0,
          unique: 0,
        };
        uniqueViewers[materialId] = [];
      }

      materialData[materialId].total++;

      if (!uniqueViewers[materialId].includes(entry.user_id)) {
        uniqueViewers[materialId].push(entry.user_id);
        materialData[materialId].unique++;
      }
    }
  }

  return Object.values(materialData);
}

const buildUserActivityData = (method, activityData, users) => {
  const allUsers = {};

  for (const activity of activityData) {
    const userId = activity["user_id"];
    const key = `${userId}${activity["article_id"]}`;

    if (!allUsers[key]) {
      const user = users[userId];
      if (user) {
        allUsers[key] = { ...user };
        allUsers[key]["view_count"] = 0;
        allUsers[key]["created_at"] = activity["created_at"];
      }
    }

    if (allUsers[key]) {
      allUsers[key]["view_count"]++;

      if (
        !allUsers[key]["created_at"] ||
        new Date(activity["created_at"]) > new Date(allUsers[key]["created_at"])
      ) {
        allUsers[key]["created_at"] = activity["created_at"];
      }

      allUsers[key]["article_id"] = activity["article_id"];

      if (
        ["Expert opinions", "Symposium", "Symposium Highlights Video"].includes(
          method
        )
      ) {
        if (!allUsers[key]["time_spent_seconds"]) {
          allUsers[key]["time_spent_seconds"] = 0;
        }

        allUsers[key]["time_spent_seconds"] += calculateTimeSpent(
          activity["video_start_time"],
          activity["video_end_time"]
        );
        allUsers[key]["time_spent"] = formatTimeSpent(
          allUsers[key]["time_spent_seconds"]
        );
      }
    }
  }

  const sortedUsers = Object.values(allUsers).sort(
    (a, b) => new Date(b["created_at"]) - new Date(a["created_at"])
  );
  return sortedUsers;
};

export async function getUserAnswersWithOptions(year = null, id = 0, req) {
  let questions = await prisma.one_source_questions.findMany({
    where: id ? { id: Number(id) } : {},
    orderBy: { id: "desc" },
    include: {
      options: {
        select: {
          id: true,
          question_id: true,
          question_option: true,
          created_at: true,
          user_answers: {
            select: {
              option_id: true,
              user_id: true,
              created_at: true,
            },
          },
        },
      },
    },
  });

  const data = [];

  console.log("Total questions fetched:", questions);
  for (const question of questions) {
    let userIds = [];
    const optionsMapping = {};

    for (const opt of question.options) {
      optionsMapping[opt.id] = opt.question_option;
      for (const ans of opt.user_answers) {
        userIds.push(ans.user_id);
      }
    }

    const validUserIds = await getValidUserCount(userIds);

    const users = await prisma.users.findMany({
      where: { id: { in: validUserIds } },
      select: { id: true, name: true, email: true, country: true },
    });

    const userMapping = users.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {});

    // Step 3: Build response data
    for (const opt of question.options) {
      for (const ans of opt.user_answers) {
        const user = userMapping[ans.user_id];
        if (user) {
          let tempData = {
            article_id: question.id,
            name: user.name,
            email: user.email,
            country: user.country,
            title: question.question_title ?? "",
            live_status: question.live_status ?? "",
            answer: opt.question_option,
            answer_created_at: dayjs(ans.created_at).format(
              "DD MMMM YYYY hh:mm A"
            ),
            created_at: dayjs(ans.created_at).format("DD MMMM YYYY hh:mm A"),
          };

          if (id) {
            tempData.article_id = opt.id;
            tempData.title = opt.question_option;
          }

          data.push(tempData);
        }
      }
    }
  }

  return data;
}

async function getValidUserCount(userIds) {
  if (!userIds.length) return [];
  const users = await prisma.users.findMany({
    where: { id: { in: userIds } },
    select: { id: true },
  });
  return users.map((u) => u.id);
}

export async function getUsersRatingQuery(
  videoId = 0,
  rating,
  symposiumId = null,
  req
) {
  let query = `
        SELECT 
            one_source_ratings.user_id,
            users.name,
            users.email,
            users.country,
            one_source_ratings.rating,
            one_source_ratings.rating AS article_id,
            CONCAT(one_source_ratings.rating, ' ★') AS title,
            DATE_FORMAT(one_source_ratings.created_at, '%d %M %Y %h:%i %p') AS created_at
        FROM users
        JOIN one_source_ratings ON users.id = one_source_ratings.user_id
        WHERE one_source_ratings.video_id = ?
    `;
  const params = [videoId];

  if (symposiumId) {
    query += " AND one_source_ratings.symposium_id = ?";
    params.push(symposiumId);
  }

  const { sql, params: dateParams } = getSelectedDatesQueryRaw(
    "one_source_ratings.created_at",
    null,
    0,
    req
  );

  query += " " + sql;
  params.push(...dateParams);
  const results = await prisma.$queryRawUnsafe(query, ...params);
  return results;
}

async function getActivityQuery(method, id = 0, year = null, req) {
  let model;
  const symposiumId = req?.symposiumId ? parseInt(req.symposiumId) : null;
  const parsedYear = year ? parseInt(year) : null;

  const isExpertSymposium =
    method === "Symposium Highlights Video" || method === "Expert opinions";

  switch (method) {
    case "Event":
      model = "one_source_events";
      break;
    case "Highlights":
      model = "Highlight";
      break;
    case "Symposium Highlights":
      model = "symposium_highlights";
      break;
    case "Symposium Highlights Video":
    case "Expert opinions":
      model = "one_source_videos";
      break;
    case "Event-materials":
      model = "one_source_event_materials";
      break;
    default:
      return [Tracking.find({ id: 0 }), {}, {}];
  }

  let postIds = [];
  let titles = {};
  let liveStatus = {};

  if (model === "one_source_event_materials") {
    const rows = await prisma[model].findMany({
      select: { id: true, title: true, ...(parsedYear && { year: true }) },
      where: { ...(parsedYear && { year: parsedYear }) },
    });

    postIds = rows.map(r => r.id);
    titles = Object.fromEntries(rows.map(r => [r.id, r.title]));
    liveStatus = {};
  } else {
    const rows = await prisma[model].findMany({
      // where: { ...(parsedYear && { year: parsedYear }) },
    });

    postIds = rows.map(r => r.id);
    titles = Object.fromEntries(rows.map(r => [r.id, r.heading]));
    const statusColumn = method === "Event" ? "mode" : "live_status";
    liveStatus = Object.fromEntries(rows.map(r => [r.id, r[statusColumn]]));
  }

  if (method === "Symposium Highlights") {
    const query = await SymposiumTracking.find({
      article_id: { $in: postIds },
      ...(parsedYear && { year: parsedYear }),
    }).select("user_id created_at article_id");

    query.sort((a, b) => b.created_at - a.created_at);
    return [query, titles, liveStatus];
  }

  if (isExpertSymposium) {
    const expertOpinions = await getExpertOpinionsQuery(
      id,
      symposiumId,
      parsedYear,
      method
    );
    return [expertOpinions, titles, liveStatus];
  }

  let timelineQuery = Tracking.find({
    action: method,
    ...(parsedYear && { year: parsedYear }),
  }).select("user_id created_at article_id action flag start_time end_time year month");

  if (id && id !== 0) {
    timelineQuery = timelineQuery.where("article_id", id);
  } else {
    timelineQuery = timelineQuery.where("article_id").in(postIds);
  }

  const results = await timelineQuery.sort({ created_at: -1 });
  return [results, titles, liveStatus];
}


async function getExpertOpinionsQuery(
  id,
  symposiumId = null,
  year = null,
  method = "Expert opinions"
) {
  let query = VideoTracking.find({ action: method });

  if (symposiumId) {
    query = query
      .where("article_id", id)
      .where("symposium_id", symposiumId)
      .sort({ created_at: -1 });
    return await query.lean().exec();
  }

  if (id != 0) {
    query = query.where("article_id", id);
  } else {
    const allVideos = await prisma.one_source_videos.findMany({
      select: { id: true },
    });
    const videoIds = allVideos.map((v) => v.id);
    query = query.where("article_id").in(videoIds);
  }
  return await query.sort({ created_at: -1 }).lean().exec();
}

const methodMapping = {
  "Your Opinion": "Your opinion",
  Highlights: "Highlights",
  "Symposium Highlights": "Symposium Highlights",
  "Symposium Highlights Video": "Symposium Highlights Video",
  "Expert Opinion": "Expert opinions",
  Events: "Event",
  rating: "rating",
  "symposium-rating": "symposium-rating",
  Symposium: "Symposium Highlights Video",
  "Symposium Videos": "Symposium Highlights Video",
  "Symposium Materials": "Symposium Materials",
  "Event materials": "Event-materials",
};

function calculateTimeSpent(startTime, endTime) {
  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();
  const diff = Math.max(end - start, 0);
  return diff;
}

function formatTimeSpent(totalMilliseconds) {
  const totalSeconds = Math.floor(totalMilliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours} Hr, ${minutes} min, ${seconds} sec`;
  } else if (minutes > 0) {
    return `${minutes} min, ${seconds} sec`;
  }

  return `${seconds} sec`;
}
