import prisma from "../prisma/client.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";
import customParseFormat from "dayjs/plugin/customParseFormat.js";

dayjs.extend(utc);
dayjs.extend(customParseFormat);

let defaultPdfRole = {
  "Site User-Blinded": 3968,
  "Site unblinded pharmacist": 3970,
  "Investigator-Blinded": 4521,
};

export async function calculateIrtCounts(createdBy, includeUserType = true) {
  const pdfData = await fetchPdfData(createdBy);
  const users = await fetchUsers(createdBy);

  const userIds = {};
  users.forEach((u) => (userIds[u.user_id] = u.user_type));

  const userPdfData = await fetchUserPdfData(userIds, pdfData.pdfIds);
  const userCounts = await countUserIdsInTrackEmailTemplates(
    createdBy,
    userIds,
    pdfData.pdfIds
  );
  const userTracksMapping = await fetchUserVideoTracks(pdfData.pdfIds, userIds);

  const statusArray = {
    all: 0,
    completed: 0,
    notCompleted: 0,
    ignored: 0,
    started: 0,
    invited: 0,
    new: 0,
    Blocked: 0,
  };

  const categoryCounts = includeUserType
    ? {
        "Site User-Blinded": {
          ...statusArray,
          pdf_id: pdfData.pdfMapping["Site User-Blinded"] ?? 0,
        },
        "Investigator-Blinded": {
          ...statusArray,
          pdf_id: pdfData.pdfMapping["Investigator-Blinded"] ?? 0,
        },
        "Site unblinded pharmacist": {
          ...statusArray,
          pdf_id: pdfData.pdfMapping["Site unblinded pharmacist"] ?? 0,
        },
        "All IRTs": { ...statusArray, pdf_id: 0 },
      }
    : { ...statusArray };

  const currentDate = dayjs().subtract(7, "day");

  for (const user of users) {
    const userId = user.user_id;
    const userType = user.user_type;
    const pdfIds = userPdfData[userId] || [];
    const pdfId = pdfData.pdfMapping[userType] ?? null;
    const tracks = userTracksMapping[userId] || [];

    let category = "new";
    let isWatchedAll = 0;

    const pdfMailCount =
      userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_count ?? 0;
    const trainingIncompleteCount =
      userCounts?.[pdfId]?.[userId]?.training_incomplete_count ?? 0;
    const trainingIncompleteCreated =
      userCounts?.[pdfId]?.[userId]?.training_incomplete_created;
    const mailOpenedCreated =
      userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_created;

    if (pdfIds.length > 0) {
      isWatchedAll = await theIsTrainingCompleted(pdfIds, tracks);
      if (isWatchedAll === 2) category = "completed";
      else if (isBlocked(user.block_reminder)) {
        category = "Blocked";
        isWatchedAll = 7;
      } else {
        const created = trainingIncompleteCreated
          ? dayjs(trainingIncompleteCreated).isBefore(currentDate)
          : false;
        category =
          trainingIncompleteCount >= 5 && created ? "notCompleted" : "started";
        isWatchedAll = trainingIncompleteCount >= 5 ? 6 : 5;
      }
    } else if (pdfMailCount != 0) {
      if (isBlocked(user.block_reminder)) {
        category = "Blocked";
        isWatchedAll = 7;
      } else {
        const created = mailOpenedCreated
          ? dayjs(mailOpenedCreated).isBefore(currentDate)
          : false;
        category = pdfMailCount >= 5 && created ? "ignored" : "invited";
        isWatchedAll = category === "ignored" ? 4 : 3;
      }
    } else {
      if (isBlocked(user.block_reminder)) {
        category = "Blocked";
        isWatchedAll = 7;
      } else {
        category = "new";
        isWatchedAll = 0;
      }
    }

    if (includeUserType) {
      if (!categoryCounts[userType])
        categoryCounts[userType] = {
          ...statusArray,
          pdf_id: pdfData.pdfMapping[userType] ?? 0,
        };

      categoryCounts[userType][category]++;
      categoryCounts[userType].all++; // increment all for every user

      categoryCounts["All IRTs"][category]++;
      categoryCounts["All IRTs"].all++;
    } else {
      categoryCounts[category]++;
      categoryCounts.all++;
    }

    user.status = isWatchedAll;
    user.mailCount = pdfMailCount;
    user.pdfIds = pdfIds;
  }

  return categoryCounts;
}

// export async function trainingCompletionCron(createdBy) {
//   const pdfData = await fetchPdfData(createdBy);
//   const users = await fetchUsersDetails(createdBy);
//   const trialSites = await fetchTrialSites(createdBy);

//   const userIds = {};
//   users.forEach((u) => (userIds[u.user_id] = u.user_type));

//   const userPdfData = await fetchUserPdfData(userIds, pdfData.pdfIds);
//   const userCounts = await countUserIdsInTrackEmailTemplates(
//     createdBy,
//     userIds,
//     pdfData.pdfIds
//   );
//   const userTracksMapping = await fetchUserVideoTracks(pdfData.pdfIds, userIds);
//   const certificateMappings = await fetchCertificates(pdfData.pdfIds, userIds);
//   const emailTrackingData = await fetchEmailTrackingData(
//     pdfData.pdfIds,
//     userIds
//   );

//   const currentDate = dayjs().subtract(7, "day");

//   for (const user of users) {
//     const userId = user.user_id;
//     const pdfIds = userPdfData[userId] || [];
//     const pdfId = pdfData.pdfMapping[user.user_type] || null;
//     let userCount =
//       userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_count ?? null;
//     const tracks = userTracksMapping[userId] || [];
//     const certificateLink =
//       certificateMappings?.[pdfId]?.[userId]?.pdf_link || "";
//     const certificateIssuedDate =
//       certificateMappings?.[pdfId]?.[userId]?.date || "";

//     const emailData = emailTrackingData[userId] || {};
//     const dateFirstEmailSent = emailData.first_email_sent || "NA";
//     const dateLastEmailSent = emailData.latest_date || "NA";
//     const bounced = emailData.bounced || null;

//     let category = "new";
//     let isWatchedAll = 1;

//     if (userCount !== null) {
//       if (pdfIds.length > 0) {
//         userCount =
//           userCounts?.[pdfId]?.[userId]?.training_incomplete_count ?? 0;
//         isWatchedAll = await theIsTrainingCompleted(pdfIds, tracks);

//         if (isWatchedAll === 2) {
//           category = "Completed";
//           isWatchedAll = 2;
//         } else if (isBlocked(user.block_reminder)) {
//           category = "Blocked";
//           isWatchedAll = 7;
//         } else {
//           const created =
//             userCounts?.[pdfId]?.[userId]?.training_incomplete_created &&
//             userCounts[pdfId][userId].training_incomplete_created <=
//               currentDate;

//           category = userCount >= 5 && created ? "notCompleted" : "started";
//           isWatchedAll = userCount >= 5 ? 6 : 5;
//         }
//       } else {
//         if (isBlocked(user.block_reminder)) {
//           category = "Blocked";
//           isWatchedAll = 7;
//         } else {
//           const created =
//             userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_created &&
//             userCounts[pdfId][userId].pdf_mail_opened_created <= currentDate;

//           category = userCount >= 5 && created ? "ignored" : "invited";
//           isWatchedAll = userCount >= 5 && created ? 4 : 3;
//         }
//       }
//     } else {
//       if (isBlocked(user.block_reminder)) {
//         category = "Blocked";
//         isWatchedAll = 7;
//       }
//     }

//     // Attach more details to user
//     user.training_status_code = isWatchedAll;
//     user.training_status = category;
//     user.certificate_link = certificateLink;
//     user.certificateIssuedDate = certificateIssuedDate;
//     user.date_first_email_sent = dateFirstEmailSent;
//     user.date_last_email_sent = dateLastEmailSent;
//     user.bounced = bounced;
//     user.reminders_sent = userCount;
//   }

//   // Save / update graph data (Prisma equivalent of updateOrCreate)

//   const existing = await prisma.cis_graph_data.findFirst({
//     where: {
//       send_by: 18207,
//       graph_name: "training_completion_v2",
//     },
//   });

//   if (existing) {
//     // Update if record already exists
//     await prisma.cis_graph_data.update({
//       where: { id: existing.id }, // use primary key
//       data: {
//         graph_data: JSON.stringify(users),
//         updated: new Date(),
//       },
//     });
//   } else {
//     // Create if no record found
//     await prisma.cis_graph_data.create({
//       data: {
//         graph_name: "training_completion_v2",
//         send_by: 18207,
//         distribute_id: 0,
//         graph_data: JSON.stringify(users),
//         updated: new Date(),
//       },
//     });
//   }

//   return users;
// }

// export async function trainingCompletionCron(createdBy) {
//   const pdfData = await fetchPdfData(createdBy);
//   const users = await fetchUsersDetails(createdBy);
//   const trialSites = await fetchTrialSites(createdBy);

//   const userIds = {};
//   users.forEach((u) => (userIds[u.user_id] = u.user_type));

//   const userPdfData = await fetchUserPdfData(userIds, pdfData.pdfIds);
//   const userCounts = await countUserIdsInTrackEmailTemplates(
//     createdBy,
//     userIds,
//     pdfData.pdfIds
//   );
//   const userTracksMapping = await fetchUserVideoTracks(pdfData.pdfIds, userIds);
//   const certificateMappings = await fetchCertificates(pdfData.pdfIds, userIds);
//   const emailTrackingData = await fetchEmailTrackingData(
//     pdfData.pdfIds,
//     userIds
//   );

//   const currentDate = dayjs().subtract(7, "day");

//   for (const user of users) {
//     const userId = user.user_id;
//     const pdfIds = userPdfData[userId] || [];
//     const pdfId = pdfData.pdfMapping[user.user_type] || null;
//     let userCount =
//       userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_count ?? null;
//     const tracks = userTracksMapping[userId] || [];
//     const certificateLink =
//       certificateMappings?.[pdfId]?.[userId]?.pdf_link || "";
//     const certificateIssuedDate =
//       certificateMappings?.[pdfId]?.[userId]?.date || "";

//     const emailData = emailTrackingData[userId] || {};
//     const dateFirstEmailSent = emailData.first_email_sent || null;
//     const dateLastEmailSent = emailData.latest_date || null;
//     const bounced = emailData.bounced || null;

//     let category = "new";
//     let isWatchedAll = 1;

//     if (userCount !== null) {
//       if (pdfIds.length > 0) {
//         userCount =
//           userCounts?.[pdfId]?.[userId]?.training_incomplete_count ?? 0;
//         isWatchedAll = await theIsTrainingCompleted(pdfIds, tracks);

//         if (isWatchedAll === 2) {
//           category = "Completed";
//           isWatchedAll = 2;
//         } else if (isBlocked(user.block_reminder)) {
//           category = "Blocked";
//           isWatchedAll = 7;
//         } else {
//           const created =
//             userCounts?.[pdfId]?.[userId]?.training_incomplete_created &&
//             dayjs(userCounts[pdfId][userId].training_incomplete_created).isBefore(
//               currentDate
//             );

//           category = userCount >= 5 && created ? "notCompleted" : "started";
//           isWatchedAll = userCount >= 5 ? 6 : 5;
//         }
//       } else {
//         if (isBlocked(user.block_reminder)) {
//           category = "Blocked";
//           isWatchedAll = 7;
//         } else {
//           const created =
//             userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_created &&
//             dayjs(userCounts[pdfId][userId].pdf_mail_opened_created).isBefore(
//               currentDate
//             );

//           category = userCount >= 5 && created ? "ignored" : "invited";
//           isWatchedAll = userCount >= 5 && created ? 4 : 3;
//         }
//       }
//     } else {
//       if (isBlocked(user.block_reminder)) {
//         category = "Blocked";
//         isWatchedAll = 7;
//       }
//     }

//     // ✅ Add missing enrichments like in Laravel
//     const siteName = user.site_name;
//     const site = trialSites[user.site_number] || null;
//     let siteNameWithNumber = "NA";
//     let siteNumber = "";

//     if (site) {
//       siteNumber = site.site_number || "";
//       const siteCountry = site.site_country || "NA";
//       siteNameWithNumber = `${siteName} (${siteNumber},${siteCountry})`;
//       if (!user.country) {
//         user.country = siteCountry;
//       }
//     }

//     user.training_status_code = isWatchedAll;
//     user.training_status = category;
//     user.username = `${user.first_name} ${user.last_name}`;
//     user.blind_type = user.blind_type ? "yes" : "no";
//     user.site_name = siteNameWithNumber;
//     user.certificate_link = certificateLink;
//     user.certificateIssuedDate = certificateIssuedDate
//       ? dayjs(certificateIssuedDate).format("DD-MMM-YYYY | hh:mm A")
//       : "";
//     user.originalDate = tracks.length > 0 ? tracks[0].created_at : "";
//     user.last_activity =
//       tracks.length > 0
//         ? dayjs(tracks[0].created).format("DD-MMM-YYYY | hh:mm A")
//         : "NA";
//     user.date_first_email_sent = dateFirstEmailSent
//       ? dayjs(dateFirstEmailSent).format("DD-MMM-YYYY | hh:mm A")
//       : "NA";
//     user.date_last_email_sent = dateLastEmailSent
//       ? dayjs(dateLastEmailSent).format("DD-MMM-YYYY | hh:mm A")
//       : "NA";
//     user.bounced = bounced || "No";
//     user.reminders_sent = userCount;
//   }

//   // Save / update graph data
//   const existing = await prisma.cis_graph_data.findFirst({
//     where: {
//       send_by: 18207,
//       graph_name: "training_completion_v2",
//     },
//   });

//   if (existing) {
//     await prisma.cis_graph_data.update({
//       where: { id: existing.id },
//       data: {
//         graph_data: JSON.stringify(users),
//         updated: new Date(),
//       },
//     });
//   } else {
//     await prisma.cis_graph_data.create({
//       data: {
//         graph_name: "training_completion_v2",
//         send_by: 18207,
//         distribute_id: 0,
//         graph_data: JSON.stringify(users),
//         updated: new Date(),
//       },
//     });
//   }

//   return users;
// }

function formatDate(value, keepRaw = false) {
  if (!value) return keepRaw ? "" : "NA";

  // Parse against known formats
  const parsed = dayjs(value, [
    "YYYY-MM-DD HH:mm:ss", // MySQL DATETIME
    "YYYY-MM-DDTHH:mm:ssZ", // ISO
    "YYYY-MM-DDTHH:mm:ss", // ISO without TZ
  ]);

  if (!parsed.isValid()) {
    return keepRaw ? value : "NA"; // fallback to raw or NA
  }

  return parsed.format("DD-MMM-YYYY | hh:mm A");
}

export async function trainingCompletionCron(createdBy) {
  const pdfData = await fetchPdfData(createdBy);
  const users = await fetchUsersDetails(createdBy);
  const trialSites = await fetchTrialSites(createdBy);

  const userIds = {};
  users.forEach((u) => (userIds[u.user_id] = u.user_type));

  const userPdfData = await fetchUserPdfData(userIds, pdfData.pdfIds);
  const userCounts = await countUserIdsInTrackEmailTemplates(
    createdBy,
    userIds,
    pdfData.pdfIds
  );
  const userTracksMapping = await fetchUserVideoTracks(pdfData.pdfIds, userIds);
  const certificateMappings = await fetchCertificates(pdfData.pdfIds, userIds);
  const emailTrackingData = await fetchEmailTrackingData(
    pdfData.pdfIds,
    userIds
  );

  const currentDate = dayjs().subtract(7, "day");

  for (const user of users) {
    const userId = user.user_id;
    const pdfIds = userPdfData[userId] || [];
    const pdfId = pdfData.pdfMapping[user.user_type] || null;
    let userCount =
      userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_count ?? null;
    const tracks = userTracksMapping[userId] || [];
    const certificateLink =
      certificateMappings?.[pdfId]?.[userId]?.pdf_link || "";
    const certificateIssuedDate =
      certificateMappings?.[pdfId]?.[userId]?.date || "";

    const emailData = emailTrackingData[userId] || {};
    const dateFirstEmailSent = emailData.first_email_sent || null;
    const dateLastEmailSent = emailData.latest_date || null;
    const bounced = emailData.bounced || "No";

    let category = "new";
    let isWatchedAll = 1;

    if (userCount !== null) {
      if (pdfIds.length > 0) {
        userCount =
          userCounts?.[pdfId]?.[userId]?.training_incomplete_count ?? 0;
        isWatchedAll = await theIsTrainingCompleted(pdfIds, tracks);

        if (isWatchedAll === 2) {
          category = "Completed";
          isWatchedAll = 2;
        } else if (isBlocked(user.block_reminder)) {
          category = "Blocked";
          isWatchedAll = 7;
        } else {
          const created =
            userCounts?.[pdfId]?.[userId]?.training_incomplete_created &&
            userCounts[pdfId][userId].training_incomplete_created <=
              currentDate;

          category = userCount >= 5 && created ? "notCompleted" : "started";
          isWatchedAll = userCount >= 5 ? 6 : 5;
        }
      } else {
        if (isBlocked(user.block_reminder)) {
          category = "Blocked";
          isWatchedAll = 7;
        } else {
          const created =
            userCounts?.[pdfId]?.[userId]?.pdf_mail_opened_created &&
            userCounts[pdfId][userId].pdf_mail_opened_created <= currentDate;

          category = userCount >= 5 && created ? "ignored" : "invited";
          isWatchedAll = userCount >= 5 && created ? 4 : 3;
        }
      }
    } else {
      if (isBlocked(user.block_reminder)) {
        category = "Blocked";
        isWatchedAll = 7;
      }
    }

    // ✅ Fix formatting + missing fields
    const site = trialSites[user.site_number] || null;
    let siteNameWithNumber = "NA";
    if (site) {
      const siteNumber = site.site_number || "";
      const siteCountry = site.site_country || "NA";
      siteNameWithNumber = `${user.site_name} (${siteNumber},${siteCountry})`;
      if (!user.country) {
        user.country = siteCountry;
      }
    }

    user.training_status_code = isWatchedAll;
    user.training_status = category;
    user.username = `${user.first_name} ${user.last_name}`;
    user.blind_type = user.blind_type ? "yes" : "no";
    user.site_name = siteNameWithNumber;
    user.certificate_link = certificateLink;
    // user.certificateIssuedDate = certificateIssuedDate
    //   ? dayjs(certificateIssuedDate).format("DD-MMM-YYYY | hh:mm A")
    //   : "";
    // user.originalDate = tracks[0]?.created_at || "";
    // user.last_activity = tracks[0]?.created
    //   ? dayjs(tracks[0].created).format("DD-MMM-YYYY | hh:mm A")
    //   : "NA";
    // user.date_first_email_sent = dateFirstEmailSent
    //   ? dayjs(dateFirstEmailSent).format("DD-MMM-YYYY | hh:mm A")
    //   : "NA";
    // user.date_last_email_sent = dateLastEmailSent
    //   ? dayjs(dateLastEmailSent).format("DD-MMM-YYYY | hh:mm A")
    //   : "NA";

    user.certificateIssuedDate = formatDate(certificateIssuedDate);
    user.originalDate = certificateIssuedDate || ""; // keep raw if you want
    user.last_activity = formatDate(tracks[0]?.created);
    user.date_first_email_sent = formatDate(dateFirstEmailSent);
    user.date_last_email_sent = formatDate(dateLastEmailSent);

    console.log("User:", userId, {
      certificateIssuedDate,
      tracksFirstCreatedAt: tracks[0]?.created_at,
      tracksFirstCreated: tracks[0]?.created,
      dateFirstEmailSent,
      dateLastEmailSent,
    });

    user.bounced = bounced;
    user.reminders_sent = userCount;
    delete user.binded;
  }

  // ✅ Save / update graph data
  const existing = await prisma.cis_graph_data.findFirst({
    where: { send_by: 18207, graph_name: "training_completion_v2" },
  });

  if (existing) {
    await prisma.cis_graph_data.update({
      where: { id: existing.id },
      data: {
        graph_data: JSON.stringify(users),
        updated: new Date(),
      },
    });
  } else {
    await prisma.cis_graph_data.create({
      data: {
        graph_name: "training_completion_v2",
        send_by: 18207,
        distribute_id: 0,
        graph_data: JSON.stringify(users),
        updated: new Date(),
      },
    });
  }

  return users;
}

export const getSiteRegistrationData = async (createdBy, sort) => {
  const pdfData = await fetchPdfData(createdBy);
  const users = await fetchUsersDetails(createdBy);
  const trialSites = await fetchTrialSites(createdBy);

  const userIds = users.reduce((acc, u) => {
    acc[u.user_id] = u.user_type;
    return acc;
  }, {});

  const userPdfData = await fetchUserPdfData(userIds, pdfData.pdfIds);
  const userCounts = await countUserIdsInTrackEmailTemplates(
    createdBy,
    userIds,
    pdfData.pdfIds
  );
  const userTracksMapping = await fetchUserVideoTracks(pdfData.pdfIds, userIds);

  let siteWiseUsersData = {};
  for (const siteNumber in trialSites) {
    siteWiseUsersData[siteNumber] = {};
  }

  const currentDate = dayjs().subtract(7, "day");

  for (const user of users) {
    const userId = user.user_id;
    const pdfIds = userPdfData[userId] || [];
    const pdfId = pdfData.pdfMapping[user.user_type] || null;
    const tracks = userTracksMapping[userId] || [];

    let userCount = userCounts[pdfId]?.[userId]?.pdf_mail_opened_count ?? null;
    let category = "new";
    let trainingStatus = 1;

    if (userCount !== null) {
      if (pdfIds.length > 0) {
        userCount = userCounts[pdfId]?.[userId]?.training_incomplete_count ?? 0;

        const isWatchedAll = await theIsTrainingCompleted(pdfIds, tracks);

        if (isWatchedAll === 2) {
          category = "Completed";
          trainingStatus = 2;
        } else if (isBlocked(user.block_reminder)) {
          category = "Blocked";
          trainingStatus = 7;
        } else {
          const created = userCounts[pdfId]?.[userId]
            ?.training_incomplete_created
            ? dayjs(
                userCounts[pdfId][userId].training_incomplete_created
              ).isBefore(currentDate)
            : false;

          category = userCount >= 5 && created ? "notCompleted" : "started";
          trainingStatus = userCount >= 5 ? 6 : 5;
        }
      } else {
        if (isBlocked(user.block_reminder)) {
          category = "Blocked";
          trainingStatus = 7;
        } else {
          const created = userCounts[pdfId]?.[userId]?.pdf_mail_opened_created
            ? dayjs(userCounts[pdfId][userId].pdf_mail_opened_created).isBefore(
                currentDate
              )
            : false;

          category = userCount >= 5 && created ? "ignored" : "invited";
          trainingStatus = userCount >= 5 && created ? 4 : 3;
        }
      }
    } else {
      if (isBlocked(user.block_reminder)) {
        category = "Blocked";
        trainingStatus = 7;
      } else {
        category = "new";
        trainingStatus = 1;
      }
    }

    const site = trialSites[user.site_number] ?? null;
    let siteNumber = "";
    let siteNameWithNumber = "NA";

    if (site) {
      siteNumber = site.site_number ?? "";
      const siteCountry = site.site_country ?? "NA";
      siteNameWithNumber = `${user.site_name} (${siteNumber},${siteCountry})`;
      if (!user.country) {
        user.country = siteCountry;
      }
    }

    user.training_status_code = trainingStatus;
    user.site_name = siteNameWithNumber;
    user.training_status = category;

    if (!siteWiseUsersData[siteNumber]) siteWiseUsersData[siteNumber] = {};
    if (!siteWiseUsersData[siteNumber][category])
      siteWiseUsersData[siteNumber][category] = [];

    siteWiseUsersData[siteNumber][category].push(userId);
  }

  siteWiseUsersData = Object.fromEntries(
    Object.entries(siteWiseUsersData).filter(
      ([, categories]) => Object.keys(categories).length > 0
    )
  );

  const siteNumbers = Object.keys(siteWiseUsersData);
  let completedData = [];
  let notCompletedData = [];

  for (const site of siteNumbers) {
    const categories = siteWiseUsersData[site];
    const completedCount = categories["Completed"]
      ? categories["Completed"].length
      : 0;
    let notCompletedCount = 0;
    for (const status in categories) {
      if (status !== "Completed") {
        notCompletedCount += categories[status].length;
      }
    }
    completedData.push(completedCount);
    notCompletedData.push(notCompletedCount);
  }

  if (sort) {
    const combinedCounts = siteNumbers.map(
      (_, i) => notCompletedData[i] + completedData[i]
    );
    const sortedIndexes = combinedCounts
      .map((v, i) => i)
      .sort((a, b) => combinedCounts[b] - combinedCounts[a]);

    return {
      formattedData: {
        site_numbers: sortedIndexes.map((i) => siteNumbers[i]),
        registered_irt: [
          {
            name: "IRTs not completed training",
            data: sortedIndexes.map((i) => notCompletedData[i]),
          },
          {
            name: "IRTs completed training",
            data: sortedIndexes.map((i) => completedData[i]),
          },
        ],
      },
      totalSites: completedData.filter((v) => v !== 0).length,
    };
  } else {
    const sortedIndexes = siteNumbers
      .map((v, i) => i)
      .sort((a, b) => (siteNumbers[a] > siteNumbers[b] ? 1 : -1));

    return {
      formattedData: {
        site_numbers: sortedIndexes.map((i) => siteNumbers[i]),
        registered_irt: [
          {
            name: "IRTs not completed training",
            data: sortedIndexes.map((i) => notCompletedData[i]),
          },
          {
            name: "IRTs completed training",
            data: sortedIndexes.map((i) => completedData[i]),
          },
        ],
      },
      totalSites: completedData.filter((v) => v !== 0).length,
    };
  }
};

export const getSiteRegistrationList = async (createdBy) => {
  const pdfData = await fetchPdfData(createdBy);
  const users = await fetchUsersDetails(createdBy);
  const trialSites = await fetchTrialSites(createdBy);

  const userIds = users.reduce((acc, u) => {
    acc[u.user_id] = u.user_type;
    return acc;
  }, {});

  const userPdfData = await fetchUserPdfData(userIds, pdfData.pdfIds);
  const userCounts = await countUserIdsInTrackEmailTemplates(
    createdBy,
    userIds,
    pdfData.pdfIds
  );
  const userTracksMapping = await fetchUserVideoTracks(pdfData.pdfIds, userIds);

  // Prepare site-wise structure
  const siteWiseUsersData = {};
  for (const siteNumber in trialSites) {
    siteWiseUsersData[siteNumber] = {
      id: trialSites[siteNumber].id,
      site_name: trialSites[siteNumber].site_name,
      site_country: trialSites[siteNumber].site_country,
      site_number: trialSites[siteNumber].site_number,
      Users: [],
      total_user: 0,
      completed_training: 0,
    };
  }

  const currentDate = dayjs().subtract(7, "day");

  for (const user of users) {
    const userId = user.user_id;
    const pdfIds = userPdfData[userId] || [];
    const pdfId = pdfData.pdfMapping[user.user_type] || null;
    const userCount =
      userCounts[pdfId]?.[userId]?.pdf_mail_opened_count ?? null;
    const tracks = userTracksMapping[userId] || [];

    let category = "new";
    let trainingStatus = 1;
    let isWatchedAll = 1;

    if (userCount !== null) {
      if (pdfIds.length > 0) {
        const incompleteCount =
          userCounts[pdfId]?.[userId]?.training_incomplete_count ?? 0;

        isWatchedAll = await theIsTrainingCompleted(pdfIds, tracks);

        if (isWatchedAll === 2) {
          category = "Completed";
          trainingStatus = 2;
        } else if (isBlocked(user.block_reminder)) {
          category = "Blocked";
          isWatchedAll = 7;
          trainingStatus = 7;
        } else {
          const created =
            userCounts[pdfId]?.[userId]?.training_incomplete_created <=
            currentDate;
          category =
            incompleteCount >= 5 && created ? "notCompleted" : "started";
          isWatchedAll = incompleteCount >= 5 ? 6 : 5;
          trainingStatus = isWatchedAll;
        }
      } else {
        if (isBlocked(user.block_reminder)) {
          category = "Blocked";
          isWatchedAll = 7;
          trainingStatus = 7;
        } else {
          const created =
            userCounts[pdfId]?.[userId]?.pdf_mail_opened_created <= currentDate;
          category = userCount >= 5 && created ? "ignored" : "invited";
          isWatchedAll = userCount >= 5 ? 4 : 3;
          trainingStatus = isWatchedAll;
        }
      }
    } else {
      if (isBlocked(user.block_reminder)) {
        category = "Blocked";
        isWatchedAll = 7;
        trainingStatus = 7;
      } else {
        category = "new";
        isWatchedAll = 1;
        trainingStatus = 1;
      }
    }

    // --- Site info ---
    const site = trialSites[user.site_number] || null;
    let siteNumber = "";
    let siteCountry = "NA";
    let siteNameWithNumber = "NA";

    if (site) {
      siteNumber = site.site_number || "";
      siteCountry = site.site_country || "NA";
      siteNameWithNumber = `${user.site_name} (${siteNumber},${siteCountry})`;

      if (!user.country) {
        user.country = siteCountry;
      }
    }

    if (!siteWiseUsersData[siteNumber]) {
      siteWiseUsersData[siteNumber] = {
        id: site?.id || null,
        site_name: site?.site_name || "NA",
        site_country: siteCountry,
        site_number: siteNumber,
        Users: [],
        total_user: 0,
        completed_training: 0,
      };
    }

    siteWiseUsersData[siteNumber].total_user++;

    if (isWatchedAll === 2) {
      siteWiseUsersData[siteNumber].completed_training++;

      if (!user.first_name || user.first_name.trim() === "") {
        user.first_name = "NA";
      } else {
        user.first_name = `${user.first_name} ${user.last_name || ""}`.trim();
      }

      user.binded = user.blind_type ? "Yes" : "No";
      user.blind_type = user.blind_type ? "yes" : "no";
      user.site_name = siteNameWithNumber;
      user.training = category;

      siteWiseUsersData[siteNumber].Users.push(user);
    }

    user.training_status = category;
    user.training_status_code = isWatchedAll;
  }

  const filteredSiteData = Object.values(siteWiseUsersData).filter(
    (data) =>
      data.completed_training > 0 &&
      data.total_user > 0 &&
      typeof data.completed_training !== "undefined" &&
      typeof data.total_user !== "undefined"
  );

  return {
    formattedData: filteredSiteData,
    totalSites: filteredSiteData.length,
  };
};

// ========== HELPER FUNCTIONS ==========

async function theIsTrainingCompleted(pdfList, tracks) {
  let countC = 0;
  let countI = 0;

  const track = videoTracking(tracks);
  if (track === 2) countC++;
  else if (track === 1) countI++;

  if (countC > 0 || countI > 0) {
    return countC === pdfList.length ? 2 : 1;
  }
  return 0;
}

function videoTracking(video) {
  let watchedParts = {};
  video.forEach((track) => {
    const start = convertTimeToSeconds(track.start_time);
    const end = convertTimeToSeconds(track.end_time);
    for (let k = start; k <= end; k++) {
      watchedParts[k] = true;
    }
  });

  let status = 0;
  if (video.length > 0) {
    const maxTime = video[0].max_time;
    status = Object.keys(watchedParts).length + 10 >= maxTime ? 2 : 1;
  }
  return status;
}

function convertTimeToSeconds(time) {
  if (!time) return 0;

  // if already a number (seconds)
  if (typeof time === "number") return time;

  // if it's a Date object
  if (time instanceof Date) {
    return time.getHours() * 3600 + time.getMinutes() * 60 + time.getSeconds();
  }

  // fallback: assume string "HH:MM:SS" or "MM:SS"
  if (typeof time === "string") {
    return time
      .split(":")
      .reduce((acc, val) => acc * 60 + parseInt(val, 10), 0);
  }

  return 0; // default if unexpected type
}

function isBlocked(blockReminder) {
  return blockReminder === 1;
}

async function fetchPdfData(createdBy) {
  const pdfData = await prisma.pdfs.findMany({
    where: {
      reader_mandatory: 1,
      delete_status: 0,
      draft: false,
      OR: [
        { uploaded_by: createdBy },
        { pharma_id: { contains: createdBy.toString() } },
        { publisher_id: createdBy },
      ],
    },
    select: { id: true, trail_user_type: true },
  });

  let pdfMapping = {};
  let pdfIds = [];

  pdfData.forEach((pdf) => {
    let userTypes = [];
    try {
      userTypes = JSON.parse(pdf.trail_user_type);
    } catch (e) {}
    if (Array.isArray(userTypes) && userTypes.length > 0) {
      pdfMapping[userTypes[0]] = pdf.id;
      pdfIds.push(pdf.id);
    }
  });

  if (Object.keys(pdfMapping).length > 0) {
    defaultPdfRole = pdfMapping;
  }

  return { pdfMapping, pdfIds };
}

async function fetchUsers(createdBy) {
  const profiles = await prisma.profiles.findMany({
    where: {
      created_by: createdBy,
      IRT: true,
      user_id: { not: 0 },
      user_status: 0,
    },
    select: {
      id: true,
      user_id: true,
      created_by: true,
      IRT: true,
      user_status: true,
      user_type: true, // ✅ add this
      block_reminder: true, // also used later in isBlocked()
    },
  });

  const profilesIds = profiles.map((p) => p.user_id);
  const users = await prisma.users.findMany({
    where: { id: { in: profilesIds } },
    select: { id: true, email: true, country: true },
  });
  const usersIds = users.map((u) => u.id);
  // console.log(profiles.filter((p) => !usersIds.includes(p.user_id)))

  return profiles.filter((p) => usersIds.includes(p.user_id));
}

async function fetchUserPdfData(userIds, pdfIds) {
  const ids = Object.keys(userIds).map((id) => Number(id));
  const userPdfData = await prisma.user_pdfs.findMany({
    where: { user_id: { in: ids }, pdf_id: { in: pdfIds } },
    select: { user_id: true, pdf_id: true },
  });

  let userPdfMap = {};
  userPdfData.forEach((data) => {
    if (defaultPdfRole[userIds[data.user_id]] && !userPdfMap[data.user_id]) {
      userPdfMap[data.user_id] = [defaultPdfRole[userIds[data.user_id]]];
    }
  });

  return userPdfMap;
}

async function countUserIdsInTrackEmailTemplates(createdBy, userIds, pdfIds) {
  const ids = Object.keys(userIds).map((id) => Number(id));

  const emailData = await prisma.track_emails.findMany({
    where: { send_by: createdBy, pdf_id: { in: pdfIds }, user_id: { in: ids } },
    orderBy: { created: "asc" },
    select: {
      user_id: true,
      status: true,
      pdf_id: true,
      created: true,
      reminder: true,
    },
  });

  const reminderLogData = await prisma.reminder_log.findMany({
    where: {
      send_by: createdBy,
      pdf_id: { in: pdfIds },
      user_id: { in: ids },
      status: 2,
    },
    orderBy: { created_at: "asc" },
    select: { user_id: true, status: true, pdf_id: true, created_at: true },
  });

  let userCountsByPdfId = {};

  emailData.forEach((record) => {
    const userId = record.user_id;
    const pdfId = defaultPdfRole[userIds[userId]];
    if (pdfId === record.pdf_id) {
      if (!userCountsByPdfId[pdfId]) userCountsByPdfId[pdfId] = {};
      if (!userCountsByPdfId[pdfId][userId])
        userCountsByPdfId[pdfId][userId] = {
          training_incomplete_count: 0,
          pdf_mail_opened_count: 0,
        };

      userCountsByPdfId[pdfId][userId].pdf_mail_opened_created = record.created;
      if (record.reminder === 0) {
        userCountsByPdfId[pdfId][userId].pdf_mail_opened_count++;
      }
    }
  });

  reminderLogData.forEach((record) => {
    const userId = record.user_id;
    const pdfId = defaultPdfRole[userIds[userId]];
    if (pdfId === record.pdf_id) {
      if (userCountsByPdfId[pdfId][userId]) {
        userCountsByPdfId[pdfId][userId].training_incomplete_count++;
        userCountsByPdfId[pdfId][userId].training_incomplete_created =
          record.created_at;
      }
    }
  });

  return userCountsByPdfId;
}

async function fetchUserVideoTracks(pdfIds, userIds) {
  const ids = Object.keys(userIds).map((id) => Number(id));
  const videoTracks = await prisma.video_track.findMany({
    where: { pdf_id: { in: pdfIds }, user_id: { in: ids } },
    orderBy: { created: "desc" },
    select: {
      user_id: true,
      start_time: true,
      end_time: true,
      max_time: true,
      pdf_id: true,
      created: true,
    },
  });

  let userTracksMapping = {};
  videoTracks.forEach((track) => {
    const userId = track.user_id;
    if (
      defaultPdfRole[userIds[userId]] &&
      track.pdf_id === defaultPdfRole[userIds[userId]]
    ) {
      if (!userTracksMapping[userId]) userTracksMapping[userId] = [];
      userTracksMapping[userId].push(track);
    }
  });

  return userTracksMapping;
}

//  Fetch Trial Sites
export async function fetchTrialSites(createdBy) {
  const allSites = await prisma.trial_site.findMany({
    select: {
      id: true,
      site_name: true,
      site_number: true,
      site_country: true,
    },
    where: {
      is_deleted: 0,
      user_id: createdBy,
    },
  });

  const TrackingMapping = {};
  allSites.forEach((site) => {
    const siteNumber = site.site_number;
    TrackingMapping[siteNumber] = site;
  });

  return TrackingMapping;
}

//  Fetch Certificates

async function fetchCertificates(pdfIds, userIds) {
  const rows = await prisma.certificate.findMany({
    where: { pdfId: { in: pdfIds } },
  });

  const certificates = {};

  rows.forEach((row) => {
    const { pdfId, user_id, user_type, pdf_link, date } = row;

    // ✅ Initialize objects safely
    if (!certificates[pdfId]) {
      certificates[pdfId] = {};
    }
    if (!certificates[pdfId][user_id]) {
      certificates[pdfId][user_id] = {};
    }

    certificates[pdfId][user_id] = {
      pdf_link,
      date,
    };
  });

  return certificates;
}

//  Fetch Email Tracking Data
export async function fetchEmailTrackingData(pdfList, userIds, defaultPdfRole) {
  const ids = Object.keys(userIds).map((id) => Number(id));

  // 1. Track Email
  const trackEmails = await prisma.track_emails.findMany({
    select: {
      user_id: true,
      status: true,
      pdf_id: true,
      created: true,
    },
    where: {
      pdf_id: { in: pdfList },
      user_id: { in: ids },
    },
  });

  // Organize email data
  const formattedData = {};
  trackEmails.forEach((email) => {
    const { pdf_id, user_id, status, created } = email;

    if (!formattedData[pdf_id]) formattedData[pdf_id] = {};
    if (!formattedData[pdf_id][user_id]) {
      formattedData[pdf_id][user_id] = {
        first_email_sent: created,
        last_email_sent: created,
        status,
      };
    } else {
      if (created < formattedData[pdf_id][user_id].first_email_sent) {
        formattedData[pdf_id][user_id].first_email_sent = created;
        formattedData[pdf_id][user_id].status = status;
      }
      if (created > formattedData[pdf_id][user_id].last_email_sent) {
        formattedData[pdf_id][user_id].last_email_sent = created;
        formattedData[pdf_id][user_id].status = status;
      }
    }
  });

  // Reformat emailData
  const emailData = {};
  Object.entries(formattedData).forEach(([pdfId, users]) => {
    Object.entries(users).forEach(([userId, dates]) => {
      if (!emailData[pdfId]) emailData[pdfId] = {};
      emailData[pdfId][userId] = {
        user_id: Number(userId),
        status: dates.status,
        pdf_id: Number(pdfId),
        first_email_sent: dayjs(dates.first_email_sent).format(
          "DD-MMM-YYYY | hh:mm A"
        ),
        last_track_email: dayjs(dates.last_email_sent).format(
          "YYYY-MM-DD HH:mm:ss"
        ),
      };
    });
  });

  // 2. Training Incompletion
  const trainingData = await prisma.training_incompletion.findMany({
    select: {
      user_id: true,
      created_at: true,
      updated_at: true,
      reminder: true,
      pdf_id: true,
    },
    where: {
      pdf_id: { in: pdfList },
      user_id: { in: ids },
    },
    orderBy: { created_at: "desc" },
  });

  const trainingByUser = {};
  trainingData.forEach((t) => {
    trainingByUser[t.user_id] = t;
  });

  // Final Mapping
  const userTrackingData = {};
  ids.forEach((userId) => {
    const role = userIds[userId]; // e.g. "Investigator-Blinded"
    const rolePdfId = defaultPdfRole?.[role]; // may be undefined

    if (!rolePdfId) {
      // Role not mapped in defaultPdfRole
      userTrackingData[userId] = {
        first_email_sent: null,
        last_track_email: null,
        last_training_incompletion: null,
        latest_date: "NA",
        bounced: "No",
      };
      return; // skip to next user
    }

    const emailInfo = emailData[rolePdfId]?.[userId] || null;

    const dateFirstEmailSent = emailInfo?.first_email_sent || null;
    const dateLastTrackEmail = emailInfo?.last_track_email
      ? dayjs(emailInfo.last_track_email)
      : null;

    const trainingInfo = trainingByUser[userId] || null;
    const dateLastTraining = trainingInfo
      ? dayjs(trainingInfo.updated_at)
      : dayjs("1970-01-01 00:00:00");

    const latestDate = dateLastTraining.isAfter(dateLastTrackEmail)
      ? dateLastTraining.format("DD-MMM-YYYY | hh:mm A")
      : dateLastTrackEmail
      ? dateLastTrackEmail.format("DD-MMM-YYYY | hh:mm A")
      : "NA";

    userTrackingData[userId] = {
      first_email_sent: dateFirstEmailSent,
      last_track_email: dateLastTrackEmail ? dateLastTrackEmail.toDate() : null,
      last_training_incompletion: dateLastTraining.toDate(),
      latest_date: latestDate === "01-Jan-1970 | 00:00 AM" ? "NA" : latestDate,
      bounced: emailInfo ? (emailInfo.status === 2 ? "Yes" : "No") : "No",
    };
  });

  return userTrackingData;
}

export const fetchUsersDetails = async (createdBy) => {
  // Step 1: Fetch profiles
  const profiles = await prisma.profiles.findMany({
    where: {
      created_by: createdBy,
      IRT: true,
      user_id: { not: 0 },
      user_status: 0,
    },
    select: {
      id: true,
      user_id: true,
      first_name: true,
      last_name: true,
      user_type: true,
      binded: true, // blind_type
      site_name: true,
      site_number: true,
      block_reminder: true,
    },
  });

  // Step 2: Fetch user info separately
  const userIds = profiles.map((p) => p.user_id);
  const users = await prisma.users.findMany({
    where: { id: { in: userIds } },
    select: { id: true, email: true, country: true },
  });

  // Step 3: Merge profile + user info
  const userMap = {};
  users.forEach((u) => (userMap[u.id] = u));

  const mergedProfiles = profiles.map((p) => ({
    ...p,
    email: userMap[p.user_id]?.email || null,
    user_country: userMap[p.user_id]?.country || null,
  }));

  return mergedProfiles;
};
