// src/models/js
import prisma from '../prisma/client.js';

export const getPostById = async (id) => {
  const highlight = await prisma.one_source_posts.findUnique({
    where: { id },
    include: {
      pdf: true,
    },
  });

  if (!highlight) return null;

  return {
    ...highlight,
    image: getImageUrl(highlight.image_url, 'images'),
    thumbnail: getImageUrl(highlight.thumbnail, 'images'),
    content_id: highlight.attach_content !== 0 ? highlight.attach_content : null,
    uploaded_at: highlight.createdAt, // or custom formatting
    formatted_date: formatDate(highlight.createdAt), // your own formatter
  };
};

function getImageUrl(imageUrl, folder) {
  if (!imageUrl) return null;
  return `${process.env.SERVER_URL}/${folder}/${imageUrl}`;
}

function formatDate(date) {
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(date).toLocaleDateString('en-US', options);
}

export const getAllPosts = async () => {
  return await prisma.highlight.findMany({
    include: {
      pdf: true,
    },
  });
};

export const createPost = async (data) => {
  return await prisma.highlight.create({ data });
};

export const updatePost = async (id, data) => {
  return await prisma.highlight.update({ where: { id }, data });
};

export const deletePost = async (id) => {
  return await prisma.highlight.delete({ where: { id } });
};

export const getPostsByUserId = async (userId) => {
  return await prisma.highlight.findMany({ where: { user_id: userId } });
};

export const getPostsByContentId = async (contentId) => {
  return await prisma.highlight.findMany({ where: { attach_content: contentId } });
};

export const getPostsByUserIdAndContentId = async (userId, contentId) => {
  return await prisma.highlight.findMany({ where: { user_id: userId, attach_content: contentId } });
};
