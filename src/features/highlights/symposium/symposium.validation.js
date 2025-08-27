import { body, validationResult } from "express-validator";

// Validation rules
export const validateSymposiumHighlight = [
  body("image").exists().withMessage("image is required").isURL(),

  body("heading").exists().isString().isLength({ max: 512 }),
  body("sub_heading").exists().isString().isLength({ max: 256 }),
  body("content").exists().isString().isLength({ min: 3 }),
  body("show_rating").optional().isIn(["Yes", "No", "0", "1"]),
  body("speaker_img_url").exists().isURL(),

  body("symposium_videos").optional().isArray(),
  body("symposium_videos.*.id").optional().isInt(),
  body("symposium_videos.*.heading").exists().isString().isLength({ max: 512 }),
  body("symposium_videos.*.sub_heading")
    .exists()
    .isString()
    .isLength({ max: 256 }),
  body("symposium_videos.*.poster_url")
    .if(body("symposium_videos").exists())
    .isURL(),
  body("symposium_videos.*.video_url")
    .if(body("symposium_videos").exists())
    .isURL(),
  body("symposium_videos.*.video_link_id")
    .if(body("symposium_videos").exists())
    .isInt(),
  body("symposium_videos.*.show_rating")
    .if(body("symposium_videos").exists())
    .isIn(["Yes", "No", "0", "1"]),
  body("symposium_videos.*.video_duration")
    .optional()
    .isString()
    .isLength({ max: 256 }),

  body("symposium_materials").optional().isArray(),
  body("symposium_materials.*.id").optional().isInt(),
  body("symposium_materials.*.file_id").exists(),
  body("symposium_materials.*.cover_image")
    .if(body("symposium_materials").exists())
    .isURL(),
  body("symposium_materials.*.title")
    .if(body("symposium_materials").exists())
    .isString()
    .isLength({ max: 512 }),
  body("symposium_materials.*.enable_download")
    .if(body("symposium_materials").exists())
    .isIn(["Yes", "No", "0", "1"]),
];
