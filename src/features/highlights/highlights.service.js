import prisma from "../../database/prisma/client.js";
import { getFormattedDate, getUploadedAt } from "../../core/utils/datetime.js";
import {
  getBaseSearchQuery,
  getImageUrl,
  getTopViewedItem,
} from "../../core/utils/helper.js";

const highlightSelect = {
  id: true,
  user_id: true,
  position: true,
  heading: true,
  sub_heading: true,
  content: true,
  image_url: true,
  highlight_type: true,
  attach_content: true,
  live_status: true,
  created_at: true,
};

const getContentId = (attach_content) =>
  attach_content && Number(attach_content) !== 0
    ? Number(attach_content)
    : null;

const getPdf = (attach_content) =>
  attach_content
    ? prisma.pdfs.findUnique({
        where: { id: attach_content },
        select: { id: true, title: true, pdf_sub_title: true },
      })
    : null;

const mapHighlight = async (highlight, withPdf = false, extra = {}) => {
  const { id, content, image_url, attach_content, created_at } = highlight;

  return {
    ...highlight,
    image: getImageUrl(image_url, "images"),
    description: content,
    uploaded_at: getUploadedAt(created_at),
    formatted_date: getFormattedDate(created_at),
    content_id: getContentId(attach_content),
    ...(withPdf && attach_content != 0 && { pdfs: await getPdf(attach_content) }),
    ...extra,
  };
};

export const getLatestPosts = async () => {
  const highlights = await prisma.highlight.findMany({
    select: highlightSelect,
    where: { live_status: 1 },
    orderBy: { position: "asc" },
    take: 3,
  });

  return Promise.all(highlights.map((h) => mapHighlight(h)));
};

export const getPostById = async (id, createdById) => {
  const numericId = Number(id);

  const highlight = await prisma.highlight.findUnique({
    where: { id: numericId, user_id: createdById },
    select: highlightSelect,
  });

  return highlight ? mapHighlight(highlight, true) : null;
};

export const getAllHighlights = async (req, createdById) => {
  const body = req.body || {};
  const sectionType = req.header("type") === "library" ? 1 : 0;

  const select = {
    id: true,
    position: true,
    heading: true,
    sub_heading: true,
    image_url: true,
    highlight_type: true,
    attach_content: true,
    live_status: true,
    created_at: true,
  };

  const { where, pagination, meta } = getBaseSearchQuery(req, ["heading"], {
    section_type: sectionType,
    user_id: createdById,
  });

  const [livePosts, nonLivePosts, total] = await Promise.all([
    prisma.highlight.findMany({
      select,
      where: { ...where, live_status: 1 },
      orderBy: { created_at: "desc" },
    }),
    prisma.highlight.findMany({
      select,
      where: { ...where, live_status: { not: 1 } },
      orderBy: { created_at: "desc" },
      ...pagination,
    }),
    prisma.highlight.count({ where }),
  ]);

  let posts = [...livePosts, ...nonLivePosts];

  const paginatedPosts = posts.slice(
    (meta.page - 1) * meta.perPage,
    meta.page * meta.perPage
  );

  const stats = await getTopViewedItem(paginatedPosts, "Highlights", body);
  const mapped = await Promise.all(
    paginatedPosts.map((p) =>
      mapHighlight(p, true, {
        totalUniqueViews: stats.groupedCounts[p.id] || 0,
        totalViews: stats.allCountsData[p.id] || 0,
      })
    )
  );

  return {
    posts: mapped,
    pagination: {
      current_page: meta.page,
      per_page: meta.perPage,
      total,
      last_page: Math.ceil(total / meta.perPage),
    },
  };
};

export const createOrUpdateHighlight = async (data, id, createdById, req) => {
  const numericId = id ? Number(id) : null;
  const sectionType = req.header("type") === "library" ? 1 : 0;

  const highlightData = {
    heading: data.heading,
    sub_heading: data.sub_heading,
    content: data.content || "",
    highlight_type: data.highlight_type || "",
    attach_content: data.attach_content ?? 0,
    image_url: data.image,
    user_id: createdById || 0,
    section_type: sectionType,
  };

  if (numericId) {
    return prisma.highlight.update({
      where: { id: numericId },
      data: highlightData,
    });
  }

  const max = await prisma.highlight.aggregate({ _max: { position: true } });
  const newPosition = (max._max.position || 0) + 1;

  return prisma.highlight.create({
    data: { ...highlightData, live_status: 0, position: newPosition },
  });
};

export const deleteHighlight = async (id, createdById, req) => {
  const numericId = Number(id);
  const sectionType = req.header("type") === "library" ? 1 : 0;

  const post = await prisma.highlight.findUnique({
    where: { id: numericId, user_id: createdById, section_type: sectionType },
    select: { id: true, position: true },
  });

  if (!post) return false;

  await prisma.$transaction([
    prisma.highlight.update({
      where: { id: post.id },
      data: { deleted_at: new Date() },
    }),
    prisma.highlight.updateMany({
      where: {
        position: { gt: post.position },
        user_id: createdById,
        deleted_at: null,
      },
      data: { position: { decrement: 1 } },
    }),
  ]);

  return true;
};
