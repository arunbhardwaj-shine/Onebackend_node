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
