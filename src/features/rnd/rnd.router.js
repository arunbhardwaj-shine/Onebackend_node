import express from 'express';
import { getIrtCount,getAllIrtCount,trainingCompletion,siteRegistration,siteRegistrationList,trainingCompletionDown,trainingCompletionCronController } from "./rnd.controller.js";


const router = express.Router();

router.get("/irt-count-by-category", getIrtCount); // DONE
router.get("/irt-count-all", getAllIrtCount); // DONE
router.get("/v2/find-irt-count", getAllIrtCount); // DONE
router.post("/v2/training-completion", trainingCompletion); // DONE
router.post("/v2/training-completion-cron", trainingCompletionCronController); // DONE
router.post('/v2/training-completion-dropdown', trainingCompletionDown);// DONE
router.get("/v2/site-registration", siteRegistration); //DONE
router.post("/v2/site-registration-sort", siteRegistration); //DONE
router.post("/v2/site-registration-list", siteRegistrationList); // DONE


export default router;