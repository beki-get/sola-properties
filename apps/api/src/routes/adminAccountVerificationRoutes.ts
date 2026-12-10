
import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { authorizeRoles } from "../middlewares/authorizeRoles";
import { requireApprovedAccount } from "../middlewares/requireApprovedAccount";
import {
  decideRequest,
  getRequestDetails,
  getRequestDocumentUrl,
  listPendingRequests,
} from "../controllers/adminAccountVerificationController";

const router = Router();

router.use(authenticate, requireApprovedAccount, authorizeRoles("admin"));

router.get("/", listPendingRequests);
router.get("/:requestId", getRequestDetails);
router.get("/:requestId/documents/:docId/url", getRequestDocumentUrl);
router.patch("/:requestId/decision", decideRequest);

export default router;
