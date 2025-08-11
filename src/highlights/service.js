// highlights/service.js
import prisma from '../prisma/client.js';
import { getBaseSearchQuery, getTopViewedItem } from '../utils/helper.js';

export async function getLatestPosts() {
    return prisma.highlight.findMany({
        select: {
            id: true,
            heading: true,
            sub_heading: true,
            content: true,
            image_url: true,
            created_at: true
        },
        where: { live_status: 1 },
        orderBy: { position: 'asc' },
        take: 3
    });
}

export async function getPostById(id) {
    return prisma.highlight.findUnique({ where: { id: Number(id) } });
}

export const getAllHighlights = async (req, id = null) => {
  if (id) {
    const post = await prisma.highlight.findUnique({ where: { id: Number(id) } });
    return post || null;
  }

  let postsQuery = await prisma.highlight.findMany({
    select: {
      id: true,
      position: true,
      heading: true,
      sub_heading: true,
      image_url: true,
      highlight_type: true,
      attach_content: true,
      live_status: true,
      created_at: true
    }
  });

  
  const [posts, pagination] = await getBaseSearchQuery(req, postsQuery, ['heading']);

  const postData = await getTopViewedItem(posts, 'Highlights'); // Tracking table assumed
  
  const updatedPosts = posts.map(post => ({
    ...post,
    totalUniqueViews: postData.groupedCounts[post.id] || 0,
    totalViews: postData.allCountsData[post.id] || 0
  }));

  return { posts: updatedPosts, pagination };
};

export async function createOrUpdateHighlight(data, id, userId) {
    if (id) {
        return prisma.highlight.update({
            where: { id: Number(id) },
            data: {
                heading: data.heading,
                sub_heading: data.sub_heading,
                content: data.content || '',
                highlight_type: data.highlight_type || '',
                attach_content: data.attach_content ?? 0,
                image_url: data.image,
                user_id: userId || 0
            }
        });
    } else {
        const maxPosition = await prisma.highlight.aggregate({ _max: { position: true } });
        return prisma.highlight.create({
            data: {
                heading: data.heading,
                sub_heading: data.sub_heading,
                content: data.content || '',
                highlight_type: data.highlight_type || '',
                attach_content: data.attach_content ?? 0,
                image_url: data.image,
                user_id: userId || 0,
                live_status: 0,
                position: (maxPosition._max.position || 0) + 1
            }
        });
    }
}

export async function deleteHighlight(id) {
    const post = await prisma.highlight.findUnique({ where: { id: Number(id) } });
    if (!post) return false;

    await prisma.$transaction([
        prisma.highlight.delete({ where: { id: post.id } }),
        prisma.highlight.updateMany({
            where: { position: { gt: post.position } },
            data: { position: { decrement: 1 } }
        })
    ]);
    return true;
}
