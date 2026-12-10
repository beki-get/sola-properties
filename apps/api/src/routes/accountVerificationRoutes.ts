
import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import {
  getMyVerificationRequests,
  getMyVerificationDocumentUrl,
  submitVerification,
} from "../controllers/accountVerificationController";
import { uploadVerificationDocuments } from "../middlewares/documentVerification";

const router = Router();

router.use(authenticate);

router.post("/", uploadVerificationDocuments, submitVerification);
router.get("/me", getMyVerificationRequests);
router.get(
  "/:requestId/documents/:docId/url",
  getMyVerificationDocumentUrl,
);

export default router;
