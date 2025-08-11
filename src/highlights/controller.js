
import prisma from '../prisma/client.js';
import { getAllHighlights, getPosts } from './service.js';

export async function getAllPosts(req, res) {
  try {
    const posts = await getPosts();

    return res.status(200).json({
      status: 200,
      message: 'Listing Of All Post',
      data: posts,
    });
  } catch (error) {
    return res.status(500).json({
      status: 500,
      message: 'Failed to fetch posts',
      error: error.message,
    });
  }
}
export const getHighlights = async (req, res) => {
  try {
    const result = await getAllHighlights(req);
    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Highlight not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.data,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "An unexpected error occurred: " + error.message,
    });
  }
};

