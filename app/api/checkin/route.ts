import { Prisma } from "@prisma/client";
import { requireStaffAuth } from "@/lib/auth";
import { computeHeadcountForDate, maskBookingPhone } from "@/lib/bookingUtils";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import { getFestivalSchedule } from "@/lib/festivalService";
import { normalizeCode } from "@/lib/idGenerator";
import { prisma } from "@/lib/prisma";
import { validateCheckInInput } from "@/lib/validators/checkinValidator";

export const POST = withApiHandler(async (req) => {
  const staff = await requireStaffAuth(["GATEKEEPER", "ADMIN"]);
  const body = await parseJsonBody(req);
  const input = validateCheckInInput(body);

  const activeGateId =
    staff.role === "GATEKEEPER" ? staff.gateId : input.gateId;

  if (!activeGateId) {
    throw AppError.badRequest(
      API_MESSAGES.CHECKIN_GATE_REQUIRED,
      ERROR_CODES.CHECKIN_GATE_REQUIRED
    );
  }

  const schedule = await getFestivalSchedule();
  const isConfiguredFestivalDate = schedule.days.some(
    (d) => d.date === input.festivalDate && d.isActive
  );
  if (!isConfiguredFestivalDate) {
    throw AppError.unprocessable(
      API_MESSAGES.CHECKIN_INVALID_DATE,
      ERROR_CODES.CHECKIN_INVALID_DATE,
      { requestedDate: input.festivalDate }
    );
  }

  const upperCode = normalizeCode(input.scannedCode);

  const txResult = await prisma.$transaction(
    async (tx) => {
      const gate = await tx.gate.findUnique({
        where: { id: activeGateId },
      });

      if (!gate || !gate.isActive) {
        throw AppError.badRequest(
          API_MESSAGES.CHECKIN_GATE_INACTIVE,
          ERROR_CODES.CHECKIN_GATE_INACTIVE
        );
      }

      const booking = await tx.booking.findFirst({
        where: {
          OR: [
            { bookingCode: upperCode },
            { physicalPassCode: upperCode },
            { qrToken: input.scannedCode },
            { payerPhone: input.scannedCode },
          ],
        },
        include: { items: true },
        orderBy: { createdAt: "desc" },
      });

      if (!booking) {
        throw AppError.notFound(
          API_MESSAGES.BOOKING_NOT_FOUND,
          ERROR_CODES.BOOKING_NOT_FOUND
        );
      }

      const matchedPhysicalCard =
        booking.physicalPassCode !== null &&
        booking.physicalPassCode === upperCode;
      const matchedDigitalQr =
        booking.bookingCode === upperCode ||
        booking.qrToken === input.scannedCode;

      if (booking.isDigitalQrRevoked && !matchedPhysicalCard && matchedDigitalQr) {
        await tx.checkInLog.create({
          data: {
            bookingId: booking.id,
            gateId: gate.id,
            gatekeeperId: staff.userId,
            scannedCode: upperCode,
            festivalDay: input.festivalDate,
            status: "REJECTED_REVOKED",
            notes: `Digital QR revoked. Physical pass: ${booking.physicalPassCode ?? "N/A"}`,
          },
        });

        return {
          ok: false as const,
          error: AppError.conflict(
            `${API_MESSAGES.CHECKIN_QR_REVOKED} Physical Pass: ${booking.physicalPassCode ?? "Issued"}`,
            ERROR_CODES.CHECKIN_QR_REVOKED,
            {
              physicalPassCode: booking.physicalPassCode,
              bookingCode: booking.bookingCode,
            }
          ),
        };
      }

      if (input.action === "HANDOVER_DANDIYA") {
        if (booking.dandiyaCount <= 0) {
          return {
            ok: false as const,
            error: AppError.badRequest(
              API_MESSAGES.CHECKIN_NO_DANDIYA_IN_BOOKING,
              ERROR_CODES.CHECKIN_NO_DANDIYA_IN_BOOKING
            ),
          };
        }

        if (booking.dandiyaGiven) {
          return {
            ok: false as const,
            error: AppError.conflict(
              API_MESSAGES.CHECKIN_DANDIYA_ALREADY_GIVEN,
              ERROR_CODES.CHECKIN_DANDIYA_ALREADY_GIVEN
            ),
          };
        }

        const updated = await tx.booking.update({
          where: { id: booking.id },
          data: { dandiyaGiven: true },
          include: {
            items: true,
            checkInLogs: {
              orderBy: { scannedAt: "desc" },
              include: { gate: { select: { id: true, name: true } } },
            },
          },
        });

        return {
          ok: true as const,
          booking: updated,
          gate,
          message: API_MESSAGES.CHECKIN_DANDIYA_SUCCESS,
        };
      }

      if (booking.items.length === 0) {
        return {
          ok: false as const,
          error: AppError.unprocessable(
            "This is a Dandiya-Only order with no entry pass. Only Dandiya handover is allowed.",
            ERROR_CODES.VALIDATION_ERROR
          ),
        };
      }

      const allowed = computeHeadcountForDate(booking.items, input.festivalDate);
      if (allowed.total === 0) {
        await tx.checkInLog.create({
          data: {
            bookingId: booking.id,
            gateId: gate.id,
            gatekeeperId: staff.userId,
            scannedCode: upperCode,
            festivalDay: input.festivalDate,
            status: "REJECTED_WRONG_DATE",
            notes: `Not valid for ${input.festivalDate}`,
          },
        });

        return {
          ok: false as const,
          error: AppError.unprocessable(
            API_MESSAGES.CHECKIN_INVALID_DATE,
            ERROR_CODES.CHECKIN_INVALID_DATE,
            { requestedDate: input.festivalDate }
          ),
        };
      }

      const priorSuccessLogs = await tx.checkInLog.findMany({
        where: {
          bookingId: booking.id,
          festivalDay: input.festivalDate,
          status: "SUCCESS",
        },
        include: {
          gate: { select: { name: true } },
        },
        orderBy: { scannedAt: "asc" },
      });

      let checkedInAdults = 0;
      let checkedInChildren = 0;
      let checkedInUnder5 = 0;

      for (const l of priorSuccessLogs) {
        const logTotal = l.adultsCount + l.childrenCount + l.under5Count;
        if (logTotal === 0) {
          // Legacy full check-in log recorded before per-person tracking
          checkedInAdults = allowed.adults;
          checkedInChildren = allowed.children;
          checkedInUnder5 = allowed.under5;
          break;
        }
        checkedInAdults += l.adultsCount;
        checkedInChildren += l.childrenCount;
        checkedInUnder5 += l.under5Count;
      }

      const remaining = {
        adults: Math.max(0, allowed.adults - checkedInAdults),
        children: Math.max(0, allowed.children - checkedInChildren),
        under5: Math.max(0, allowed.under5 - checkedInUnder5),
      };
      const remainingTotal =
        remaining.adults + remaining.children + remaining.under5;

      if (remainingTotal === 0) {
        const previousLog = priorSuccessLogs[0];

        await tx.checkInLog.create({
          data: {
            bookingId: booking.id,
            gateId: gate.id,
            gatekeeperId: staff.userId,
            scannedCode: upperCode,
            festivalDay: input.festivalDate,
            status: "REJECTED_DUPLICATE",
            notes: `Duplicate attempt at ${gate.name}`,
          },
        });

        return {
          ok: false as const,
          error: AppError.conflict(
            API_MESSAGES.CHECKIN_DUPLICATE,
            ERROR_CODES.CHECKIN_DUPLICATE,
            {
              festivalDate: input.festivalDate,
              priorGateName: previousLog?.gate?.name ?? "Unknown Gate",
              priorScannedAt: previousLog?.scannedAt ?? null,
            }
          ),
        };
      }

      const hasExplicitCounts =
        input.adultsCount !== undefined ||
        input.childrenCount !== undefined ||
        input.under5Count !== undefined;

      const entering = hasExplicitCounts
        ? {
            adults: input.adultsCount ?? 0,
            children: input.childrenCount ?? 0,
            under5: input.under5Count ?? 0,
          }
        : remaining;

      const enteringTotal =
        entering.adults + entering.children + entering.under5;

      if (enteringTotal <= 0) {
        return {
          ok: false as const,
          error: AppError.badRequest(
            "Enter at least 1 person to check in.",
            ERROR_CODES.VALIDATION_ERROR
          ),
        };
      }

      if (
        entering.adults > remaining.adults ||
        entering.children > remaining.children ||
        entering.under5 > remaining.under5
      ) {
        return {
          ok: false as const,
          error: AppError.unprocessable(
            `Cannot check in more than remaining pass holders (Remaining: ${remaining.adults} Adults, ${remaining.children} Children, ${remaining.under5} Under-5).`,
            ERROR_CODES.VALIDATION_ERROR,
            { remaining, requested: entering }
          ),
        };
      }

      const alreadyHasDate = booking.checkedInDates.includes(input.festivalDate);

      const log = await tx.checkInLog.create({
        data: {
          bookingId: booking.id,
          gateId: gate.id,
          gatekeeperId: staff.userId,
          scannedCode: upperCode,
          festivalDay: input.festivalDate,
          status: "SUCCESS",
          adultsCount: entering.adults,
          childrenCount: entering.children,
          under5Count: entering.under5,
          notes: `Checked in ${entering.adults}A/${entering.children}C/${entering.under5}U5 via ${
            matchedPhysicalCard ? "PHYSICAL_PASS" : "DIGITAL_QR"
          }`,
        },
      });

      const updated = await tx.booking.update({
        where: { id: booking.id },
        data: alreadyHasDate
          ? {}
          : { checkedInDates: { push: input.festivalDate } },
        include: {
          items: true,
          checkInLogs: {
            orderBy: { scannedAt: "desc" },
            include: { gate: { select: { id: true, name: true } } },
          },
        },
      });

      return {
        ok: true as const,
        booking: updated,
        gate,
        log,
        message:
          enteringTotal < remainingTotal
            ? `Partial check-in confirmed (${enteringTotal} entered, ${
                remainingTotal - enteringTotal
              } remaining).`
            : API_MESSAGES.CHECKIN_SUCCESS,
      };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );

  if (!txResult.ok) {
    return ApiResponse.error(txResult.error);
  }

  return ApiResponse.success(
    {
      booking: maskBookingPhone(txResult.booking),
      gate: { id: txResult.gate.id, name: txResult.gate.name },
      ...(txResult.log ? { checkInLog: txResult.log } : {}),
    },
    { message: txResult.message }
  );
});
