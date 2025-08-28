import { getPdfIds } from "../../../core/utils/helper.js";
import prisma from "../../../database/prisma/client.js";

export const getLinkedVideosService = async () => {
  return await prisma.pdfs.findMany({
    select: { id: true, title: true },
    where: {
      OR: [{ id: { in: getPdfIds() } }, { uploaded_by: 22899 }],
      delete_status: 0,
      draft: false,
    },
  });
};

export const softDeleteSymposiumHighlight = async (id) => {
  const numericId = Number(id);
  const deletedAt = new Date();
  const symposiumHighlight = await prisma.symposium_highlights.findUnique({
    where: { id: numericId },
  });

  if (!symposiumHighlight) {
    return null;
  }
  await prisma.symposium_materials.updateMany({
    where: { symposium_highlight_id: numericId },
    data: { deleted_at: deletedAt },
  });

  await prisma.symposium_videos.updateMany({
    where: { symposium_id: numericId },
    data: { deleted_at: deletedAt },
  });

  await prisma.symposium_highlights.update({
    where: { id: numericId },
    data: { deleted_at: deletedAt },
  });

  return true;
};

export const createOrUpdateSymposiumHighlight = async (
  id,
  data,
  created_by
) => {
  const tx = await prisma.$transaction(async (tx) => {
    let symposium;

    if (id) {
      symposium = await tx.symposium_highlights.findUnique({
        where: { id: Number(id) },
      });
      if (!symposium) {
        throw { status: 404, message: "Symposium highlight not found." };
      }
    } else {
      symposium = {};
    }

    symposium = await tx.symposium_highlights.upsert({
      where: { id: id ? Number(id) : 0 },
      update: {
        heading: data.heading,
        sub_heading: data.sub_heading,
        content: data.content,
        show_rating: data.show_rating,
        image_url: data.image,
        speaker_img_url: data.speaker_img_url,
        created_by: created_by,
      },
      create: {
        heading: data.heading,
        sub_heading: data.sub_heading,
        content: data.content,
        show_rating: data.show_rating,
        image_url: data.image,
        speaker_img_url: data.speaker_img_url,
        created_by: created_by,
      },
    });

    /** Handle Symposium Videos **/
    const incomingVideoIds = [];
    for (const video of data.symposium_videos ?? []) {
      let sympVideo;
      const duration = data.video_duration
        ? new Date(`1970-01-01T${data.video_duration}Z`)
        : new Date("1970-01-01T00:00:00Z");
      if (video.id) {
        sympVideo = await tx.symposium_videos.findFirst({
          where: { symposium_id: symposium.id, id: video.id },
        });
      }

      sympVideo = await tx.symposium_videos.upsert({
        where: { id: video.id ?? 0 },
        update: {
          symposium_id: symposium.id,
          poster_url: video.poster_url,
          video_url: video.video_url,
          video_link_id: video.video_link_id,
          video_duration: duration,
          heading: video.heading,
          sub_heading: video.sub_heading,
          show_rating: Number(video.show_rating),
        },
        create: {
          symposium_id: symposium.id,
          poster_url: video.poster_url,
          video_url: video.video_url,
          video_link_id: video.video_link_id,
          video_duration: duration,
          heading: video.heading,
          sub_heading: video.sub_heading,
          show_rating: Number(video.show_rating),
        },
      });
      incomingVideoIds.push(sympVideo.id);
    }

    await tx.symposium_videos.updateMany({
      where: {
        symposium_id: symposium.id,
        NOT: { id: { in: incomingVideoIds } },
      },
      data: {
        updated_at: new Date(),
      },
    });

    /** Handle Symposium Materials **/
    const incomingMaterialIds = [];
    for (const material of data.symposium_materials ?? []) {
      let sympMaterial;
      if (material.id) {
        sympMaterial = await tx.symposium_materials.findFirst({
          where: { symposium_highlight_id: symposium.id, id: material.id },
        });
      }

      sympMaterial = await tx.symposium_materials.upsert({
        where: { id: material.id ?? 0 },
        update: {
          symposium_highlight_id: symposium.id,
          cover_image: material.cover_image,
          title: material.title,
          file_id: material.file_id,
          enable_download: ["Yes", "1", 1].includes(material.enable_download)
            ? 1
            : 0,
        },
        create: {
          symposium_highlight_id: symposium.id,
          cover_image: material.cover_image,
          title: material.title,
          file_id: material.file_id,
          enable_download: ["Yes", "1", 1].includes(material.enable_download)
            ? 1
            : 0,
        },
      });
      incomingMaterialIds.push(sympMaterial.id);
    }

    await tx.symposium_materials.updateMany({
      where: {
        symposium_highlight_id: symposium.id,
        NOT: { id: { in: incomingMaterialIds } },
      },
      data: {
        updated_at: new Date(),
      },
    });

    return symposium;
  });
  return prisma.symposium_highlights.findUnique({
    where: { id: tx.id },
    include: {
      symposium_materials: true,
      symposium_videos: true,
    },
  });
};
