import type { Prisma } from "@prisma/client";
import { requireStaffAuth } from "@/lib/auth";
import { maskBookingPhone } from "@/lib/bookingUtils";
import { ApiResponse } from "@/lib/core/apiResponse";
import { withApiHandler } from "@/lib/core/withApiHandler";
import { prisma } from "@/lib/prisma";

export const GET = withApiHandler(async (req) => {
  await requireStaffAuth(["GATEKEEPER", "ADMIN"]);

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const page = Math.max(1, Number.parseInt(sp.get("page") ?? "1", 10) || 1);
  const limit = Math.min(
    10,
    Math.max(1, Number.parseInt(sp.get("limit") ?? "10", 10) || 10)
  );

  const where: Prisma.BookingWhereInput = q
    ? {
        OR: [
          { bookingCode: { contains: q, mode: "insensitive" } },
          { physicalPassCode: { contains: q, mode: "insensitive" } },
          { payerName: { contains: q, mode: "insensitive" } },
          { payerPhone: { contains: q, mode: "insensitive" } },
          { qrToken: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const [total, bookings] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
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
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return ApiResponse.success({
    bookings: bookings.map(maskBookingPhone),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  });
});
