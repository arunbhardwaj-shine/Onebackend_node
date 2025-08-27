import express from 'express';
import { getIrtCount,getAllIrtCount,trainingCompletion,siteRegistration,siteRegistrationList,trainingCompletionDown,trainingCompletionCronController } from "../rnd/controller.js";


const router = express.Router();

router.get("/irt-count-by-category/:created_by", getIrtCount); // DONE
router.get("/irt-count-all/:created_by", getAllIrtCount); // DONE
router.get("/v2/find-irt-count/:created_by", getAllIrtCount); // DONE
router.post("/v2/training-completion/:created_by", trainingCompletion); // DONE
router.post("/v2/training-completion-cron/:created_by", trainingCompletionCronController); // DONE
router.post('/v2/training-completion-dropdown/:created_by', trainingCompletionDown);// DONE
router.get("/v2/site-registration/:created_by", siteRegistration); //DONE
router.post("/v2/site-registration-sort/:created_by", siteRegistration); //DONE
router.post("/v2/site-registration-list/:created_by", siteRegistrationList); // DONE


export default router;