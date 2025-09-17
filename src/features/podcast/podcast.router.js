import { Router } from "express";

import * as podcastController from "./podcast.controller.js";
import { podcastValidation } from "./podcast.validation.js";
const router = Router();

router
  .post(
    "/create-update-podcast",
    podcastValidation,
    podcastController.createOrUpdatePodcast
  )
  .put(
    "/create-update-podcast/:id",
    podcastValidation,
    podcastController.createOrUpdatePodcast
  );

router.delete("/delete-podcast/:id", podcastController.deletePodcast);


export default router;
