import prisma from "../../../database/prisma/client.js";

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
    ({ id, heading, sub_heading, video_url, poster_url, video_duration, created_at, ratings }) => ({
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

export const getVideoById = (id, ownerId) =>
  prisma.one_source_videos.findFirst({
    where: { id: Number(id), user_id: ownerId },
  });

export const getExpertOpinionsList = async (req, ownerId) => {
  const page = +req.query.page || 1;
  const limit = +req.query.limit || 10;
  const skip = (page - 1) * limit;
  console.log(ownerId,'ownerId');
  

  const [videos, total] = await Promise.all([
    prisma.one_source_videos.findMany({
      where: { user_id: ownerId },
      skip,
      take: limit,
      orderBy: { created_at: "desc" },
    }),
    prisma.one_source_videos.count({
      where: { user_id: ownerId },
    }),
  ]);

  return {
    videos,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};

export const createOrUpdateExpertOpinion = async (data, id = null, ownerId) => {
  const finalData = {
    video_url: data.video_url,
    poster_url: data.poster_url,
    heading: data.heading,
    sub_heading: data.sub_heading,
    video_duration: new Date(`1970-01-01T${data.video_duration || "0"}Z`),
    user_id: ownerId,
  };

  if (id) {
    const existing = await prisma.one_source_videos.findFirst({
      where: { id: +id, user_id: ownerId },
    });

    if (!existing) throw new Error("Video not found");

    return prisma.one_source_videos.update({
      where: { id: +id },
      data: { ...finalData, live_status: 0 },
    });
  }

  const { _max } = await prisma.one_source_videos.aggregate({
    _max: { position: true },
    where: { user_id: ownerId },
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
export const deleteExpertOpinion = async (id, ownerId) => {
  const numericId = Number(id);

  const existingVideo = await prisma.one_source_videos.findFirst({
    where: { id: numericId, user_id: ownerId },
  });

  if (!existingVideo) {
    throw new Error("Video not found");
  }

  return prisma.one_source_videos.update({
    where: { id: numericId },
    data: { deleted_at: new Date() },
  });
};
