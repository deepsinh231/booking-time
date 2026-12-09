import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { maskBookingPhone } from "@/lib/bookingUtils";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { withApiHandler } from "@/lib/core/withApiHandler";
import { extractScannedIdentifier, normalizeCode } from "@/lib/idGenerator";
import { prisma } from "@/lib/prisma";

export const GET = withApiHandler(
  async (_req, context: { params: Promise<{ code: string }> }) => {
    const { code } = await context.params;
    const rawIdentifier = extractScannedIdentifier(decodeURIComponent(code));

    if (!rawIdentifier) {
      throw AppError.badRequest(
        "Booking code, physical pass code, token, or phone is required.",
        ERROR_CODES.BAD_REQUEST
      );
    }

    const upperCode = normalizeCode(rawIdentifier);

    const booking = await prisma.booking.findFirst({
      where: {
        OR: [
          { bookingCode: upperCode },
          { physicalPassCode: upperCode },
          { qrToken: rawIdentifier },
          { payerPhone: rawIdentifier },
        ],
      },
      include: {
        items: true,
        checkInLogs: {
          orderBy: { scannedAt: "desc" },
          include: {
            gate: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!booking) {
      throw AppError.notFound(
        API_MESSAGES.BOOKING_NOT_FOUND,
        ERROR_CODES.BOOKING_NOT_FOUND
      );
    }

    return ApiResponse.success(
      { booking: maskBookingPhone(booking) },
      { message: API_MESSAGES.BOOKING_FOUND }
    );
  }
);
