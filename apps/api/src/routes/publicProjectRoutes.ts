import { Router } from "express";
import {
  getPublicProjectController,
  getPublicProjectsController,
} from "../controllers/projectController";

const router = Router();

router.get("/", getPublicProjectsController);
router.get("/:projectid", getPublicProjectController);

export default router;
