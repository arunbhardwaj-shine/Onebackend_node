import * as videoService from "./service.js";
import { asyncHandler, validateFields, sendResponse } from "../utils/shared.js";

// List videos for authenticated user (videoIndex)
export const videoIndex = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const videos = await videoService.getVideosWithRatings(userId);

    if (!videos.length) {
        return sendResponse(res, 200, 'No videos found', []);
    }

    return sendResponse(res, 200, 'Listing of all videos', videos);
});

// Get Expert Opinions
export const getExpertOpinions = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (id) {
        const post = await videoService.getVideoById(id);
        if (!post) return sendResponse(res, 404, 'Post not found');
        return sendResponse(res, 200, 'Post retrieved', post);
    }

    const { videos, pagination } = await videoService.getExpertOpinionsList(req);
    return sendResponse(res, 200, 'Expert opinions retrieved', { videos, pagination });
});

// Create or Update Expert Opinion
export const createUpdateExpertOpinion = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const result = await videoService.createOrUpdateExpertOpinion(id, req.body, req.user?.id);
    return sendResponse(
        res,
        id ? 200 : 201,
        id ? 'Video updated successfully' : 'Video created successfully',
        result
    );
});

// Delete Expert Opinion
export const destroyExpertOpinion = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await videoService.deleteExpertOpinion(id);
    return sendResponse(res, 200, 'Video deleted successfully');
});
