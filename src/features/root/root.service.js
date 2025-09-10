// import { ignoreIds } from "../../core/utils/helper.js";
import { countryRegionMap } from "../../core/utils/variables/countryRegionMap.js";
import prisma from "../../database/prisma/client.js";
import Tracking from "../../database/models/mongodb/Tracking.js";
import SymposiumTracking from "../../database/models/mongodb/SymposiumTracking.js";
import VideoTracking from "../../database/models/mongodb/VideoTracking.js";

import {
  getSelectedDatesQuery,
  getSelectedDatesMongoQuery,
  getValidUserCount,
  getSelectedDatesFilters,
} from "../../core/utils/helper.js";
import dayjs from "dayjs";
const regionMappings = {
  Bolivia: "LATAM",
  Argentina: "LATAM",
  "United States": "US",
  Thailand: "SEA",
  Chile: "LATAM",
  "Palestinian Territory, Occupied": "Other",
  "Iran, Islamic Republic of": "Other",
  Spain: "EU",
  Hungary: "EE/CIS",
  Germany: "EU",
  Uruguay: "LATAM",
  "Saudi Arabia": "MENA",
  Paraguay: "LATAM",
  "South Africa": "ZAF",
  Kazakhstan: "EE/CIS",
  Romania: "EE/CIS",
  "United Arab Emirates": "MENA",
  "Syrian Arab Republic": "MENA",
  Sudan: "MENA",
  Egypt: "MENA",
  Bahrain: "MENA",
  Lebanon: "MENA",
  Malaysia: "SEA",
  Lithuania: "EE/CIS",
  Croatia: "EE/CIS",
  France: "EU",
  Poland: "EE/CIS",
  Latvia: "EE/CIS",
  "Russian Federation": "Russian Federation",
  Nigeria: "African Group 1",
  Netherlands: "EU",
  Portugal: "EU",
  Mexico: "Mexico",
  "United Kingdom": "EU",
  Italy: "EU",
  Belarus: "EE/CIS",
  Slovakia: "EE/CIS",
  Colombia: "LATAM",
  "Taiwan, Province of China": "Other",
  Bulgaria: "EE/CIS",
  Andorra: "Other",
  "B&H": "EE/CIS",
  "Costa Rica": "LATAM",
  Peru: "LATAM",
  Turkey: "TINBS",
  Philippines: "SEA",
  Indonesia: "SEA",
  Canada: "Canada",
  Brazil: "Brazil",
  Austria: "EU",
  Reunion: "Other",
  Australia: "Other",
  Singapore: "SEA",
  Montenegro: "EE/CIS",
  Iraq: "MENA",
  "Sri Lanka": "TINBS",
  Serbia: "EE/CIS",
  Cuba: "LATAM",
  Ukraine: "EE/CIS",
  Azerbaijan: "EE/CIS",
  Algeria: "African Group 1",
  "Dominican Republic": "LATAM",
  "New Caledonia": "Other",
  Ecuador: "LATAM",
  "Czech Republic": "EE/CIS",
  Georgia: "EE/CIS",
  Panama: "LATAM",
  Japan: "Other",
  Israel: "MENA",
  Nicaragua: "LATAM",
  Sweden: "EU",
  Switzerland: "EU",
  Kenya: "African Group 1",
  "New Zealand": "Other",
  India: "TINBS",
  Bahamas: "LATAM",
  "Viet Nam": "SEA",
  Belgium: "EU",
  Estonia: "EE/CIS",
  "North Macedonia": "EE/CIS",
  Jordan: "MENA",
  Oman: "MENA",
  Nepal: "TINBS",
  Angola: "Other",
  Albania: "EE/CIS",
  Uzbekistan: "EE/CIS",
  IBU: "Other",
  Russia: "Russian Federation",
  Afghanistan: "Other",
  "American Samoa": "Other",
  Anguilla: "Other",
  Antarctica: "Other",
  "Antigua and Barbuda": "Other",
  Armenia: "Other",
  Aruba: "Other",
  Bangladesh: "TINBS",
  Barbados: "LATAM",
  Belize: "Other",
  Benin: "African Group 1",
  Bermuda: "Other",
  Bhutan: "Other",
  Botswana: "African Group 1",
  "Bouvet Island": "Other",
  "British Indian Ocean Territory": "Other",
  "Brunei Darussalam": "Other",
  "Burkina Faso": "African Group 1",
  Burundi: "African Group 1",
  Cambodia: "Other",
  Cameroon: "African Group 1",
  "Cape Verde": "Other",
  "Cayman Islands": "Other",
  "Central African Republic": "African Group 1",
  Chad: "African Group 1",
  China: "Other",
  "Christmas Island": "Other",
  "Cocos (Keeling) Islands": "Other",
  Comoros: "African Group 1",
  Congo: "African Group 1",
  "Congo, The Democratic Republic of The": "African Group 1",
  "Cook Islands": "Other",
  "Cote D'ivoire": "African Group 1",
  Cyprus: "Other",
  Denmark: "EU",
  Djibouti: "African Group 1",
  Dominica: "Other",
  "El Salvador": "LATAM",
  "Equatorial Guinea": "Other",
  Eritrea: "African Group 1",
  Ethiopia: "African Group 1",
  "Falkland Islands (Malvinas)": "Other",
  "Faroe Islands": "Other",
  Fiji: "Other",
  Finland: "EU",
  "French Guiana": "Other",
  "French Polynesia": "Other",
  "French Southern Territories": "Other",
  Gabon: "African Group 1",
  Gambia: "African Group 1",
  Ghana: "African Group 1",
  Gibraltar: "Other",
  Greece: "EU",
  Greenland: "Other",
  Grenada: "Other",
  Guadeloupe: "Other",
  Guam: "Other",
  Guatemala: "LATAM",
  Guinea: "African Group 1",
  "Guinea-bissau": "Other",
  Guyana: "Other",
  Haiti: "Other",
  "Heard Island and Mcdonald Islands": "Other",
  "Holy See (Vatican City State)": "Other",
  Honduras: "LATAM",
  "Hong Kong": "Other",
  Iceland: "Other",
  Ireland: "EU",
  Jamaica: "LATAM",
  Kiribati: "Other",
  Korea: "Other",
  Kosovo: "Other",
  Kuwait: "MENA",
  Kyrgyzstan: "Other",
  "Lao People's Democratic Republic": "Other",
  Lesotho: "African Group 1",
  Liberia: "African Group 1",
  "Libyan Arab Jamahiriya": "Other",
  Liechtenstein: "Other",
  Luxembourg: "Other",
  Macao: "Other",
  Madagascar: "African Group 1",
  Malawi: "African Group 1",
  Maldives: "Other",
  Mali: "African Group 1",
  Malta: "Other",
  "Marshall Islands": "Other",
  Martinique: "Other",
  Mauritania: "African Group 1",
  Mauritius: "Other",
  Mayotte: "Other",
  "Micronesia, Federated States of": "Other",
  "Moldova, Republic of": "Other",
  Monaco: "Other",
  Mongolia: "Other",
  Montserrat: "Other",
  Mozambique: "Other",
  Myanmar: "Other",
  Namibia: "African Group 1",
  Nauru: "Other",
  "Netherlands Antilles": "Other",
  Niger: "African Group 1",
  Niue: "Other",
  "Norfolk Island": "Other",
  "Northern Mariana Islands": "Other",
  Norway: "EU",
  Nordic: "Other",
  Pakistan: "MENA",
  Palau: "Other",
  "Papua New Guinea": "Other",
  Pitcairn: "Other",
  "Puerto Rico": "Other",
  Qatar: "MENA",
  Rwanda: "African Group 1",
  "Saint Helena": "Other",
  "Saint Kitts and Nevis": "Other",
  "Saint Lucia": "Other",
  "Saint Pierre and Miquelon": "Other",
  "Saint Vincent and The Grenadines": "Other",
  Samoa: "Other",
  "San Marino": "Other",
  "Sao Tome and Principe": "Other",
  Senegal: "African Group 1",
  Seychelles: "African Group 1",
  "Sierra Leone": "African Group 1",
  Slovenia: "EE/CIS",
  "Solomon Islands": "Other",
  Somalia: "African Group 1",
  "South Georgia and The South Sandwich Islands": "Other",
  Suriname: "Other",
  "Svalbard and Jan Mayen": "Other",
  Swaziland: "Other",
  Tajikistan: "Other",
  "Tanzania, United Republic of": "African Group 1",
  "Timor-leste": "Other",
  Togo: "African Group 1",
  Tokelau: "Other",
  Tonga: "Other",
  "Trinidad and Tobago": "LATAM",
  Tunisia: "African Group 1",
  Turkmenistan: "Other",
  "Turks and Caicos Islands": "Other",
  Tuvalu: "Other",
  Uganda: "African Group 1",
  "United States Minor Outlying Islands": "Other",
  Vanuatu: "Other",
  Venezuela: "LATAM",
  "Virgin Islands, British": "Other",
  "Virgin Islands, U.S.": "Other",
  "Wallis and Futuna": "Other",
  "Western Sahara": "Other",
  Yemen: "MENA",
  Zambia: "African Group 1",
  Zimbabwe: "African Group 1",
  "Korea, Republic of": "Other",
  "Korea, Democratic People's Republic of": "Other",
  Libya: "African Group 1",
  Morocco: "African Group 1",
  "São Tomé and Príncipe": "African Group 1",
  "South Sudan": "African Group 1",
  Eswatini: "African Group 1",
  Palestine: "MENA",
  Curacao: "LATAM",
};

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

// const buildRegionStats = (users) => {
//   let regionUserCounts = {};

//   // 1. Initialize with all regions and countries = 0
//   Object.entries(regionMappings).forEach(([country, region]) => {
//     if (!regionUserCounts[region]) {
//       regionUserCounts[region] = {};
//     }
//     regionUserCounts[region][country] = 0;
//   });

//   // 2. Count users
//   for (let user of users) {
//     let tempRegion = regionMappings[user.country] || "Other";
//     let tempCountry =
//       user.country === "0" || user.country === "" ? "Unknown" : user.country;

//     if (!regionUserCounts[tempRegion]) {
//       regionUserCounts[tempRegion] = {};
//     }
//     if (regionUserCounts[tempRegion][tempCountry] === undefined) {
//       regionUserCounts[tempRegion][tempCountry] = 0;
//     }

//     regionUserCounts[tempRegion][tempCountry]++;
//   }

//   return regionUserCounts;
// };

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

// export const ignoreIds = async () => {
//   const ALL_CIS_IDS = [
//     29836198, 2147494219, 2147494218, 2147494217, 2147498474, 22899,
//   ];
//   const userStatusFilter = [1, 3, 4, 5];

//   // Fetch profileIds
//   let profileQuery = await prisma.profiles.findMany({
//     where: {
//       created_by: { in: ALL_CIS_IDS },
//       webinar_event_id: 0,
//        user_status: { in: userStatusFilter }
//     },
//     select: { user_id: true },
//   });

//   const profileIds = [...new Set(profileQuery.map((p) => Number(p.user_id)))].filter(Boolean); // unique IDs
//   // console.log(profileIds?.length)
// // return profileIds
//   // If no profileIds, fallback to dummy id
//   const userIdsResult = await prisma.users.findMany({
//     where: {
//       id: { in:  profileIds},
//     },
//     select: { id: true, pharma_country: true },
//   });

//   const userIds = userIdsResult.map((u) => u.id);
// // return userIds;
//   // Merge with hardcoded IDs
//   return [
//     ...profileIds,
//     2147501158, 2147518406, 2147532264, 2147501106, 2147532412, 2147528355,
//     2147530520, 2147530480, 2147530479, 2147530478, 2147528353, 2147528347,
//     2147528345, 2147528335, 2147487329, 2147528333, 2147528283, 2147528291,
//     2147518423, 2147528258, 2147528255, 2147528274, 2147528275, 2147528276,
//     2147528277, 2147528278, 29510, 29837060, 2147532266, 2147528327, 2147528312,
//     2147528295, 2147528260, 2147528257, 2147528235, 2147528252, 2147528257,
//     2147528260, 2147528272, 2147528273, 2147528290, 2147528292, 2147528295,
//     2147528296, 2147528301, 2147528302, 2147528303, 2147528312, 2147528313,
//     2147528348, 2147528363, 296646,
//   ];
// };

export const ignoreIds = async () => {
  const ALL_CIS_IDS = [
    29836198, 2147494219, 2147494218, 2147494217, 2147498474, 22899,
  ];
  const userStatusFilter = [1, 3, 4, 5];

  // Fetch profileIds
  let profileQuery = await prisma.profiles.findMany({
    where: {
      created_by: { in: ALL_CIS_IDS },
      webinar_event_id: 0,
      user_status: { in: userStatusFilter },
    },
    select: { user_id: true },
  });

  const profileIds = [
    ...new Set(profileQuery.map((p) => Number(p.user_id))),
  ].filter(Boolean); // unique IDs
  // console.log(profileIds?.length)
  // return profileIds
  // If no profileIds, fallback to dummy id
  const userIdsResult = await prisma.users.findMany({
    where: {
      id: { in: profileIds },
    },
    select: { id: true, pharma_country: true },
  });

  const userIds = userIdsResult.map((u) => u.id);
  // return userIds;
  // Merge with hardcoded IDs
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
};

// Dashboard APIs And Cron

export const getDashboardDataService = async (createdBy) => {
  const result = await prisma.cis_graph_data.findFirst({
    where: {
      graph_name: "dashboard_analytics",
      send_by: createdBy,
    },
  });

  if (!result) return null;

  // ✅ Fix graph_data formatting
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

export const processAnalytics = async (req) => {
  const id = req.body.sectionId ? parseInt(req.body.sectionId) : null;
  let method = req.body.sectionName ?? "";

  if (method === "HCPs") {
    return countryRegistrationV2(req);
  }

  method = methodMapping[method] ?? method;

  const dataSymposiumId = req.body.symposiumId ?? null;
  const isRatingPage = req.body.isRatingPage ?? "";
  let year =
    req.body.year && req.body.year !== "all" ? parseInt(req.body.year) : "all";

  let allUsers = [];

  if (["rating", "symposium-rating"].includes(method)) {
    allUsers = getUsersRatingQuery(id, isRatingPage, dataSymposiumId);
  } else if (method === "Your opinion") {
    year = parseInt(year);
    allUsers = await getUserAnswersWithOptions(year, id);
  } else if (method === "Symposium Materials") {
    year = parseInt(year);

    const [activity, titles, liveStatus] = await symposiumMaterialAnalytics(
      dataSymposiumId,
      id,
      year
    );

    const userIds = activity.map((a) => a.user_id);
    const usersArray = await prisma.users.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, email: true, country: true },
    });

    // Convert to key-value by ID
    const users = {};
    usersArray.forEach((user) => {
      users[user.id] = user;
    });

    const activityData = activity.filter((a) => users[a.user_id]);

    allUsers = buildUserActivityData(method, activityData, users);
  } else {
    const [activity, titles, liveStatus] = await getActivityQuery(
      method,
      id,
      year,
      req
    );

    const userIds = activity.map((item) => item.user_id);

    let users = await prisma.users.findMany({
      where: {
        id: { in: userIds },
      },
      select: {
        id: true,
        name: true,
        email: true,
        country: true,
      },
    });

    users = users.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {});
    let userIdsFromUsers = Object.values(users).map((u) => u.id);

    let activityData = activity.filter((a) =>
      userIdsFromUsers.includes(a.user_id)
    );

    allUsers = buildUserActivityData(method, activityData, users);

    for (let entry of allUsers) {
      entry.title = titles[entry.article_id] ?? "Unknown Title";
    }
    for (let entry of allUsers) {
      entry.live_status = liveStatus[entry.article_id] ?? "Unknown Status";
    }
  }

  return allUsers;
};

async function symposiumMaterialAnalytics(
  symposiumId,
  key = null,
  year = "all"
) {
  let activity;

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

  const selectedDates = getSelectedDatesFilters();

  if (year !== null) {
    activity = activity.filter((doc) => doc.year === year);
  } else if (selectedDates.length > 0 && year === null) {
    activity = activity.filter((doc) => selectedDates.includes(doc.year));
  }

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

async function getUserAnswersWithOptions(year = null, id = 0) {
  const ignoreList = await ignoreIds();
  let questions = await prisma.one_source_questions.findMany({
    where: id ? { id } : {},
    orderBy: { id: "desc" },
    include: {
      options: {
        select: {
          id: true,
          question_id: true,
          question_option: true,
          created_at: true,
          user_answers: {
            where: commonQuery(ignoreList, year), // replicate your PHP commonQuery(year)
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

  // apply same filter logic like getSelectedDatesQuery
  questions = getSelectedDatesQuery(questions, "created_at");

  let data = [];

  for (const question of questions) {
    let userIds = [];
    let optionsMapping = {};

    for (const options of question.options) {
      optionsMapping[options.id] = options.question_option;

      for (const answer of options.user_answers) {
        userIds.push(answer.user_id);
      }
    }

    userIds = await getValidUserCount(userIds);

    // Fetch users that are still valid
    const users = await prisma.users.findMany({
      where: { id: { in: Array.isArray(userIds) ? userIds : [] } },
      select: { id: true, name: true, email: true, country: true },
    });

    const userMapping = {};
    for (const user of users) {
      userMapping[user.id] = user;
    }

    for (const options of question.options) {
      for (const answer of options.user_answers) {
        const user = userMapping[answer.user_id] ?? null;
        if (user) {
          let tempData = {
            article_id: question.id,
            name: user.name,
            email: user.email,
            country: user.country,
            title: question.question_title ?? "",
            live_status: question.live_status ?? "",
            answer: options.question_option,
            answer_created_at: answer.created_at
              ? dayjs(answer.created_at).format("DD MMMM YYYY hh:mm A")
              : "",
            created_at: answer.created_at
              ? dayjs(answer.created_at).format("DD MMMM YYYY hh:mm A")
              : "",
          };

          if (id) {
            tempData.article_id = options.id;
            tempData.title = options.question_option;
          }

          data.push(tempData);
        }
      }
    }
  }
  return data;
}

export function getUsersRatingQuery(videoId, rating, symposiumId = null) {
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

  const { dateQuery, dateParams } = getSelectedDatesQuery(
    "one_source_ratings.created_at"
  );

  if (dateQuery) {
    query += " AND " + dateQuery;
    params.push(...dateParams);
  }
  
  return { query, params };
}

async function getActivityQuery(method, id, year = null, req) {
  if (id === null || id === undefined) {
    id = 0;
  }
  let model;

  const symposiumId = req?.symposiumId ? parseInt(req.symposiumId) : null;
  year = parseInt(year);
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
      model = null;
  }

  if (!model) {
    return [Tracking.find({ id: 0 }), {}, {}];
  }

   model = getSelectedDatesQuery(model, "created_at", year);
   console.log("model",model)
  let postIds, titles, liveStatus;

  if (method === "Event-materials") {
    postIds = (await prisma[model].findMany({ select: { id: true } })).map(
      (m) => m.id
    );

    titles = Object.fromEntries(
      (
        await prisma[model].findMany({
          where: { id: { in: postIds } },
          select: { id: true, title: true },
        })
      ).map((m) => [m.id, m.title])
    );

    liveStatus = {};
  } else {
    const rows = await prisma[model].findMany();
    postIds = rows.map((item) => item.id);

    titles = {};
    rows
      .filter((item) => postIds.includes(item.id))
      .forEach((item) => {
        titles[item.id] = item.heading;
      });
         console.log("method",method)

    const column = method === "Event" ? "mode" : "live_status";
    liveStatus = {};
    rows
      .filter((item) => postIds.includes(item.id))
      .forEach((item) => {
        liveStatus[item.id] = item[column];
      });
  }

  let query;

  if (method === "Symposium Highlights") {
    query = await SymposiumTracking.find({
      article_id: { $in: postIds },
    }).select("user_id created_at article_id");
    query.sort((a, b) => b.created_at - a.created_at); // descending order
    return [query, titles, liveStatus];
  }

  if (isExpertSymposium) {
    const expertOpinions = await getExpertOpinionsQuery(
      id,
      symposiumId,
      year,
      method
    );
    return [expertOpinions, titles, liveStatus];
  }

  let timelineQuery = Tracking.find({ action: method }).select(
    "user_id created_at article_id action flag start_time end_time year month"
  );

  if (id !== 0) {
    timelineQuery = timelineQuery.where("article_id", id);
  } else {
    timelineQuery = timelineQuery.where("article_id").in(postIds);
  }

  //timelineQuery = getSelectedDatesMongoQuery(timelineQuery, year);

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
  // query = getSelectedDatesMongoQuery(query, year);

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
  "Highlights": "Highlights",
  "Symposium Highlights": "Symposium Highlights",
  "Symposium Highlights Video": "Symposium Highlights Video",
  "Expert Opinion": "Expert opinions",
  "Events": "Event",
  "rating": "rating",
  "symposium-rating": "symposium-rating",
  "Symposium": "Symposium Highlights Video",
  "Symposium Videos": "Symposium Highlights Video",
  "Symposium Materials": "Symposium Materials",
  "Event materials": "Event-materials",
};
