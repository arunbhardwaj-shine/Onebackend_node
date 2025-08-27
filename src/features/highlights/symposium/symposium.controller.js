import { asyncHandler, sendResponse } from "../../../core/utils/shared.js";
import * as symposiumService from "./symposium.service.js";

export const getLinkedVideos = asyncHandler(async (req, res) => {
  const linkedVideos = await symposiumService.getLinkedVideosService();
  return sendResponse(res, 200, "Success", linkedVideos);
});

export const destroySymposiumHighlight = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await symposiumService.softDeleteSymposiumHighlight(id);

  if (!deleted) {
    return sendResponse(res, 404, "Symposium Highlight not found.", null);
  }
  return sendResponse(
    res,
    200,
    "Symposium Highlight deleted successfully",
    null
  );
});

export const createUpdateSymposiumHighlight = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: "Validation errors.",
      errors: errors.array(),
    });
  }

  const data = req.body;

  const tx = await prisma.$transaction(async (tx) => {
    let symposium;

    if (id) {
      symposium = await tx.symposiumHighlight.findUnique({
        where: { id: Number(id) },
      });
      if (!symposium) {
        throw { status: 404, message: "Symposium highlight not found." };
      }
    } else {
      symposium = {};
    }

    symposium = await tx.symposiumHighlight.upsert({
      where: { id: id ? Number(id) : 0 },
      update: {
        heading: data.heading,
        sub_heading: data.sub_heading,
        content: data.content,
        show_rating: data.show_rating,
        image_url: data.image,
        speaker_img_url: data.speaker_img_url,
        created_by: req.body.frontendId ?? req.user?.id ?? 0,
      },
      create: {
        heading: data.heading,
        sub_heading: data.sub_heading,
        content: data.content,
        show_rating: data.show_rating,
        image_url: data.image,
        speaker_img_url: data.speaker_img_url,
        created_by: req.body.frontendId ?? req.user?.id ?? 0,
      },
    });

    /** Handle Symposium Videos **/
    const incomingVideoIds = [];
    for (const video of data.symposium_videos ?? []) {
      let sympVideo;
      if (video.id) {
        sympVideo = await tx.symposiumVideos.findFirst({
          where: { symposium_id: symposium.id, id: video.id },
        });
      }

      sympVideo = await tx.symposiumVideos.upsert({
        where: { id: video.id ?? 0 },
        update: {
          symposium_id: symposium.id,
          poster_url: video.poster_url,
          video_url: video.video_url,
          video_link_id: video.video_link_id,
          video_duration: video.video_duration ?? "00:00:00",
          heading: video.heading,
          sub_heading: video.sub_heading,
          show_rating: video.show_rating,
        },
        create: {
          symposium_id: symposium.id,
          poster_url: video.poster_url,
          video_url: video.video_url,
          video_link_id: video.video_link_id,
          video_duration: video.video_duration ?? "00:00:00",
          heading: video.heading,
          sub_heading: video.sub_heading,
          show_rating: video.show_rating,
        },
      });

      incomingVideoIds.push(sympVideo.id);
    }

    await tx.symposiumVideos.deleteMany({
      where: {
        symposium_id: symposium.id,
        NOT: { id: { in: incomingVideoIds } },
      },
    });

    /** Handle Symposium Materials **/
    const incomingMaterialIds = [];
    for (const material of data.symposium_materials ?? []) {
      let sympMaterial;
      if (material.id) {
        sympMaterial = await tx.symposiumMaterial.findFirst({
          where: { symposium_highlight_id: symposium.id, id: material.id },
        });
      }

      sympMaterial = await tx.symposiumMaterial.upsert({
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

    await tx.symposiumMaterial.deleteMany({
      where: {
        symposium_highlight_id: symposium.id,
        NOT: { id: { in: incomingMaterialIds } },
      },
    });

    return symposium;
  });

  return res.status(id ? 200 : 201).json({
    success: true,
    message: id
      ? "Symposium highlight updated successfully."
      : "Symposium highlight created successfully.",
    data: await prisma.symposiumHighlight.findUnique({
      where: { id: tx.id },
      include: { symposiumVideos: true, symposiumMaterials: true },
    }),
  });
});
