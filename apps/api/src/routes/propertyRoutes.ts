import { Router } from "express";
import {
  createPropertyController,
  getMyPropertiesController,
  getMyPropertyController,
  updatePropertyController,
  updatePropertyStatusController,
  uploadPropertyImagesController,
  getPropertyImagesController,
  setPrimaryPropertyImageController,
  deletePropertyImageController,
  listPublicPropertiesController,
  getPublicPropertyController,
  comparePropertiesController,
  recommendedPropertiesController,
  getMyPropertyHistoryController,
  updatePropertyPricingController,
} from "../controllers/propertyController";
import {
  listPropertyCategoriesController,
  listPropertyLocationsController,
} from "../controllers/propertyLookupController";

import {
  authenticate,
  optionalAuthenticate,
} from "../middlewares/authenticate";
import { authorizeRoles } from "../middlewares/authorizeRoles";
import { requireApprovedAccount } from "../middlewares/requireApprovedAccount";
import { uploadPropertyImages } from "../middlewares/propertyImages";

const router = Router();
// Public property routes
router.get(
  "/categories",
  optionalAuthenticate,
  listPropertyCategoriesController,
);
router.get(
  "/locations",
  optionalAuthenticate,
  listPropertyLocationsController,
);
router.get("/", listPublicPropertiesController);
router.get("/compare", comparePropertiesController);
router.get(
  "/recommended",
  authenticate,
  authorizeRoles("buyer"),
  requireApprovedAccount,
  recommendedPropertiesController,
);
//get my all properties private route
router.get(
  "/me",
  authenticate,
  authorizeRoles("agent", "developer"),
  requireApprovedAccount,
  getMyPropertiesController,
);

router.get(
  "/:propertyId/images",
  optionalAuthenticate,
  getPropertyImagesController,
);

// Public property route
router.get("/:propertyId", getPublicPropertyController);

router.use(
  authenticate,
  authorizeRoles("agent", "developer"),
  requireApprovedAccount,
);

// Private property routes
router.post("/", createPropertyController); //create property

router.post(
  "/:propertyId/images",
  uploadPropertyImages,
  uploadPropertyImagesController,
); //create property images

router.patch(
  "/:propertyId/images/:imageId/primary",
  setPrimaryPropertyImageController,
);

router.delete("/:propertyId/images/:imageId", deletePropertyImageController); //delete property image

router.get("/me/:propertyId", getMyPropertyController); //get property by id
router.patch("/:propertyId", updatePropertyController); //update property
router.patch("/:propertyId/pricing", updatePropertyPricingController); //update property pricing
router.patch("/:propertyId/status", updatePropertyStatusController); //update property status
router.get("/:propertyId/history", getMyPropertyHistoryController); //get owner property history

export default router;
