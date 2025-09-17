import prisma from "../../database/prisma/client.js";
import { getBaseSearchQuery } from "../../core/utils/helper.js";

export const createOrUpdatePodcastService = async (req) => {
  const { id } = req.params;
  const publishDate = new Date();
  let podcast;

  if (id) {
    podcast = await prisma.one_source_podcasts.findUnique({
      where: { id: Number(id) },
    });
    if (!podcast) {
      return {
        status: 404,
        success: false,
        data: { message: "podcast not found." },
      };
    }
  }

  if (id) {
    const updatedData = {
      heading: req.body.heading ? req.body.heading : podcast.heading,
      sub_heading: req.body.sub_heading
        ? req.body.sub_heading
        : podcast.sub_heading,
      publish_date: publishDate ? publishDate : podcast.publish_date,
      podcast_url: req.body.podcast_url
        ? req.body.podcast_url
        : podcast.podcast_url,
    };

    const updatedPodcast = await prisma.one_source_podcasts.update({
      where: { id: Number(id) },
      data: updatedData,
    });

    return {
      status: 200,
      success: true,
      message: "Podcast updated successfully",
      data: updatedPodcast,
    };
  } else {
    const created_by = req.createdBy.id;
    const newPodcast = await prisma.one_source_podcasts.create({
      data: {
        heading: req.body.heading,
        sub_heading: req.body.sub_heading,
        podcast_url: req.body.podcast_url,
        publish_date: publishDate,
        live_status: 0,
        user_id: created_by,
      },
    });

    return {
      status: 201,
      success: true,
      message: "Podcast created successfully",
      data: newPodcast,
    };
  }
};

export const softDeletePodcast = async (id) => {
  const numericId = Number(id);
  const deletedAt = new Date();
  const podcast = await prisma.one_source_podcasts.findUnique({
    where: { id: numericId },
  });

  if (!podcast) {
    return null;
  }
  await prisma.one_source_podcasts.updateMany({
    where: { id: numericId },
    data: { deleted_at: deletedAt },
  });

  return true;
};


