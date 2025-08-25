import { sendResponse } from "../utils/shared.js";
import * as analyticsService from "./service.js";
import prisma from "../prisma/client.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

dayjs.extend(utc);

export async function getIrtCount(req, res) {
  try {
    // const createdBy = req.body.created_by;
    const createdBy = req.params.created_by;
    const categoryCounts = await analyticsService.calculateIrtCounts(
      createdBy,
      true
    );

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
    const categoryCounts = await analyticsService.calculateIrtCounts(
      createdBy,
      false
    );

    return res.status(200).json({
      status: 200,
      message: "IRT Count",
      data: categoryCounts,
    });
  } catch (error) {
    return res.status(500).json({
      status: 500,
      message: `An error occurred: ${error.message}`,
      data: [],
    });
  }
};

// export const trainingCompletion = async (req, res) => {
//   try {
//     //   const createdBy = req.body.created_by;
//     // const sync = req.body.sync || 0;
//     // const initial = req.body.initial || 0;

//     const createdBy = req.params.created_by;
    
//     const sync = parseInt(req.query.sync || 0);
//     const initial = parseInt(req.query.initial || 0);
//     // console.log(sync,initial,'createdBy')

//     if (sync === 1) {
//       // Call cron function
     
//       const data = await analyticsService.trainingCompletionCron(createdBy);

//       // Fetch last updated
//       const query = await prisma.cis_graph_data.findFirst({
//         where: {
//           graph_name: "training_completion_v2",
//           send_by: createdBy,
//         },
//         select: { updated: true },
//         orderBy: { updated: "desc" },
//       });

//       return sendResponse(
//         res,
//         200,
//         "Training completion list retrieved successfully.",
//         data,
//         {
//           updated: query
//             ? dayjs(query.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
//             : null,
//         }
//       );
//     }

//     const query = await prisma.cis_graph_data.findFirst({
//       where: {
//         graph_name: "training_completion_v2",
//         send_by: createdBy,
//       },
//       orderBy: { updated: "desc" },
//     });

//     if (initial === 1) {
//       const result = await query;
//       return sendResponse(
//         res,
//         200,
//         "Training completion list retrieved successfully.",
//         [],
//         {
//           updated: result
//             ? dayjs(result.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
//             : null,
//         }
//       );
//     }

//     const record = await query;
//     if (!record) {
//       return sendResponse(
//         res,
//         404,
//         "Training completion data not found.",
//         null
//       );
//     }

//     let data;
//     try {
//       data = JSON.parse(record.graph_data);
//     } catch (err) {
//       return sendResponse(res, 500, "Error decoding JSON data.", [], {
//         updated: record.updated
//           ? dayjs(record.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
//           : null,
//       });
//     }

//     return sendResponse(
//       res,
//       200,
//       "Training completion list retrieved successfully.",
//       data,
//       {
//         updated: record.updated
//           ? dayjs(record.updated).format("DD-MMM-YYYY | hh:mm A [UTC]")
//           : null,
//       }
//     );
//   } catch (error) {
//     console.error("Error retrieving training completion data:", error.message);
//     return sendResponse(
//       res,
//       500,
//       "An error occurred while retrieving training completion data.",
//       []
//     );
//   }
// };


export const trainingCompletion = async (req, res) => {
  try {
    const createdBy = req.params.created_by; // param name matches your route
    const sync = parseInt(req.query.sync || 0);
    const initial = parseInt(req.query.initial || 0);

    if (sync === 1) {
      // Call cron function
      const data = await analyticsService.trainingCompletionCron(createdBy);

      // Fetch last updated row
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

    // ✅ Always await Prisma call
    const record = await prisma.cis_graph_data.findFirst({
      where: {
        graph_name: "training_completion_v2",
        send_by: createdBy,
      },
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
      console.error("JSON parse error:", err);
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
    console.error("Error retrieving training completion data:", error);
    return sendResponse(
      res,
      500,
      "An error occurred while retrieving training completion data.",
      []
    );
  }
};


export const siteRegistration = async (req, res) => {
  try {
    //   const sort = req.body.sort || 0;
    //   const createdBy = req.body.created_by;
    const createdBy = req.params.created_by;
    const sort = 0;

    const { formattedData, totalSites } =
      await analyticsService.getSiteRegistrationData(createdBy, sort);

    return res.status(200).json({
      status: 200,
      message: "Graph Of All Registration By IRTs",
      data: formattedData,
      total_sites: totalSites,
    });
  } catch (err) {
    console.error("siteRegistration error:", err.message);
    return res.status(500).json({
      status: 500,
      message: "An error occurred",
      data: [],
    });
  }
};

export const siteRegistrationList = async (req, res) => {
  try {
    //   const createdBy = req.body.created_by;
    const createdBy = req.params.created_by;

    const { formattedData, totalSites } =
      await analyticsService.getSiteRegistrationList(createdBy);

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
};
