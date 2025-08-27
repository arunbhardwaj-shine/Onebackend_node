import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as analyticsService from "./rnd.service.js";
import prisma from "../../database/prisma/client.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

dayjs.extend(utc);

// ---------------- IRT Count ----------------
export const getIrtCount = asyncHandler(async (req, res) => {
  const createdBy = req.params.created_by;
  const categoryCounts = await analyticsService.calculateIrtCounts(createdBy, true);

  return sendResponse(res, 200, "IRT Count", categoryCounts);
});

export const getAllIrtCount = asyncHandler(async (req, res) => {
  const createdBy = req.params.created_by;
  const categoryCounts = await analyticsService.calculateIrtCounts(createdBy, false);

  return sendResponse(res, 200, "IRT Count", categoryCounts);
});

// ---------------- Training Completion ----------------
export const trainingCompletion = asyncHandler(async (req, res) => {
  const createdBy = req.params.created_by;
  const sync = parseInt(req.query.sync || 0);
  const initial = parseInt(req.query.initial || 0);

  if (sync === 1) {
    const data = await analyticsService.trainingCompletionCron(createdBy);

    const query = await prisma.cis_graph_data.findFirst({
      where: { graph_name: "training_completion_v2", send_by: createdBy },
      select: { updated: true },
      orderBy: { updated: "desc" },
    });

    return sendResponse(
      res,
      200,
      "Training completion list retrieved successfully.",
      data,
      {
        updated: query
          ? dayjs(query.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
          : null,
      }
    );
  }

  const record = await prisma.cis_graph_data.findFirst({
    where: { graph_name: "training_completion_v2", send_by: createdBy },
    orderBy: { updated: "desc" },
  });

  if (initial === 1) {
    return sendResponse(
      res,
      200,
      "Training completion list retrieved successfully.",
      [],
      {
        updated: record
          ? dayjs(record.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
          : null,
      }
    );
  }

  if (!record) {
    return sendResponse(res, 404, "Training completion data not found.", null);
  }

  let data;
  try {
    data = JSON.parse(record.graph_data);
  } catch (err) {
    return sendResponse(res, 500, "Error decoding JSON data.", [], {
      updated: record.updated
        ? dayjs(record.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
        : null,
    });
  }

  return sendResponse(
    res,
    200,
    "Training completion list retrieved successfully.",
    data,
    {
      updated: record.updated
        ? dayjs(record.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
        : null,
    }
  );
});

export const trainingCompletionCronController = asyncHandler(async (req, res) => {
  const createdBy = req.params.created_by;
  const data = await analyticsService.trainingCompletionCron(createdBy);

  return sendResponse(
    res,
    200,
    "Training completion cron executed successfully.",
    data
  );
});

export const trainingCompletionDown = asyncHandler(async (req, res) => {
  const userId = 2147537995;
  const training_status_code = 2;
  const createdBy = req.params.created_by;
  let trainingStatusCode = training_status_code || 1;

  if (trainingStatusCode == 2 && !createdBy) {
    return res.status(400).json({ error: "created_by is required" });
  }

  const result = await analyticsService.getTrainingCompletion(
    userId,
    createdBy,
    trainingStatusCode
  );

  return sendResponse(
    res,
    200,
    "Training completion list retrieved successfully.",
    result
  );
});

// ---------------- Site Registration ----------------

export const siteRegistration = asyncHandler(async (req, res) => {
  const createdBy = req.params.created_by;

  let finalSort = 0; 

  if (req.method === "POST") {
    // const sort = req.body.sort;
    const sort = req.query.sort;
    finalSort = (sort == 0 || sort === undefined) ? 0 : sort;
  }

  const { formattedData, totalSites } =
    await analyticsService.getSiteRegistrationData(createdBy, finalSort);

  return sendResponse(res, 200, "Graph Of All Registration By IRTs", {
    data: formattedData,
    total_sites: totalSites,
  });
});


export const siteRegistrationList = asyncHandler(async (req, res) => {
  const createdBy = req.params.created_by;

  const { formattedData, totalSites } =
    await analyticsService.getSiteRegistrationList(createdBy);

  return sendResponse(res, 200, "Listing Of All Registration By IRTs", {
    data: formattedData,
    total_sites: totalSites,
  });
});
