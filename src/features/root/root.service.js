import { countryRegionMap } from "../../core/utils/variables/countryRegionMap.js";
import prisma from "../../database/prisma/client.js";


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

    // Query database with Prisma
    let graphData = await prisma.cis_hcp_graph.findMany({
      where: {
        uploaded_by: 0,
        ibu: "onesource_country",
        month: { not: 0 },
        ...(year ? { year: year } : {}),
      },
      orderBy: { id: "asc" },
    });

    // Handle month/year range
    const startMonthYear = "2023-05";
    let currentMonthYear = `${currentYear}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;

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
      message:"HCPs Analytics fetched successfully.",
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
          selectedCountries
            .map((c) => countryRegionMap[c])
            .filter((r) => !!r)
        )
      );
      req.body.filter.regions = selectedRegions;
    }
    return selectedCountries;
  } else if ((!selectedCountries || !selectedCountries.length) && selectedRegions && selectedRegions.length) {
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
      const countries = await  getSelectedCountriesFilters(req) || [];
    const regions = await getSelectedRegionsFilters(req) || [];

    let year = null;
    const requestedYear = req.body.year;

    if (
      requestedYear &&
      requestedYear !== "All" &&
      !isNaN(requestedYear)
    ) {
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
    for (const [countryKey, countryArray] of Object.entries(countryDataArrays)) {
      if (totalReadersByCountry[countryKey]) {
        for (const entry of graphData) {
          let decodedData = JSON.parse(entry.total_reader);

          if (decodedData["EE/CIS"]) {
            decodedData["CEE/CIS"] = decodedData["EE/CIS"];
            delete decodedData["EE/CIS"];
          }

          if (decodedData[countryKey]) {
            for (const [key, value] of Object.entries(decodedData[countryKey])) {
              if (countries.length > 0 && !countries.includes(key)) {
                continue;
              }

              if (value !== 0) {
                const percentage = Math.round(
                  (value * 100) / totalReadersByCountry[countryKey] * 100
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
  const startDate = new Date("2023-05-01");
 
  // First query all timeline users after 2023-05-01
  const timelineUsers = await prisma.timeline_reader.findMany({
    where: {
      Created: { gt: startDate },
    },
    orderBy: { Created: "desc" },
    select: {
      id: true,
      Created: true,
      users: {
        select: {
          id: true,
          name: true,
          email: true,
          country: true,
        },
      },
    },
  });
 
  // ---- function to count users by region ----
  const getRegionCounts = (users) => {
    const regionUserCounts = {};
    Object.values(countryRegionMap).forEach((region) => {
      if (!regionUserCounts[region]) regionUserCounts[region] = {};
    });
 
    users.forEach((userData) => {
      const user = userData.users;
      let region = "Other";
      if (countryRegionMap[user?.country]) {
        region = countryRegionMap[user.country];
      }
 
      let country = user?.country || "Unknown";
      if (country === "0" || country === "") country = "Unknown";
 
      if (!regionUserCounts[region][country]) {
        regionUserCounts[region][country] = 0;
      }
      regionUserCounts[region][country]++;
    });
 
    return regionUserCounts;
  };
 
  // Save first overall data
  const overallCounts = getRegionCounts(timelineUsers);
  await saveOrUpdateGraphData(overallCounts, 0, 0);
 
  // Loop month by month
  let month = new Date("2023-05-01");
  const end = new Date();
 
  while (month < end) {
    const checkMonth = month.getMonth() + 1; // 1-12
    const checkYear = month.getFullYear();
 
    const monthUsers = await prisma.timeline_reader.findMany({
      where: {
        Created: {
          gte: new Date(checkYear, checkMonth - 1, 1),
          lt: new Date(checkYear, checkMonth, 1),
        },
      },
      orderBy: { Created: "desc" },
      select: {
        id: true,
        Created: true,
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            country: true,
          },
        },
      },
    });
 
    const monthCounts = getRegionCounts(monthUsers);
    await saveOrUpdateGraphData(monthCounts, checkMonth, checkYear);
 
    month.setMonth(month.getMonth() + 1);
  }
};
 
// ---- Helper to save graph data ----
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