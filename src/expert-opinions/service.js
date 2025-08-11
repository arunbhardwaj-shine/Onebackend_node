import prisma from '../prisma/client.js';

// Get videos for authenticated user with ratings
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
                select: { id: true }
            }
        },
        orderBy: { position: 'asc' },
        take: 6
    });

    return videos.map(video => ({
        id: video.id,
        title: video.heading,
        subtitle: video.sub_heading,
        video: video.video_url,
        poster: video.poster_url,
        video_duration: video.video_duration,
        created_at: video.created_at,
        has_rated: video.ratings.length > 0
    }));
};

// Get single video by ID
export const getVideoById = async (id) => {
    return prisma.one_source_videos.findUnique({ where: { id: Number(id) } });
};

// Get expert opinions list (with pagination)
export const getExpertOpinionsList = async (req) => {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [videos, total] = await Promise.all([
        prisma.one_source_videos.findMany({
            skip,
            take: limit,
            orderBy: { created_at: 'desc' }
        }),
        prisma.one_source_videos.count()
    ]);

    const pagination = {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
    };

    return { videos, pagination };
};

// Create or Update Expert Opinion
export const createOrUpdateExpertOpinion = async (id, data, userId) => {
    const payload = {
        heading: data.heading,
        sub_heading: data.sub_heading,
        video_url: data.video_url,
        poster_url: data.poster_url,
        video_duration: data.video_duration || 0,
        user_id: userId || 0
    };

    if (id) {
        return prisma.one_source_videos.update({
            where: { id: Number(id) },
            data: payload
        });
    } else {
        const maxPosition = await prisma.one_source_videos.aggregate({
            _max: { position: true }
        });

        return prisma.one_source_videos.create({
            data: {
                ...payload,
                live_status: 0,
                position: (maxPosition._max.position || 0) + 1
            }
        });
    }
};

// Delete Expert Opinion
export const deleteExpertOpinion = async (id) => {
    return prisma.one_source_videos.delete({ where: { id: Number(id) } });
};
