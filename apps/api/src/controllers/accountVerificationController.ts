import type { RequestHandler,Express } from "express";
import {
  AccountVerificationError,
  getMyVerificationHistory,
  getVerificationDocumentDownloadUrl,
  submitVerificationRequest,
} from "../services/accountVerificationService";

export const submitVerification: RequestHandler = async (req, res, next) => {
  try {
    if (!req.currentUser) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }
    const files = (req.files ?? []) as Express.Multer.File[];

    const request = await submitVerificationRequest(
      req.currentUser.id,
      req.body,
      files,
    );

    res.status(201).json({
      message: "Verification application submitted successfully",
      request,
    });
  } catch (error: unknown) {
    if (error instanceof AccountVerificationError) {
      res.status(error.statusCode).json({
        message: error.message,
        code: error.code,
      });
      return;
    }

    next(error);
  }
};

export const getMyVerificationRequests: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.currentUser) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const requests = await getMyVerificationHistory(req.currentUser.id);

    res.status(200).json({ requests });
  } catch (error: unknown) {
    next(error);
  }
};

export const getMyVerificationDocumentUrl: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    if (!req.currentUser) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const result = await getVerificationDocumentDownloadUrl({
      requestId: req.params.requestId!,
      documentId: req.params.docId!,
      actorId: req.currentUser.id,
      actorRole: req.currentUser.role,
    });

    res.status(200).json(result);
  } catch (error: unknown) {
    if (error instanceof AccountVerificationError) {
      res.status(error.statusCode).json({
        message: error.message,
        code: error.code,
      });
      return;
    }

    next(error);
  }
};
