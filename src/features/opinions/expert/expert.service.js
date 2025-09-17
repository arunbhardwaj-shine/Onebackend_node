import {
  getBaseSearchQuery,
  getImageUrl,
} from "../../../core/utils/helper.js";
import prisma from "../../../database/prisma/client.js";
import VideoTracking from "../../../database/models/mongodb/VideoTracking.js";
import {
  getFormattedDate,
  getUploadedAt,
} from "../../../core/utils/datetime.js";

export const getVideosWithRatings = async (userId) => {
  const videos = await prisma.one_source_videos.findMany({
    where: { live_status: 1 },
    select: {
      id: true,
      heading: true,
      sub_heading: true,
      video_url: true,
      poster_url: true,
      video_duration: true,
      created_at: true,
      ratings: {
        where: { user_id: userId },
        select: { id: true },
      },
    },
    orderBy: { position: "asc" },
    take: 6,
  });

  return videos.map(
    ({
      id,
      heading,
      sub_heading,
      video_url,
      poster_url,
      video_duration,
      created_at,
      ratings,
    }) => ({
      id,
      title: heading,
      subtitle: sub_heading,
      video: video_url,
      poster: poster_url,
      video_duration,
      created_at,
      has_rated: ratings.length > 0,
    })
  );
};

export const getVideoById = (id, createdById) =>
  prisma.one_source_videos.findFirst({
    where: { id: Number(id), user_id: createdById },
  });

export const getExpertOpinions = async (req) => {
  const { where, pagination, meta } = getBaseSearchQuery(req, ["heading"], {
    user_id: req.createdBy.id || 0,
  });

  const select = {
    id: true,
    heading: true,
    sub_heading: true,
    video_url: true,
    poster_url: true,
    video_duration: true,
    user_id: true,
    live_status: true,
    position: true,
    updated_at: true,
    created_at: true,
  };

  const [liveVideos, nonLiveVideos, total] = await Promise.all([
    prisma.one_source_videos.findMany({
      where: { ...where, live_status: 1 },
      select,
      orderBy: { created_at: "desc" },
    }),
    prisma.one_source_videos.findMany({
      where: { ...where, NOT: { live_status: 1 } },
      select,
      orderBy: { created_at: "desc" },
      ...pagination,
    }),
    prisma.one_source_videos.count({ where }),
  ]);

  const videosRaw = [...liveVideos, ...nonLiveVideos];
  const videoIds = videosRaw.map((v) => v.id);

  let activity = await VideoTracking.find({
    action: "Expert opinions",
    article_id: { $in: videoIds },
  });

  const userIds = [...new Set(activity.map((a) => a.user_id))];
  const usersData = Object.fromEntries(
    (
      await prisma.users.findMany({ where: { id: { in: userIds } } })
    ).map((u) => [u.id, u])
  );

  activity = activity.filter((a) => usersData[a.user_id]);

  const groupedCounts = {};
  const allCountsData = {};
  const videoTimes = {};

  activity.forEach((a) => {
    if (!groupedCounts[a.article_id]) groupedCounts[a.article_id] = new Set();
    groupedCounts[a.article_id].add(a.user_id);

    allCountsData[a.article_id] = (allCountsData[a.article_id] || 0) + 1;
    const start = new Date(`1970-01-01T${a.video_start_time || "0"}Z`);
    const end = a.video_end_time ? new Date(`1970-01-01T${a.video_end_time}Z`) : start;
    const diff = Math.max(0, (end - start) / 1000);
    videoTimes[a.article_id] = (videoTimes[a.article_id] || 0) + diff;
  });

  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    return `${h ? h + " hr " : ""}${m ? m + " min " : ""}${
      s ? s + " sec" : "0 sec"
    }`;
  };

  const ratings = await prisma.one_source_ratings.findMany({
    where: { video_id: { in: videoIds } },
    orderBy: { created_at: "desc" },
  });
  const validUserIds = new Set(Object.keys(usersData).map(Number));

  const videosRatingsCount = {};
  ratings.forEach((r) => {
    if (validUserIds.has(r.user_id) && r.rating >= 1 && r.rating <= 5) {
      if (!videosRatingsCount[r.video_id]) {
        videosRatingsCount[r.video_id] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      }
      videosRatingsCount[r.video_id][r.rating]++;
    }
  });

  const videos = videosRaw.map((video) => {
    const id = video.id;
    const ratingsData = videosRatingsCount[id] || {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };
    const totalUsers = Object.values(ratingsData).reduce((a, b) => a + b, 0);
    const weightedSum = Object.entries(ratingsData).reduce(
      (sum, [rate, count]) => sum + rate * count,
      0
    );

    return {
      ...video,
      totalUniqueViews: groupedCounts[id]?.size || 0,
      totalViews: allCountsData[id] || 0,
      time_spent: formatTime(videoTimes[id] || 0),
      ratings: ratingsData,
      whole_rating: totalUsers > 0 ? +(weightedSum / totalUsers).toFixed(2) : 0,
      formatted_date: getFormattedDate(video.created_at),
      uploaded_at: getUploadedAt(video.created_at),
      poster_url: getImageUrl(video.poster_url, "video_posters"),
      video_url: getImageUrl(video.video_url, "videos"),
      video_duration: new Date(video.video_duration)
        .toISOString()
        .substr(11, 8),
      date: new Date(video.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
      created_at: new Date(video.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    };
  });

  return {
    videos,
    pagination: {
      current_page: meta.page,
      per_page: meta.perPage,
      total,
      last_page: Math.ceil(total / meta.perPage),
    },
  };
};



export const createOrUpdateExpertOpinion = async (data, id = null, createdById) => {
  const finalData = {
    video_url: data.video_url,
    poster_url: data.poster_url,
    heading: data.heading,
    sub_heading: data.sub_heading,
    video_duration: new Date(`1970-01-01T${data.video_duration || "0"}Z`),
    user_id: createdById,
  };

  if (id) {
    const existing = await prisma.one_source_videos.findFirst({
      where: { id: +id, user_id: createdById },
    });

    if (!existing) throw new Error("Video not found");

    return prisma.one_source_videos.update({
      where: { id: +id },
      data: { ...finalData, live_status: 0 },
    });
  }

  const { _max } = await prisma.one_source_videos.aggregate({
    _max: { position: true },
    where: { user_id: createdById },
  });

  return prisma.one_source_videos.create({
    data: {
      ...finalData,
      live_status: 0,
      position: (_max.position || 0) + 1,
    },
  });
};

// Soft delete expert opinion
export const deleteExpertOpinion = async (id, createdById) => {
  const numericId = Number(id);

  const existingVideo = await prisma.one_source_videos.findFirst({
    where: { id: numericId, user_id: createdById },
  });

  if (!existingVideo) {
    throw new Error("Video not found");
  }

  return prisma.one_source_videos.update({
    where: { id: numericId },
    data: { deleted_at: new Date() },
  });
};
