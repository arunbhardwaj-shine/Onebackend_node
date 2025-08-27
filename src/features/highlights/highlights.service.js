// highlights/service.js
import prisma from "../../database/prisma/client.js";
import { getFormattedDate, getUploadedAt } from "../../core/utils/datetime.js";
import {
  getBaseSearchQuery,
  getImageUrl,
  getTopViewedItem,
} from "../../core/utils/helper.js";

const getContentId = (attach_content) =>
  attach_content && +attach_content !== 0 ? +attach_content : null;

const getPdf = async (attach_content) =>
  attach_content
    ? prisma.pdfs.findUnique({
        where: { id: attach_content },
        select: { id: true, title: true, pdf_sub_title: true },
      })
    : null;

const mapHighlight = async (h, withPdf = false, extra = {}) => ({
  ...h,
  image: getImageUrl(h.image_url, "images"),
  subheading: h.sub_heading,
  description: h.content,
  uploaded_at: getUploadedAt(h.created_at),
  formatted_date: getFormattedDate(h.created_at),
  content_id: getContentId(h.attach_content),
  ...(withPdf && { pdfs: await getPdf(h.attach_content) }),
  ...extra,
});

export const getLatestPosts = async () => {
  const highlights = await prisma.highlight.findMany({
    select: {
      id: true,
      heading: true,
      sub_heading: true,
      content: true,
      image_url: true,
      created_at: true,
      attach_content: true,
    },
    where: { live_status: 1 },
    orderBy: { position: "asc" },
    take: 3,
  });
  return Promise.all(highlights.map((h) => mapHighlight(h)));
};

export const getPostById = async (id) => {
  const h = await prisma.highlight.findUnique({ where: { id: +id } });
  return h ? mapHighlight(h, true) : null;
};

export const getAllHighlights = async (req) => {

  const search = req.query.q || "";
  const highlights = await prisma.highlight.findMany({
    select: {
      id: true,
      user_id: true,
      position: true,
      heading: true,
      sub_heading: true,
      image_url: true,
      highlight_type: true,
      attach_content: true,
      live_status: true,
      created_at: true,
    },
    where: {
      ...(!!search && {
        OR: [
          { heading: { contains: search } },
        ],
      }),
    },
    
  });

  const [posts, pagination] = await getBaseSearchQuery(req, highlights, [
    "heading",
  ]);
  const stats = await getTopViewedItem(posts, "Highlights");

  const mapped = await Promise.all(
    posts.map((p) =>
      mapHighlight(p, true, {
        totalUniqueViews: stats.groupedCounts[p.id] || 0,
        totalViews: stats.allCountsData[p.id] || 0,
      })
    )
  );

  return { posts: mapped, pagination };
};

export const createOrUpdateHighlight = async (data, id, userId) => {
  const commonData = {
    heading: data.heading,
    sub_heading: data.sub_heading,
    content: data.content || "",
    highlight_type: data.highlight_type || "",
    attach_content: data.attach_content ?? 0,
    image_url: data.image,
    user_id: userId || 0,
  };

  if (id) {
    return prisma.highlight.update({ where: { id: +id }, data: commonData });
  }

  const max = await prisma.highlight.aggregate({ _max: { position: true } });
  return prisma.highlight.create({
    data: { ...commonData, live_status: 0, position: (max._max.position || 0) + 1 },
  });
};

export const deleteHighlight = async (id) => {
  const post = await prisma.highlight.findUnique({ where: { id: +id } });
  if (!post) return false;

  await prisma.$transaction([
    prisma.highlight.delete({ where: { id: post.id } }),
    prisma.highlight.updateMany({
      where: { position: { gt: post.position } },
      data: { position: { decrement: 1 } },
    }),
  ]);
  return true;
};
