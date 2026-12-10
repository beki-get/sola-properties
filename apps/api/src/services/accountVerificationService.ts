import type { PoolClient } from "pg";
import { pool } from "../config/database";
import {
  submitAccountVerificationSchema,
  MAX_VERIFICATION_SUBMISSIONS,
} from "../schemas/accountVerificationSchema";
import {
  countVerificationSubmissions,
  createVerificationRequest,
  findApplicantForUpdate,
  findVerificationHistory,
  setApplicantPending,
  findPendingVerificationRequests,
  findVerificationRequestById,
  findVerificationRequestForUpdate,
  findVerificationDocumentById,
  updateApplicantAccountStatus,
  updateVerificationDecision,
  type AccountVerificationRequest,
} from "../queries/accountVerificationQueries";

import { randomUUID } from "node:crypto";
import {
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3, verificationBucket } from "../config/s3Client";

import { writeAuditLog } from "../utils/auditLog";
import { notifyUser } from "./notificationService";
import { logger } from "../utils/logger";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class AccountVerificationError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "AccountVerificationError";
  }
}

export async function submitVerificationRequest(
  userId: string,
  input: unknown,
  files: Express.Multer.File[] = [],
): Promise<AccountVerificationRequest> {
  const parsed = submitAccountVerificationSchema.safeParse(input);

  if (!parsed.success) {
    throw new AccountVerificationError(
      "Invalid verification application data",
      "VALIDATION_ERROR",
      400,
    );
  }

  let client: PoolClient | undefined;
  const uploadedKeys: string[] = [];

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    // Serialize submissions for this user to enforce the limit safely.
    const applicant = await findApplicantForUpdate(userId, client);

    if (!applicant) {
      throw new AccountVerificationError(
        "User account not found",
        "USER_NOT_FOUND",
        404,
      );
    }

    if (applicant.role !== "agent" && applicant.role !== "developer") {
      throw new AccountVerificationError(
        "Only agents and developers can submit verification applications",
        "ROLE_NOT_ELIGIBLE",
        403,
      );
    }

    if (!applicant.email_verified_at) {
      throw new AccountVerificationError(
        "Verify your email before submitting an application",
        "EMAIL_NOT_VERIFIED",
        403,
      );
    }

    if (applicant.status === "approved") {
      throw new AccountVerificationError(
        "Your account is already approved",
        "ACCOUNT_ALREADY_APPROVED",
        409,
      );
    }

    if (
      applicant.status === "suspended" ||
      applicant.status === "deactivated"
    ) {
      throw new AccountVerificationError(
        "This account cannot submit a verification application",
        "ACCOUNT_INACTIVE",
        403,
      );
    }

    const submissionCount = await countVerificationSubmissions(userId, client);

    if (submissionCount >= MAX_VERIFICATION_SUBMISSIONS) {
      throw new AccountVerificationError(
        "You have reached the maximum number of verification submissions. Contact an administrator for assistance.",
        "SUBMISSION_LIMIT_REACHED",
        409,
      );
    }

    // A unique-index violation is translated below if an open
    // request already exists.
    const request = await createVerificationRequest(
      userId,
      applicant.role,
      parsed.data,
      client,
    );

    const extensions: Record<string, string> = {
      "application/pdf": "pdf",
      "image/jpeg": "jpg",
      "image/png": "png",
    };

    for (const file of files) {
      const extension = extensions[file.mimetype];

      if (!extension) {
        throw new AccountVerificationError(
          "Only PDF, JPEG, and PNG documents are allowed",
          "INVALID_DOCUMENT_TYPE",
          400,
        );
      }

      const storageKey = `${request.id}/${randomUUID()}.${extension}`;

      await s3.send(
        new PutObjectCommand({
          Bucket: verificationBucket,
          Key: storageKey,
          Body: file.buffer,
          ContentType: file.mimetype,
        }),
      );

      uploadedKeys.push(storageKey);

      await client.query(
        `INSERT INTO verification_documents (
       verification_request_id,
       original_filename,
       storage_key,
       mime_type,
       file_size
     )
     VALUES ($1, $2, $3, $4, $5)`,
        [request.id, file.originalname, storageKey, file.mimetype, file.size],
      );
    }

    // A rejected applicant returns to pending when resubmitting.
    await setApplicantPending(userId, client);

    //records both first-time submissions and resubmissions in the audit log
    await writeAuditLog(client, {
      actorId: userId,
      action: "account_verification.submitted",
      entityType: "account_verification_request",
      entityId: request.id,
      newValues: {
        applicant_role: applicant.role,
        status: "pending",
      },
    });

    await client.query("COMMIT");
    return request;
  } catch (error: unknown) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Preserve the original error.
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AccountVerificationError(
        "You already have a pending verification application",
        "APPLICATION_ALREADY_PENDING",
        409,
      );
    }

    await Promise.allSettled(
      uploadedKeys.map((key) =>
        s3.send(
          new DeleteObjectCommand({
            Bucket: verificationBucket,
            Key: key,
          }),
        ),
      ),
    );

    throw error;
  } finally {
    client?.release();
  }
}

//get the verification history for the currently authenticated user
export async function getMyVerificationHistory(
  userId: string,
): Promise<AccountVerificationRequest[]> {
  return findVerificationHistory(userId);
}

//get the pending verification requests for admin review with pagination
export async function listPendingVerificationRequests(
  page: number,
  pageSize: number,
) {
  const limit = Math.min(Math.max(pageSize, 1), 100);
  const currentPage = Math.max(page, 1);
  const offset = (currentPage - 1) * limit;

  const result = await findPendingVerificationRequests(limit, offset);

  return {
    ...result,
    page: currentPage,
    pageSize: limit,
    totalPages: Math.ceil(result.total / limit),
  };
}

//get a specific verification request by ID for admin review
export async function getVerificationRequestForAdmin(requestId: string) {
  if (!UUID_PATTERN.test(requestId)) {
    throw new AccountVerificationError(
      "Invalid verification request ID",
      "INVALID_REQUEST_ID",
      400,
    );
  }

  const request = await findVerificationRequestById(requestId);

  if (!request) {
    throw new AccountVerificationError(
      "Verification request not found",
      "REQUEST_NOT_FOUND",
      404,
    );
  }

  return request;
}

//decide a verification request for approval or rejection by an admin
export async function decideVerificationRequest(
  adminId: string,
  requestId: string,
  decision: "approved" | "rejected",
  reason?: string,
): Promise<AccountVerificationRequest> {
  if (!UUID_PATTERN.test(requestId)) {
    throw new AccountVerificationError(
      "Invalid verification request ID",
      "INVALID_REQUEST_ID",
      400,
    );
  }

  const rejectionReason = reason?.trim() || null;

  if (decision === "rejected" && !rejectionReason) {
    throw new AccountVerificationError(
      "A rejection reason is required",
      "REJECTION_REASON_REQUIRED",
      400,
    );
  }

  if (rejectionReason && rejectionReason.length > 2000) {
    throw new AccountVerificationError(
      "Rejection reason must not exceed 2000 characters",
      "INVALID_REJECTION_REASON",
      400,
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const request = await findVerificationRequestForUpdate(requestId, client);

    if (!request) {
      throw new AccountVerificationError(
        "Verification request not found",
        "REQUEST_NOT_FOUND",
        404,
      );
    }

    if (request.status !== "pending") {
      throw new AccountVerificationError(
        "This verification request has already been decided",
        "REQUEST_ALREADY_DECIDED",
        409,
      );
    }

    // Lock the applicant and ensure the decision won't reactivate
    // an account that has been suspended or deactivated.
    const applicant = await findApplicantForUpdate(request.user_id, client);

    if (!applicant) {
      throw new AccountVerificationError(
        "Applicant account not found",
        "USER_NOT_FOUND",
        404,
      );
    }

    if (
      applicant.role !== request.applicant_role ||
      applicant.status !== "pending" ||
      !applicant.email_verified_at
    ) {
      throw new AccountVerificationError(
        "The applicant's account is not eligible for this decision",
        "APPLICANT_STATE_CONFLICT",
        409,
      );
    }

    const updatedRequest = await updateVerificationDecision(
      requestId,
      adminId,
      decision,
      decision === "rejected" ? rejectionReason : null,
      client,
    );

    const accountUpdated = await updateApplicantAccountStatus(
      request.user_id,
      decision,
      client,
    );

    if (!accountUpdated) {
      throw new AccountVerificationError(
        "Applicant account changed during the decision",
        "APPLICANT_STATE_CONFLICT",
        409,
      );
    }

    await writeAuditLog(client, {
      actorId: adminId,
      action: `account_verification.${decision}`,
      entityType: "account_verification_request",
      entityId: requestId,
      oldValues: {
        request_status: request.status,
        account_status: applicant.status,
      },
      newValues: {
        request_status: decision,
        account_status: decision,
        rejection_reason: decision === "rejected" ? rejectionReason : null,
      },
    });

    await client.query("COMMIT");

    // Notify the applicant only after the decision commits.
    try {
      await notifyUser({
        recipientId: request.user_id,
        type:
          decision === "approved"
            ? "account_verification_approved"
            : "account_verification_rejected",
        title:
          decision === "approved"
            ? "Account verification approved"
            : "Account verification rejected",
        message:
          decision === "approved"
            ? "Your account verification has been approved."
            : `Your account verification was rejected. Reason: ${rejectionReason}`,
        entityType: "account_verification_request",
        entityId: requestId,
      });
    } catch (error) {
      logger.error(
        { err: error, requestId, decision },
        "Failed to create account verification notification",
      );
    }

    return updatedRequest;
  } catch (error: unknown) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original error.
    }

    throw error;
  } finally {
    client.release();
  }
}

export async function getVerificationDocumentDownloadUrl(input: {
  requestId: string;
  documentId: string;
  actorId: string;
  actorRole: string;
}) {
  if (
    !UUID_PATTERN.test(input.requestId) ||
    !UUID_PATTERN.test(input.documentId)
  ) {
    throw new AccountVerificationError(
      "Invalid verification request or document ID",
      "INVALID_DOCUMENT_ID",
      400,
    );
  }

  const doc = await findVerificationDocumentById(
    input.requestId,
    input.documentId,
  );

  if (!doc) {
    throw new AccountVerificationError(
      "Verification document not found",
      "DOCUMENT_NOT_FOUND",
      404,
    );
  }

  if (input.actorRole !== "admin" && doc.user_id !== input.actorId) {
    throw new AccountVerificationError(
      "You do not have permission to access this document",
      "DOCUMENT_ACCESS_DENIED",
      403,
    );
  }

  if (!verificationBucket) {
    throw new AccountVerificationError(
      "Verification document storage is not configured",
      "STORAGE_NOT_CONFIGURED",
      503,
    );
  }

  const url = await getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: verificationBucket,
      Key: doc.storage_key,
    }),
    { expiresIn: 300 },
  );

  return {
    url,
    document: {
      id: doc.id,
      verification_request_id: doc.verification_request_id,
      original_filename: doc.original_filename,
      mime_type: doc.mime_type,
      file_size: doc.file_size,
    },
  };
}
