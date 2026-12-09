import { after } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireStaffAuth } from "@/lib/auth";
import { computeHeadcountFromItems, maskBookingPhone } from "@/lib/bookingUtils";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import {
  getAllowAllDaysAfterStart,
  getFestivalPricing,
  getFestivalSchedule,
} from "@/lib/festivalService";
import { generateBookingCode, generateQrToken } from "@/lib/idGenerator";
import { sendBookingPassEmail } from "@/lib/mailer";
import { generateBookingPdfBuffer } from "@/lib/pdfGenerator";
import { calculateBookingPricing } from "@/lib/pricingEngine";
import { prisma } from "@/lib/prisma";
import { validateCreateBookingInput } from "@/lib/validators/bookingValidator";

export const GET = withApiHandler(async (req) => {
  await requireStaffAuth(["ADMIN"]);

  const searchParams = req.nextUrl.searchParams;
  const search = searchParams.get("search")?.trim() ?? "";
  const status = searchParams.get("status")?.trim().toUpperCase() ?? "ALL";
  const rawDate = searchParams.get("date")?.trim() ?? "";
  const page = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
  );
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(searchParams.get("limit") ?? "10", 10) || 10)
  );
  const schedule = await getFestivalSchedule();
  const activeDate =
    rawDate && schedule.days.some((d) => d.date === rawDate)
      ? rawDate
      : schedule.todayDate;

  const where: Prisma.BookingWhereInput = {};

  if (search) {
    where.OR = [
      { bookingCode: { contains: search, mode: "insensitive" } },
      { physicalPassCode: { contains: search, mode: "insensitive" } },
      { payerName: { contains: search, mode: "insensitive" } },
      { payerPhone: { contains: search, mode: "insensitive" } },
    ];
  }

  switch (status) {
    case "DIGITAL_ONLY":
      where.passDeliveryType = "DIGITAL_ONLY";
      break;
    case "PHYSICAL_PENDING":
      where.passDeliveryType = "PHYSICAL_PICKUP";
      where.physicalPassCode = null;
      break;
    case "PHYSICAL_ISSUED":
      where.physicalPassCode = { not: null };
      break;
    case "CHECKED_IN_TODAY":
      where.checkedInDates = { has: activeDate };
      break;
  }

  if (rawDate && schedule.days.some((d) => d.date === rawDate)) {
    where.items = {
      some: {
        selectedDates: { has: rawDate },
      },
    };
  }

  const [totalFiltered, bookings, allBookings, gates, checkInLogsForDate] =
    await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.findMany({
        where,
        include: { items: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.booking.findMany({
        include: { items: true },
      }),
    prisma.gate.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: {
          select: { checkInLogs: true },
        },
      },
    }),
    prisma.checkInLog.groupBy({
      by: ["gateId"],
      where: {
        festivalDay: activeDate,
        status: "SUCCESS",
        gateId: { not: null },
      },
      _count: { id: true },
    }),
  ]);

  let totalRevenue = 0;
  let onlineRevenue = 0;
  let counterRevenue = 0;
  let dandiyaSold = 0;
  let dandiyaDistributed = 0;

  const expectedHeadcount = { adults: 0, children: 0, under5: 0, total: 0 };
  const checkedInHeadcount = { adults: 0, children: 0, under5: 0, total: 0 };

  for (const b of allBookings) {
    totalRevenue += b.totalAmount;
    if (b.source === "ONLINE") onlineRevenue += b.totalAmount;
    else counterRevenue += b.totalAmount;

    dandiyaSold += b.dandiyaCount;
    if (b.dandiyaGiven) dandiyaDistributed += b.dandiyaCount;

    const hc = computeHeadcountFromItems(b.items);
    expectedHeadcount.adults += hc.adults;
    expectedHeadcount.children += hc.children;
    expectedHeadcount.under5 += hc.under5;
    expectedHeadcount.total += hc.total;

    if (b.checkedInDates.includes(activeDate)) {
      checkedInHeadcount.adults += hc.adults;
      checkedInHeadcount.children += hc.children;
      checkedInHeadcount.under5 += hc.under5;
      checkedInHeadcount.total += hc.total;
    }
  }

  const todayCountByGate = new Map<string, number>();
  for (const row of checkInLogsForDate) {
    if (row.gateId) {
      todayCountByGate.set(row.gateId, row._count.id);
    }
  }

  const gateTraffic = gates.map((g) => ({
    id: g.id,
    name: g.name,
    isActive: g.isActive,
    checkInsForDate: todayCountByGate.get(g.id) ?? 0,
    totalLogs: g._count.checkInLogs,
  }));

  const totalPages = Math.max(1, Math.ceil(totalFiltered / limit));

  return ApiResponse.success({
    bookings: bookings.map(maskBookingPhone),
    pagination: {
      page,
      limit,
      total: totalFiltered,
      totalPages,
    },
    kpis: {
      totalRevenue,
      onlineRevenue,
      counterRevenue,
      totalBookings: allBookings.length,
      expectedHeadcount,
      checkedInHeadcount,
      dandiyaSold,
      dandiyaDistributed,
      activeDate,
    },
    gateTraffic,
  });
});

export const POST = withApiHandler(async (req) => {
  const body = await parseJsonBody(req);
  const input = validateCreateBookingInput(body);

  let issuedByAdminId: string | undefined;
  const requiresAdmin =
    input.source === "TEMPLE_COUNTER" ||
    input.paymentMethod !== "ONLINE_MOCK" ||
    Boolean(input.physicalPassCode);

  if (requiresAdmin) {
    const admin = await requireStaffAuth(["ADMIN"]);
    issuedByAdminId = admin.userId;
  }

  const [schedule, pricingConfig, allowAllDaysAfterStart] = await Promise.all([
    getFestivalSchedule(),
    getFestivalPricing(),
    getAllowAllDaysAfterStart(),
  ]);
  const pricing = calculateBookingPricing(input.items, input.dandiyaCount, {
    todayDate: schedule.todayDate,
    scheduleDays: schedule.days,
    passPrices: pricingConfig.passes,
    dandiyaPrice: pricingConfig.dandiyaStickPerPair,
    allowAllDaysAfterStart,
  });

  const createdBooking = await prisma.$transaction(async (tx) => {
    if (input.physicalPassCode) {
      const existingPhysical = await tx.booking.findUnique({
        where: { physicalPassCode: input.physicalPassCode },
        select: { id: true },
      });
      if (existingPhysical) {
        throw AppError.conflict(
          API_MESSAGES.PHYSICAL_PASS_CODE_IN_USE,
          ERROR_CODES.PHYSICAL_PASS_CODE_IN_USE
        );
      }
    }

    const bookingCode = generateBookingCode();
    const qrToken = generateQrToken();

    return tx.booking.create({
      data: {
        bookingCode,
        qrToken,
        source: input.source,
        passDeliveryType: input.passDeliveryType,
        paymentMethod: input.paymentMethod,
        payerName: input.payerName,
        payerPhone: input.payerPhone,
        payerEmail: input.payerEmail ?? null,
        emailSentAt: input.payerEmail ? new Date() : null,
        isAdultConfirmed: true,
        issuedByAdminId: issuedByAdminId ?? null,
        physicalPassCode: input.physicalPassCode ?? null,
        isDigitalQrRevoked: Boolean(input.physicalPassCode),
        physicalIssuedAt: input.physicalPassCode ? new Date() : null,
        physicalIssuedById: input.physicalPassCode
          ? issuedByAdminId ?? null
          : null,
        totalAmount: pricing.totalAmount,
        dandiyaCount: pricing.dandiyaCount,
        items: {
          create: pricing.items.map((item) => ({
            passType: item.passType,
            quantity: item.quantity,
            selectedDates: item.selectedDates,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
          })),
        },
      },
      include: { items: true },
    });
  });

  const emailStatus: "queued" | "skipped" = createdBooking.payerEmail
    ? "queued"
    : "skipped";

  if (createdBooking.payerEmail) {
    const recipientEmail = createdBooking.payerEmail;
    after(async () => {
      try {
        const pdfBuffer = await generateBookingPdfBuffer(createdBooking);
        await sendBookingPassEmail({
          to: recipientEmail,
          booking: createdBooking,
          pdfBuffer,
        });
      } catch (err) {
        await prisma.booking
          .update({
            where: { id: createdBooking.id },
            data: { emailSentAt: null },
          })
          .catch(() => {});
        console.error(
          `Background email failed for booking ${createdBooking.bookingCode}:`,
          err
        );
      }
    });
  }

  return ApiResponse.created(
    {
      booking: maskBookingPhone(createdBooking),
      pricingSummary: pricing,
    },
    {
      message: API_MESSAGES.BOOKING_CREATED,
      meta: { emailStatus },
    }
  );
});
