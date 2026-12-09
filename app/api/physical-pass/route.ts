import { Prisma } from "@prisma/client";
import { requireStaffAuth } from "@/lib/auth";
import { maskBookingPhone } from "@/lib/bookingUtils";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import { prisma } from "@/lib/prisma";
import { validatePhysicalPassInput } from "@/lib/validators/bookingValidator";

export const POST = withApiHandler(async (req) => {
  const admin = await requireStaffAuth(["ADMIN"]);
  const body = await parseJsonBody(req);
  const { bookingCode, physicalPassCode } = validatePhysicalPassInput(body);

  const updatedBooking = await prisma.$transaction(
    async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { bookingCode },
        include: { items: true },
      });

      if (!booking) {
        throw AppError.notFound(
          API_MESSAGES.BOOKING_NOT_FOUND,
          ERROR_CODES.BOOKING_NOT_FOUND
        );
      }

      if (booking.items.length === 0) {
        throw AppError.unprocessable(
          "Cannot bind a physical pass to a Dandiya-Only order (no entry pass included).",
          ERROR_CODES.VALIDATION_ERROR
        );
      }

      if (booking.physicalPassCode || booking.isDigitalQrRevoked) {
        throw AppError.conflict(
          `${API_MESSAGES.PHYSICAL_PASS_ALREADY_ISSUED} (${booking.physicalPassCode ?? "Revoked"})`,
          ERROR_CODES.PHYSICAL_PASS_ALREADY_ISSUED,
          { physicalPassCode: booking.physicalPassCode }
        );
      }

      const existingCard = await tx.booking.findUnique({
        where: { physicalPassCode },
        select: { id: true, bookingCode: true },
      });

      if (existingCard) {
        throw AppError.conflict(
          API_MESSAGES.PHYSICAL_PASS_CODE_IN_USE,
          ERROR_CODES.PHYSICAL_PASS_CODE_IN_USE,
          { assignedToBooking: existingCard.bookingCode }
        );
      }

      return tx.booking.update({
        where: { id: booking.id },
        data: {
          physicalPassCode,
          isDigitalQrRevoked: true,
          physicalIssuedAt: new Date(),
          physicalIssuedById: admin.userId,
        },
        include: { items: true },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  return ApiResponse.success(
    { booking: maskBookingPhone(updatedBooking) },
    { message: API_MESSAGES.PHYSICAL_PASS_BOUND }
  );
});
