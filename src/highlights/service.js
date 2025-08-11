import prisma from '../prisma/client.js';
import { getImageUrl } from '../utils/helper.js';

export async function getPosts() {
  const posts = await prisma.highlight.findMany({
    where: { live_status: 1 },
    orderBy: { position: 'asc' },
    take: 3,
    select: {
      id: true,
      heading: true,
      sub_heading: true,
      content: true,
      image_url: true,
      created_at: true,
    },
  });

  
  return posts.map(post => ({
    id: post.id,
    heading: post.heading,
    subheading: post.sub_heading,
    description: post.content,
    image: getImageUrl(post.image_url, 'images'),
    created_at: post.created_at,
  }));
}



export const getAllHighlights = async (req) => {
  const { id } = req.params;

  if (id) {
    const post = await prisma.highlight.findUnique({
      where: { id: Number(id) },
    });

    if (!post) return null;

    return {
      single: true,
      data: {
        ...post,
        image: getImageUrl(post.image_url, "images"),
      },
    };
  }

  const queryBuilder = await prisma.highlight.findMany({
    where: { user_id:3 },
    select: {
      id: true,
      position: true,
      heading: true,
      sub_heading: true,
      image_url: true,
      highlight_type: true,
      attach_content: true,
      live_status: true,
      created_at: true,
    },
    orderBy: {
      created_at: "desc",
    },
  });
  console.log(queryBuilder);
  

  const { data: posts, pagination } = await getBaseSearchQuery(req, queryBuilder, ["heading", "sub_heading"]);

  // 🎯 View Counts (dummy Tracking simulation, replace as needed)
  const postData = await getTopViewedItem(posts, "Highlights");

  const finalPosts = posts.map((post) => ({
    ...post,
    image: getImageUrl(post.image_url, "images"),
    totalUniqueViews: postData.groupedCounts[post.id] || 0,
    totalViews: postData.allCountsData[post.id] || 0,
  }));

  return {
    single: false,
    data: {
      posts: finalPosts,
      pagination,
    },
  };
};
