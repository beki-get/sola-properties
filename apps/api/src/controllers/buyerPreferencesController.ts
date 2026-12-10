import type { NextFunction, RequestHandler, Response } from "express";
import {
  getBuyerPreferences,
  patchBuyerPreferences,
  replaceBuyerPreferences,
} from "../services/buyerPreferencesService";
import { BuyerPreferencesError } from "../queries/buyerPreferencesQueries";
import { updateBuyerPreferencesSchema } from "../schemas/buyerPreferencesSchemas";

function handlePreferencesError(
  error: unknown,
  res: Response,
  next: NextFunction,
): void {
  if (error instanceof BuyerPreferencesError) {
    res.status(error.statusCode).json({
      message: error.message,
      code: error.code,
    });
    return;
  }

  if (
    error instanceof Error &&
    "statusCode" in error &&
    typeof (error as { statusCode?: unknown }).statusCode === "number"
  ) {
    res.status((error as { statusCode: number }).statusCode).json({
      message: error.message,
      code:
        "code" in error && typeof (error as { code?: unknown }).code === "string"
          ? (error as { code: string }).code
          : "VALIDATION_ERROR",
    });
    return;
  }

  next(error);
}

export const getMyBuyerPreferences: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const preferences = await getBuyerPreferences(req.currentUser!.id);

    res.status(200).json({ preferences });
  } catch (error) {
    next(error);
  }
};

export const putMyBuyerPreferences: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const parsed = updateBuyerPreferencesSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        message: "Invalid preferences",
        code: "VALIDATION_ERROR",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const preferences = await replaceBuyerPreferences(
      req.currentUser!.id,
      parsed.data,
    );

    res.status(200).json({ preferences });
  } catch (error) {
    handlePreferencesError(error, res, next);
  }
};

export const patchMyBuyerPreferences: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const parsed = updateBuyerPreferencesSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        message: "Invalid preferences",
        code: "VALIDATION_ERROR",
        errors: parsed.error.flatten(),
      });
      return;
    }

    const preferences = await patchBuyerPreferences(
      req.currentUser!.id,
      parsed.data,
    );

    res.status(200).json({ preferences });
  } catch (error) {
    handlePreferencesError(error, res, next);
  }
};