import { requireStaffAuth } from "@/lib/auth";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import { getFestivalPricing } from "@/lib/festivalService";
import { prisma } from "@/lib/prisma";

const PRICING_LABELS: Record<string, string> = {
  DAY_ADULT: "Day Pass — Adult (12+)",
  DAY_CHILD: "Day Pass — Child (5–11)",
  ALL_DAYS_ADULT: "All-Days Pass — Adult (12+)",
  ALL_DAYS_CHILD: "All-Days Pass — Child (5–11)",
  FAMILY_PASS: "Family Pass (2 Adults + 2 Children)",
  UNDER_5: "Kids Under 5 (Free)",
  DANDIYA_STICK: "Dandiya Sticks (per pair)",
};

export const GET = withApiHandler(async () => {
  await requireStaffAuth(["ADMIN"]);
  const pricing = await getFestivalPricing();
  return ApiResponse.success(pricing);
});

export const PUT = withApiHandler(async (req) => {
  await requireStaffAuth(["ADMIN"]);
  const body = await parseJsonBody(req);

  const passesInput =
    body.passes && typeof body.passes === "object" && !Array.isArray(body.passes)
      ? (body.passes as Record<string, unknown>)
      : {};

  const updates: { key: string; label: string; price: number }[] = [];

  for (const key of [
    "DAY_ADULT",
    "DAY_CHILD",
    "ALL_DAYS_ADULT",
    "ALL_DAYS_CHILD",
    "FAMILY_PASS",
    "UNDER_5",
  ]) {
    if (key in passesInput) {
      const val = passesInput[key];
      if (typeof val !== "number" || !Number.isInteger(val) || val < 0 || val > 10000) {
        throw AppError.badRequest(
          `Price for ${key} must be an integer between 0 and 10000.`,
          ERROR_CODES.VALIDATION_ERROR
        );
      }
      updates.push({
        key,
        label: PRICING_LABELS[key],
        price: val,
      });
    }
  }

  if (body.dandiyaStickPerPair !== undefined) {
    const val = body.dandiyaStickPerPair;
    if (typeof val !== "number" || !Number.isInteger(val) || val < 0 || val > 10000) {
      throw AppError.badRequest(
        "Price for DANDIYA_STICK must be an integer between 0 and 10000.",
        ERROR_CODES.VALIDATION_ERROR
      );
    }
    updates.push({
      key: "DANDIYA_STICK",
      label: PRICING_LABELS.DANDIYA_STICK,
      price: val,
    });
  }

  if (updates.length === 0) {
    throw AppError.badRequest(
      "No valid pricing fields were provided.",
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  await prisma.$transaction(
    updates.map((u) =>
      prisma.passPricing.upsert({
        where: { key: u.key },
        update: { price: u.price, label: u.label },
        create: u,
      })
    )
  );

  const pricing = await getFestivalPricing();
  return ApiResponse.success(pricing, {
    message: API_MESSAGES.PRICING_UPDATED,
  });
});
