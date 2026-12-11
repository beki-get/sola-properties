import {
  createProperty as insertProperty,
  listMyProperties as queryMyProperties,
  getMyProperty as queryMyProperty,
  updateMyProperty as queryUpdateMyProperty,
  changeMyPropertyStatus as queryChangePropertyStatus,
  listPublicProperties as queryPublicProperties,
  getPublicProperty as queryPublicProperty,
  comparePublicProperties as queryCompareProperties,
  listRecommendedProperties as queryRecommendedProperties,
  getAdminPendingProperties as queryAdminPendingProperties,
  getAdminPendingProperty as queryAdminPendingProperty,
  decideAdminProperty as queryDecideAdminProperty,
  getMyPropertyHistory as queryGetMyPropertyHistory,
  updateMyPropertyPricing,
  getAdminProperties,
  getAdminPropertiesForExport,
} from "../queries/propertyQueries";
import type {
  CreatePropertyInput,
  UpdatePropertyInput,
  PropertyListQuery,
  PublicPropertyListQuery,
  AdminPendingPropertyListQuery,
  AdminPropertyDecisionInput,
  AdminPropertyListQuery,
} from "../schemas/propertySchemas";

import { notifyMany } from "./notificationService";
import { logger } from "../utils/logger";
import { getPropertyFavoriteBuyerIds } from "../queries/favoriteQueries";
import { generateCsv } from "../utils/csv";

import {
  DeleteObjectCommand,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { basename } from "node:path";
import { s3 } from "../config/s3Client";
import type { NewPropertyImage } from "../queries/propertyQueries";
import {
  insertPropertyImages,
  listPropertyImages,
  listPublicPropertyImages,
  setPrimaryPropertyImageMetadata,
  deletePropertyImageMetadata,
} from "../queries/propertyQueries";

type PropertyOwnerRole = "agent" | "developer";

export async function createProperty(
  ownerId: string,
  role: PropertyOwnerRole,
  input: CreatePropertyInput,
) {
  return insertProperty(ownerId, role, input);
}

export async function getMyProperties(
  ownerId: string,
  query: PropertyListQuery,
) {
  const result = await queryMyProperties(ownerId, query);
  return {
    ...result,
    items: await attachSignedPrimaryImages(result.items),
  };
}

export async function getMyProperty(ownerId: string, propertyId: string) {
  return queryMyProperty(ownerId, propertyId);
}

export async function updateProperty(
  ownerId: string,
  role: PropertyOwnerRole,
  propertyId: string,
  input: UpdatePropertyInput,
) {
  return queryUpdateMyProperty(ownerId, role, propertyId, input);
}

export async function updatePropertyStatus(
  ownerId: string,
  propertyId: string,
  status: "inactive" | "sold",
) {
  const property = await queryChangePropertyStatus(ownerId, propertyId, status);

  try {
    const recipientIds = await getPropertyFavoriteBuyerIds(propertyId);

    if (recipientIds.length > 0) {
      await notifyMany({
        recipientIds,
        type: "property_status_changed",
        title: "Property availability updated",
        message: `A property you favorited is now ${status}.`,
        entityType: "property",
        entityId: propertyId,
      });
    }
  } catch (error) {
    logger.error(
      { err: error, propertyId },
      "Failed to notify property followers",
    );
  }

  return property;
}
const propertyImagesBucket = process.env.NEON_PROPERTY_IMAGES_BUCKET;

function requirePropertyImagesBucket(): string {
  if (!propertyImagesBucket) {
    throw new Error("NEON_PROPERTY_IMAGES_BUCKET is not configured");
  }

  return propertyImagesBucket;
}

const extensionByMime = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
} as const;

type UploadedImage = {
  buffer: Buffer;
  originalname: string;
  mimetype: "image/jpeg" | "image/png" | "image/webp";
  size: number;
};

async function deleteUploadedObjects(keys: string[]) {
  const bucket = requirePropertyImagesBucket();

  const results = await Promise.allSettled(
    keys.map((Key) =>
      s3.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key,
        }),
      ),
    ),
  );

  const failed = results.filter((result) => result.status === "rejected");

  if (failed.length > 0) {
    console.error(
      `Failed to clean up ${failed.length} property image object(s)`,
    );
  }
}

export async function signPrimaryImageUrl(
  rawKey: string | null | undefined,
): Promise<string | null> {
  if (!rawKey) return null;
  if (/^https?:\/\//i.test(rawKey)) return rawKey;
  if (!propertyImagesBucket) return null;

  try {
    return await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: propertyImagesBucket,
        Key: rawKey,
      }),
      { expiresIn: 3600 },
    );
  } catch {
    return null;
  }
}

async function attachSignedPrimaryImage<
  T extends { primary_image_url?: string | null },
>(property: T): Promise<T> {
  return {
    ...property,
    primary_image_url: await signPrimaryImageUrl(property.primary_image_url),
  };
}

async function attachSignedPrimaryImages<
  T extends { primary_image_url?: string | null },
>(properties: T[]): Promise<T[]> {
  return Promise.all(properties.map(attachSignedPrimaryImage));
}

async function signPropertyImage<T extends { storage_key: string }>(image: T) {
  const bucket = requirePropertyImagesBucket();

  const url = await getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: bucket,
      Key: image.storage_key,
    }),
    { expiresIn: 3600 },
  );

  // Never expose the private storage key to API clients.
  const { storage_key: _storageKey, ...metadata } = image;
  return { ...metadata, url };
}

export async function uploadPropertyImages(
  ownerId: string,
  propertyId: string,
  files: UploadedImage[],
) {
  const bucket = requirePropertyImagesBucket();
  const uploadedKeys: string[] = [];
  const metadata: NewPropertyImage[] = [];

  try {
    for (const file of files) {
      const extension = extensionByMime[file.mimetype];
      const key = `${propertyId}/${randomUUID()}${extension}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      uploadedKeys.push(key);

      metadata.push({
        storageKey: key,
        originalFilename: basename(file.originalname).slice(0, 255),
        mimeType: file.mimetype,
        fileSize: file.size,
      });
    }

    const images = await insertPropertyImages(ownerId, propertyId, metadata);

    return await Promise.all(images.map(signPropertyImage));
  } catch (error) {
    await deleteUploadedObjects(uploadedKeys);
    throw error;
  }
}

export async function getPropertyImages(
  propertyId: string,
  viewerId?: string,
) {
  const images = await listPublicPropertyImages(propertyId, viewerId);
  if (!propertyImagesBucket) {
    return images.map(({ storage_key: _storageKey, ...metadata }) => ({
      ...metadata,
      url: /^https?:\/\//i.test(_storageKey) ? _storageKey : null,
    }));
  }
  return Promise.all(images.map(signPropertyImage));
}

export async function setPrimaryPropertyImage(
  ownerId: string,
  propertyId: string,
  imageId: string,
) {
  const images = await setPrimaryPropertyImageMetadata(
    ownerId,
    propertyId,
    imageId,
  );
  if (!propertyImagesBucket) {
    return images.map(({ storage_key: _storageKey, ...metadata }) => ({
      ...metadata,
      url: /^https?:\/\//i.test(_storageKey) ? _storageKey : null,
    }));
  }
  return Promise.all(images.map(signPropertyImage));
}

export async function deletePropertyImage(
  ownerId: string,
  propertyId: string,
  imageId: string,
) {
  // Delete metadata transactionally first. If object deletion fails,
  // the API can report that cleanup needs attention without exposing
  // a database record pointing to a deleted object.
  const image = await deletePropertyImageMetadata(ownerId, propertyId, imageId);

  try {
    await s3.send(
      new DeleteObjectCommand({
        Bucket: requirePropertyImagesBucket(),
        Key: image.storage_key,
      }),
    );

    return { deleted: true, cleanupPending: false };
  } catch (error) {
    console.error("Property image object cleanup failed", {
      propertyId,
      imageId,
      error,
    });

    return { deleted: true, cleanupPending: true };
  }
}

export async function listPublicProperties(query: PublicPropertyListQuery) {
  const result = await queryPublicProperties(query);
  return {
    ...result,
    items: await attachSignedPrimaryImages(result.items),
  };
}

export async function getPublicProperty(propertyId: string) {
  const property = await queryPublicProperty(propertyId);
  return property ? attachSignedPrimaryImage(property) : null;
}

export async function comparePublicProperties(ids: string[]) {
  const properties = await queryCompareProperties(ids);
  return attachSignedPrimaryImages(properties);
}

export async function listRecommendedProperties(userId: string) {
  const properties = await queryRecommendedProperties(userId);
  return attachSignedPrimaryImages(properties);
}

//admin functions for property approval
export async function getAdminPendingProperties(
  query: AdminPendingPropertyListQuery,
) {
  return queryAdminPendingProperties(query);
}

//get all properties for admin
export async function listAdminProperties(query: AdminPropertyListQuery) {
  return getAdminProperties(query);
}

//export property data for admin
export async function exportAdminProperties(query: AdminPropertyListQuery) {
  const properties = await getAdminPropertiesForExport(query);

  const headers = [
    "Property ID",
    "Owner ID",
    "Project ID",
    "Title",
    "Description",
    "Category",
    "Location",
    "Size (sqm)",
    "Bedrooms",
    "Bathrooms",
    "Features",
    "Price",
    "Payment Plan",
    "Status",
    "Created At",
    "Updated At",
  ];

  const rows = properties.map((property) => [
    property.id,
    property.owner_id,
    property.project_id,
    property.title,
    property.description,
    property.category_name,
    property.location_name,
    property.size_sqm,
    property.bedrooms,
    property.bathrooms,
    property.features?.join("; "),
    property.price,
    property.payment_plan,
    property.status,
    property.created_at.toISOString(),
    property.updated_at.toISOString(),
  ]);

  return generateCsv(headers, rows);
}

export async function getAdminPendingProperty(propertyId: string) {
  return queryAdminPendingProperty(propertyId);
}

export async function decideAdminProperty(
  propertyId: string,
  adminId: string,
  input: AdminPropertyDecisionInput,
) {
  return queryDecideAdminProperty(propertyId, adminId, input);
}

//property history
export async function getMyPropertyHistoryService(
  ownerId: string,
  propertyId: string,
) {
  return queryGetMyPropertyHistory(ownerId, propertyId);
}

//
export async function updatePropertyPricing(
  ownerId: string,
  propertyId: string,
  input: { price: number },
) {
  const { property, previousPrice } = await updateMyPropertyPricing(
    ownerId,
    propertyId,
    input,
  );

  const priceDecreased =
    previousPrice !== null && Number(property.price) < Number(previousPrice);

  if (priceDecreased) {
    try {
      const recipientIds = await getPropertyFavoriteBuyerIds(propertyId);

      if (recipientIds.length > 0) {
        await notifyMany({
          recipientIds,
          type: "property_price_decreased",
          title: "Property price reduced",
          message: "A property you favorited has had its price reduced.",
          entityType: "property",
          entityId: propertyId,
        });
      }
    } catch (error) {
      logger.error(
        { err: error, propertyId },
        "Failed to create property price decrease notifications",
      );
    }
  }

  return property;
}
