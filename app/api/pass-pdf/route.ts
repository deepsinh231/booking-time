import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import { extractScannedIdentifier, normalizeCode } from "@/lib/idGenerator";
import { sendBookingPassEmail } from "@/lib/mailer";
import { generateBookingPdfBuffer } from "@/lib/pdfGenerator";
import { prisma } from "@/lib/prisma";
import { validateSendPassPdfInput } from "@/lib/validators/bookingValidator";

async function findBookingByCodeOrToken(rawCode: string) {
  const identifier = extractScannedIdentifier(rawCode);
  if (!identifier) {
    throw AppError.badRequest(
      "Booking code or QR token is required.",
      ERROR_CODES.BAD_REQUEST
    );
  }

  const upper = normalizeCode(identifier);
  const booking = await prisma.booking.findFirst({
    where: {
      OR: [
        { bookingCode: upper },
        { physicalPassCode: upper },
        { qrToken: identifier },
      ],
    },
    include: { items: true },
  });

  if (!booking) {
    throw AppError.notFound(
      API_MESSAGES.BOOKING_NOT_FOUND,
      ERROR_CODES.BOOKING_NOT_FOUND
    );
  }

  return booking;
}

export const GET = withApiHandler(async (req) => {
  const code = req.nextUrl.searchParams.get("code") ?? "";
  const booking = await findBookingByCodeOrToken(code);
  const pdfBuffer = await generateBookingPdfBuffer(booking);

  return ApiResponse.binary(pdfBuffer, {
    contentType: "application/pdf",
    filename: `${booking.bookingCode}.pdf`,
    disposition: "attachment",
  });
});

export const POST = withApiHandler(async (req) => {
  const body = await parseJsonBody(req);
  const { code, email } = validateSendPassPdfInput(body);

  const booking = await findBookingByCodeOrToken(code);

  if (booking.emailSentAt) {
    throw AppError.conflict(
      "Pass email has already been sent for this booking (one-time limit).",
      ERROR_CODES.MAIL_SEND_FAILED
    );
  }

  const pdfBuffer = await generateBookingPdfBuffer(booking);

  await sendBookingPassEmail({
    to: email,
    booking,
    pdfBuffer,
  });

  const emailSentAt = new Date();
  await prisma.booking.update({
    where: { id: booking.id },
    data: {
      emailSentAt,
      payerEmail: booking.payerEmail ?? email,
    },
  });

  return ApiResponse.success(
    {
      bookingCode: booking.bookingCode,
      email,
      emailSentAt: emailSentAt.toISOString(),
    },
    { message: API_MESSAGES.PDF_EMAIL_SENT }
  );
});
