import { asyncHandler, sendResponse } from "../utils/shared.js";
import * as analyticsService from "./service.js";
import prisma from "../prisma/client.js";

// export const getIrtCount = asyncHandler(async (req, res) => {
//   try {
//     // const createdBy = req.body.created_by;
//     const createdBy = req.params.created_by;
//     console.log(createdBy, "createdBy");
//     const categoryCounts = await analyticsService.calculateIrtCounts(createdBy, true);

//     return sendResponse(res, 200, "IRT Count", categoryCounts);
//   } catch (error) {
//     return sendResponse(res, 500, "An error occurred: " + error.message, []);
//   }
// });

export async function getIrtCount(req, res) {
  try {
    // const createdBy = req.body.created_by;
    const createdBy = req.params.created_by;
    const categoryCounts = await analyticsService.calculateIrtCounts(createdBy, true);

    return res.json({
      status: 200,
      message: "IRT Count",
      data: categoryCounts,
    });
  } catch (e) {
    return res.json({
      status: 500,
      message: "An error occurred: " + e.message,
      data: [],
    });
  }
}

export const getAllIrtCount = async (req, res) => {
  try {
    // const createdBy = req.body.created_by;
    const createdBy = req.params.created_by;

    // Reusable function like your calculateIrtCounts
    const calculateIrtCounts = async (createdBy, someFlag = false) => {
      // Example logic: count profiles grouped by category/status
      // Adjust fields based on your schema
      const counts = await prisma.profiles.groupBy({
        by: ["user_status"],
        where: {
          created_by: createdBy,
          IRT: true,
          user_id: { not: 0 },
        },
        _count: { _all: true },
      });

      return counts.map((c) => ({
        status: c.user_status,
        count: c._count._all,
      }));
    };

    const categoryCounts = await calculateIrtCounts(createdBy, false);

    return res.status(200).json({
      status: 200,
      message: "IRT Count",
      data: categoryCounts,
    });
  } catch (error) {
    return res.status(500).json({
      status: 500,
      message: "An error occurred: " + error.message,
      data: [],
    });
  }
};

export const trainingCompletion = asyncHandler(async (req, res) => {
  try {
    //   const createdBy = req.body.created_by;
    // const sync = req.body.sync || 0;
    // const initial = req.body.initial || 0;

    const createdBy = req.params.created_by;
    const sync = parseInt(req.query.sync || 0, 10);    
    const initial = parseInt(req.query.initial || 0, 10);

    if (sync === 1) {
      // Call cron function
      const data = await analyticsService.trainingCompletionCron(createdBy);

      // Fetch last updated
      const query = await prisma.cis_graph_data.findFirst({
        where: {
          graph_name: "training_completion_v2",
          send_by: createdBy,
        },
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

    const query = prisma.cis_graph_data.findFirst({
      where: {
        graph_name: "training_completion_v2",
        send_by: createdBy,
      },
      orderBy: { updated: "desc" },
    });

    if (initial === 1) {
      const result = await query;
      return sendResponse(
        res,
        200,
        "Training completion list retrieved successfully.",
        [],
        {
          updated: result
            ? dayjs(result.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
            : null,
        }
      );
    }

    const record = await query;
    if (!record) {
      return sendResponse(
        res,
        404,
        "Training completion data not found.",
        null
      );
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
  } catch (error) {
    console.error("Error retrieving training completion data:", error.message);
    return sendResponse(
      res,
      500,
      "An error occurred while retrieving training completion data.",
      []
    );
  }
});

export const siteRegistration = asyncHandler(async (req, res) => {
    try {
    //   const sort = req.body.sort || 0;
    //   const createdBy = req.body.created_by;
      const createdBy = req.params.created_by;
      const sort = 0;
  
      const siteData = await analyticsService.getSiteWiseIrtData(createdBy, sort);
  
      return res.status(200).json({
        status: 200,
        message: 'Graph Of All Registration By IRTs',
        data: siteData.formattedData,
        total_sites: siteData.totalSites,
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        status: 500,
        message: 'An error occurred',
        data: [],
      });
    }
});

export const siteRegistrationList = asyncHandler(async (req, res) => {
    try {
    //   const createdBy = req.body.created_by;
    const createdBy = req.params.created_by;
  
      const { formattedData, totalSites } = await analyticsService.getSiteRegistrationList(createdBy);
  
      return res.status(200).json({
        status: 200,
        message: "Listing Of All Registration By IRTs",
        data: formattedData,
        total_sites: totalSites,
      });
    } catch (error) {
      console.error("siteRegistrationList error:", error);
      return res.status(500).json({
        status: 500,
        message: "An error occurred",
        data: [],
      });
    }
});

