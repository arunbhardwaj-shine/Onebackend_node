import { validationResult } from "express-validator";
import prisma from "../../../database/prisma/client.js";

export const createOrUpdateYourOpinion = async (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return {
      status: 422,
      data: {
        success: false,
        message: "Validation errors",
        errors: errors.array(),
      },
    };
  }

  const { question_title, question_type, option } = req.body;
  const id = req.params.id ? parseInt(req.params.id, 10) : null;
  // const userId = req.body.frontendId || req.user?.id || 0;
    const userId = 18207;

  const result = await prisma.$transaction(async (tx) => {
    let question;

    if (id) {
      question = await tx.one_source_questions.findUnique({ where: { id } });
      if (!question) {
        throw new Error("QUESTION_NOT_FOUND");
      }
    }

    question = await tx.one_source_questions.upsert({
      where: { id: id || 0 },
      update: { question_title, question_type, user_id: userId },
      create: { question_title, question_type, user_id: userId },
    });

    let optionIds = [];

    if (question_type !== "input" && option?.length) {
      for (const opt of option) {
        const savedOption = await tx.one_source_answers.upsert({
          where: { id: opt.id || 0 },
          update: {
            question_option: opt.question_option,
            user_id: userId,
            question_id: question.id,
          },
          create: {
            question_option: opt.question_option,
            user_id: userId,
            question_id: question.id,
          },
        });
        optionIds.push(savedOption.id);
      }
      await tx.one_source_answers.updateMany({
        where: {
          question_id: question.id,
          id: { notIn: optionIds },
          deleted_at: null,
        },
        data: {
          deleted_at: new Date(),
        },
      });
    }

    const localresult = await tx.one_source_questions.findUnique({
      where: { id: question.id },
      include: {
        options: {
          where: { deleted_at: null },
        },
      },
    });

    return localresult;
  });
  return {
    status: id ? 200 : 201,
    data: {
      success: true,
      message: id
        ? "Question updated successfully."
        : "Question created successfully.",
      data: result,
    },
  };
};

export const destroyQuestion = async (req) => {
  const id = parseInt(req.params.id, 10);

  const question = await prisma.one_source_questions.findUnique({
    where: { id },
  });

  if (!question) {
    return {
      status: 404,
      data: { success: false, message: "Question not found." },
    };
  }

  // Soft delete options
  await prisma.one_source_answers.updateMany({
    where: { question_id: id, deleted_at: null },
    data: { deleted_at: new Date() },
  });

  // Soft delete user answers
  await prisma.one_source_user_answers.updateMany({
    where: { question_id: id, deleted_at: null },
    data: { deleted_at: new Date() },
  });

  // Soft delete question itself
  await prisma.one_source_questions.update({
    where: { id },
    data: { deleted_at: new Date() },
  });

  return {
    status: 200,
    data: { success: true, message: "Question deleted successfully." },
  };
};

export const getFilters = async (req) => {
    // Fetch distinct question types from the database
    const filters = await prisma.one_source_questions.findMany({
      distinct: ['question_type'],
      select: { question_type: true },
    });

    // Extract question_type values into an array
    const types = filters.map(item => item.question_type);

    // Map DB values to labels (optional)
    const typeLabels = {
      checkbox: 'Multiple choices',
      radio: 'Single choice',
      text: 'Free text',
    };

    // If you want labels instead of raw DB values, uncomment below:
    const mappedFilters = types.map(type => typeLabels[type] || type);

    return {
      status: 200,
      data : {'Question type': mappedFilters},
    };
 
}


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
  let filter = req.body?.filter || { selected_country: [] };
  let selectedCountries = req.body?.filter?.countries ?? null;
  if (selectedCountries) {
    if (typeof selectedCountries === "string") {
      selectedCountries = selectedCountries.split(",").map((c) => c.trim());
    }
    return selectedCountries;
  }
  return filter.selected_country;
}
