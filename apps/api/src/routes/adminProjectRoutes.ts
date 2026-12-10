import { Router } from "express";
import {
  getAllProjectsAdminController,
  getProjectAdminController,
} from "../controllers/adminProjectController";
import { authenticate } from "../middlewares/authenticate";
import { authorizeRoles } from "../middlewares/authorizeRoles";
import { requireApprovedAccount } from "../middlewares/requireApprovedAccount";

const router = Router();

router.use(authenticate, requireApprovedAccount, authorizeRoles("admin"));

router.get("/", getAllProjectsAdminController);
router.get("/:projectid", getProjectAdminController);

export default router;