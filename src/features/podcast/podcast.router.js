import { Router } from "express";

import * as podcastController from "./podcast.controller.js";
import { podcastValidation } from "./podcast.validation.js";
const router = Router();

router
  .post(
    "/create-update-podcast",
    podcastValidation,
    podcastController.createUpdatePodcast
  )
  .put(
    "/create-update-podcast/:id",
    podcastValidation,
    podcastController.createUpdatePodcast
  );

router.delete("/delete-podcast/:id", podcastController.destroyPodcast);


export default router;
