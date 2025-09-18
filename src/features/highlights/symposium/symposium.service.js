import {
  getBaseSearchQuery,
  getImageUrl,
  getPdfIds,
  getTopViewedItem,
} from "../../../core/utils/helper.js";
import prisma from "../../../database/prisma/client.js";
import VideoTracking from "../../../database/models/mongodb/VideoTracking.js";
import SymposiumTracking from "../../../database/models/mongodb/SymposiumTracking.js";
import {
  getFormattedDate,
  getUploadedAt,
} from "../../../core/utils/datetime.js";

export const getAllSymposiumHighlights = async (req, userId) => {
  const body = req.body || {};
  const select = {
    id: true,
    heading: true,
    sub_heading: true,
    show_rating: true,
    image_url: true,
    material_title: true,
    speaker_img_url: true,
    live_status: true,
    created_at: true,
  };

  const { where, pagination, meta } = getBaseSearchQuery(req, ["heading"], {
    created_by: userId,
  });

  const [liveHighlights, nonLiveHighlights, total] = await Promise.all([
    prisma.symposium_highlights.findMany({
      where: { ...where, live_status: 1 },
      select,
      orderBy: { created_at: "desc" },
    }),
    prisma.symposium_highlights.findMany({
      where: { ...where, NOT: { live_status: 1 } },
      select,
      orderBy: { created_at: "desc" },
      ...pagination,
    }),
    prisma.symposium_highlights.count({ where }),
  ]);

  const symposiumHighlights = [...liveHighlights, ...nonLiveHighlights];
  const symposiumIds = symposiumHighlights.map((s) => s.id);

  const trackingData = await getTopViewedItem(
    symposiumHighlights,
    "Symposium",
    body
  );

  const ratings = await prisma.one_source_ratings.findMany({
    where: { video_id: 0, symposium_id: { in: symposiumIds } },
    orderBy: { created_at: "desc" },
  });

  const validUserIds = (
    await prisma.users.findMany({ select: { id: true } })
  ).map((u) => u.id);

  const videosRatingsCount = {};
  ratings.forEach((rating) => {
    const { symposium_id, rating: value, user_id } = rating;
    if (!validUserIds.includes(user_id)) return;
    if (value < 1 || value > 5) return;

    if (!videosRatingsCount[symposium_id]) {
      videosRatingsCount[symposium_id] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    }
    videosRatingsCount[symposium_id][value]++;
  });

  const updatedSymposiumHighlights = symposiumHighlights.map((s) => {
    const ratings = videosRatingsCount[s.id] || {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    const totalUsers = Object.values(ratings).reduce((a, b) => a + b, 0);
    const weightedSum = Object.entries(ratings).reduce(
      (sum, [rate, count]) => sum + Number(rate) * count,
      0
    );

    return {
      ...s,
      totalUniqueViews: trackingData.groupedCounts[s.id] || 0,
      totalViews: trackingData.allCountsData[s.id] || 0,
      totalSharedViews: (trackingData.totalSharedViews[s.id] || []).length,
      uniqueSharedViews: (trackingData.uniqueSharedViews[s.id] || []).length,
      ratings,
      whole_rating:
        totalUsers > 0 ? Number((weightedSum / totalUsers).toFixed(2)) : 0,
      image: getImageUrl(s.image_url, "images"),
      uploaded_at: getUploadedAt(s.created_at),
      formatted_date: getFormattedDate(s.created_at),
      speaker_img_url: getImageUrl(s.speaker_img_url, "images"),
    };
  });

  return {
    symposium_highlights: updatedSymposiumHighlights,
    pagination: {
      current_page: meta.page,
      per_page: meta.perPage,
      total,
      last_page: Math.ceil(total / meta.perPage),
    },
  };
};

export const getLinkedVideosService = async () => {
  return await prisma.pdfs.findMany({
    select: { id: true, title: true },
    where: {
      OR: [{ id: { in: getPdfIds() } }, { uploaded_by: 22899 }],
      delete_status: 0,
      draft: false,
    },
  });
};

export const softDeleteSymposiumHighlight = async (id) => {
  const numericId = Number(id);
  const deletedAt = new Date();
  const symposiumHighlight = await prisma.symposium_highlights.findUnique({
    where: { id: numericId },
  });

  if (!symposiumHighlight) {
    return null;
  }
  await prisma.symposium_materials.updateMany({
    where: { symposium_highlight_id: numericId },
    data: { deleted_at: deletedAt },
  });

  await prisma.symposium_videos.updateMany({
    where: { symposium_id: numericId },
    data: { deleted_at: deletedAt },
  });

  await prisma.symposium_highlights.update({
    where: { id: numericId },
    data: { deleted_at: deletedAt },
  });

  return true;
};

export const createOrUpdateSymposiumHighlight = async (
  id,
  data,
  created_by
) => {
  const tx = await prisma.$transaction(async (tx) => {
    let symposium;

    if (id) {
      symposium = await tx.symposium_highlights.findUnique({
        where: { id: Number(id) },
      });
      if (!symposium) {
        throw { status: 404, message: "Symposium highlight not found." };
      }
    } else {
      symposium = {};
    }

    symposium = await tx.symposium_highlights.upsert({
      where: { id: id ? Number(id) : 0 },
      update: {
        heading: data.heading,
        sub_heading: data.sub_heading,
        content: data.content,
        show_rating: data.show_rating,
        image_url: data.image,
        speaker_img_url: data.speaker_img_url,
        created_by: created_by,
      },
      create: {
        heading: data.heading,
        sub_heading: data.sub_heading,
        content: data.content,
        show_rating: data.show_rating,
        image_url: data.image,
        speaker_img_url: data.speaker_img_url,
        created_by: created_by,
      },
    });

    /** Handle Symposium Videos **/
    const incomingVideoIds = [];
    for (const video of data.symposium_videos ?? []) {
      let sympVideo;
      const duration = data.video_duration
        ? new Date(`1970-01-01T${data.video_duration}Z`)
        : new Date("1970-01-01T00:00:00Z");
      if (video.id) {
        sympVideo = await tx.symposium_videos.findFirst({
          where: { symposium_id: symposium.id, id: video.id },
        });
      }

      sympVideo = await tx.symposium_videos.upsert({
        where: { id: video.id ?? 0 },
        update: {
          symposium_id: symposium.id,
          poster_url: video.poster_url,
          video_url: video.video_url,
          video_link_id: video.video_link_id,
          video_duration: duration,
          heading: video.heading,
          sub_heading: video.sub_heading,
          show_rating: Number(video.show_rating),
        },
        create: {
          symposium_id: symposium.id,
          poster_url: video.poster_url,
          video_url: video.video_url,
          video_link_id: video.video_link_id,
          video_duration: duration,
          heading: video.heading,
          sub_heading: video.sub_heading,
          show_rating: Number(video.show_rating),
        },
      });
      incomingVideoIds.push(sympVideo.id);
    }

    await tx.symposium_videos.updateMany({
      where: {
        symposium_id: symposium.id,
        NOT: { id: { in: incomingVideoIds } },
      },
      data: {
        updated_at: new Date(),
      },
    });

    /** Handle Symposium Materials **/
    const incomingMaterialIds = [];
    for (const material of data.symposium_materials ?? []) {
      let sympMaterial;
      if (material.id) {
        sympMaterial = await tx.symposium_materials.findFirst({
          where: { symposium_highlight_id: symposium.id, id: material.id },
        });
      }

      sympMaterial = await tx.symposium_materials.upsert({
        where: { id: material.id ?? 0 },
        update: {
          symposium_highlight_id: symposium.id,
          cover_image: material.cover_image,
          title: material.title,
          file_id: material.file_id,
          enable_download: ["Yes", "1", 1].includes(material.enable_download)
            ? 1
            : 0,
        },
        create: {
          symposium_highlight_id: symposium.id,
          cover_image: material.cover_image,
          title: material.title,
          file_id: material.file_id,
          enable_download: ["Yes", "1", 1].includes(material.enable_download)
            ? 1
            : 0,
        },
      });
      incomingMaterialIds.push(sympMaterial.id);
    }

    await tx.symposium_materials.updateMany({
      where: {
        symposium_highlight_id: symposium.id,
        NOT: { id: { in: incomingMaterialIds } },
      },
      data: {
        updated_at: new Date(),
      },
    });

    return symposium;
  });
  return prisma.symposium_highlights.findUnique({
    where: { id: tx.id },
    include: {
      symposium_materials: true,
      symposium_videos: true,
    },
  });
};

export const getSymposiumMaterials = async (req, id) => {
  const symposium = await prisma.symposium_highlights.findUnique({
    where: { id: Number(id) },
    select: { id: true, heading: true },
  });

  if (!symposium) {
    return "Symposium not found.";
  }

  const { where, pagination, meta } = getBaseSearchQuery(req, ["heading"], {
    symposium_id: Number(id),
    // user_id: req.createdBy.id || 0,
  });

  const [videos, total] = await Promise.all([
    prisma.symposium_videos.findMany({
      where,
      select: {
        id: true,
        heading: true,
        video_url: true,
        created_at: true,
      },
      orderBy: { created_at: "desc" },
      ...pagination,
    }),
    prisma.symposium_videos.count({ where }),
  ]);

  const videoIds = videos.map((v) => v.id);

  const activity = await VideoTracking.find({
    action: "Symposium Highlights Video",
    article_id: { $in: videoIds },
  })
    .sort({ created_at: -1 })
    .lean();

  const userIds = [...new Set(activity.map((a) => a.user_id))];
  const users = await prisma.users.findMany({
    where: { id: { in: userIds } }, // adjust to your commonQuery
    select: { id: true },
  });
  const validUserIds = users.map((u) => u.id);
  const filteredActivity = activity.filter((a) =>
    validUserIds.includes(a.user_id)
  );

  const groupedCounts = {};
  const allCountsData = {};
  filteredActivity.forEach((a) => {
    const vid = a.article_id;
    groupedCounts[vid] = new Set([...(groupedCounts[vid] || []), a.user_id]);
    allCountsData[vid] = (allCountsData[vid] || 0) + 1;
  });
  Object.keys(groupedCounts).forEach(
    (vid) => (groupedCounts[vid] = groupedCounts[vid].size)
  );

  const videoTimes = {};
  filteredActivity.forEach((video) => {
    const articleId = video.article_id;
    const start = new Date(video.video_start_time);
    const end = video.video_end_time
      ? new Date(video.video_end_time)
      : new Date(video.video_start_time);
    const diff = (end.getTime() - start.getTime()) / 1000;
    videoTimes[articleId] = (videoTimes[articleId] || 0) + diff;
  });

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return (
      [h ? `${h} hr` : "", m ? `${m} min` : "", s ? `${s} sec` : ""]
        .filter(Boolean)
        .join(" ") || "0 sec"
    );
  };

  const videoTimesFormatted = {};
  Object.entries(videoTimes).forEach(
    ([vid, sec]) => (videoTimesFormatted[vid] = formatTime(sec))
  );

  const ratings = await prisma.one_source_ratings.findMany({
    where: { video_id: { in: videoIds } },
    orderBy: { created_at: "desc" },
  });

  const videosRatingsCount = {};
  ratings.forEach((rating) => {
    const { video_id, rating: value, user_id } = rating;
    if (!validUserIds.includes(user_id)) return;
    if (value < 1 || value > 5) return;

    if (!videosRatingsCount[video_id]) {
      videosRatingsCount[video_id] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    }
    videosRatingsCount[video_id][value]++;
  });

  const updatedVideos = videos.map((video) => {
    const vid = video.id;
    const ratings = videosRatingsCount[vid] || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    const totalRatings = Object.values(ratings).reduce((a, b) => a + b, 0);
    const weightedSum = Object.entries(ratings).reduce(
      (sum, [rate, count]) => sum + Number(rate) * count,
      0
    );

    return {
      ...video,
      totalUniqueViews: groupedCounts[vid] || 0,
      totalViews: allCountsData[vid] || 0,
      time_spent: videoTimesFormatted[vid] || "0 sec",
      ratings,
      whole_rating:
        totalRatings > 0 ? Number((weightedSum / totalRatings).toFixed(2)) : 0,
    };
  });

  // Extra materials
  const symposiumMaterials = await symposiumMaterialAnalytics(id);

  return {
    heading: symposium.heading,
    symposiumVideo: updatedVideos,
    symposiumMaterials,
    pagination: {
      current_page: meta.page,
      per_page: meta.perPage,
      total,
      last_page: Math.ceil(total / meta.perPage),
    },
  };
};

const symposiumMaterialAnalytics = async (symposiumId) => {
  const numericId = Number(symposiumId);

  let activity = await SymposiumTracking.find({ article_id: numericId })
    .sort({
      created_at: "desc",
    })
    .lean();

  const userIds = [...new Set(activity.map((a) => a.user_id))];

  const users = await prisma.users.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true, email: true, country: true },
  });

  const usersMap = users.reduce((acc, user) => {
    acc[user.id] = user;
    return acc;
  }, {});

  const allUsers = activity.map((act) => ({
    ...act,
    ...usersMap[act.user_id],
  }));

  const materialData = {};
  const uniqueUsers = {};

  await processClicks(
    allUsers,
    materialData,
    uniqueUsers,
    "viewClicked_",
    "totalViews",
    "totalUniqueViews"
  );
  await processClicks(
    allUsers,
    materialData,
    uniqueUsers,
    "downloadClicked_",
    "totalDownloads",
    "totalUniqueDownloads"
  );

  return Object.values(materialData);
};

const processClicks = async (
  entries,
  materialData,
  uniqueUsers,
  clickPrefix,
  totalKey,
  uniqueKey
) => {
  for (const entry of entries) {
    const clickedKeys = Object.keys(entry).filter((key) =>
      key.startsWith(clickPrefix)
    );

    for (const key of clickedKeys) {
      const materialId = entry[key];
      const userId = entry.user_id;

      if (!materialData[materialId]) {
        const material = await prisma.symposium_materials.findUnique({
          where: { id: materialId },
        });

        materialData[materialId] = {
          id: materialId,
          material_id: materialId,
          title: material?.title || "",
          thumbnail: material?.cover_image || "",
          cover_image: material?.cover_image || "",
          uploaded_at: material?.uploaded_at || "",
          formatted_date: material?.formatted_date || "",
          totalViews: 0,
          totalUniqueViews: 0,
          totalDownloads: 0,
          totalUniqueDownloads: 0,
        };

        uniqueUsers[materialId] = {
          viewClicked_: [],
          downloadClicked_: [],
        };
      }

      materialData[materialId][totalKey]++;

      if (!uniqueUsers[materialId][clickPrefix].includes(userId)) {
        uniqueUsers[materialId][clickPrefix].push(userId);
        materialData[materialId][uniqueKey]++;
      }
    }
  }
};
