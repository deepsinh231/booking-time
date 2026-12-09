import { requireStaffAuth } from "@/lib/auth";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import { prisma } from "@/lib/prisma";
import {
  validateCreateGateInput,
  validateUpdateGateInput,
} from "@/lib/validators/adminValidator";

export const GET = withApiHandler(async () => {
  await requireStaffAuth(["ADMIN"]);

  const gates = await prisma.gate.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: {
        select: {
          gatekeepers: true,
          checkInLogs: true,
        },
      },
    },
  });

  return ApiResponse.success({ gates });
});

export const POST = withApiHandler(async (req) => {
  await requireStaffAuth(["ADMIN"]);
  const body = await parseJsonBody(req);
  const input = validateCreateGateInput(body);

  const existing = await prisma.gate.findUnique({
    where: { name: input.name },
    select: { id: true },
  });

  if (existing) {
    throw AppError.conflict(
      API_MESSAGES.GATE_ALREADY_EXISTS,
      ERROR_CODES.GATE_ALREADY_EXISTS
    );
  }

  const gate = await prisma.gate.create({
    data: {
      name: input.name,
      locationNote: input.locationNote ?? null,
      isActive: true,
    },
    include: {
      _count: {
        select: { gatekeepers: true, checkInLogs: true },
      },
    },
  });

  return ApiResponse.created(
    { gate },
    { message: API_MESSAGES.GATE_CREATED }
  );
});

export const PATCH = withApiHandler(async (req) => {
  await requireStaffAuth(["ADMIN"]);
  const body = await parseJsonBody(req);
  const input = validateUpdateGateInput(body);

  const existing = await prisma.gate.findUnique({
    where: { id: input.id },
    select: { id: true },
  });

  if (!existing) {
    throw AppError.notFound(
      API_MESSAGES.GATE_NOT_FOUND,
      ERROR_CODES.GATE_NOT_FOUND
    );
  }

  const gate = await prisma.gate.update({
    where: { id: input.id },
    data: {
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.locationNote !== undefined
        ? { locationNote: input.locationNote }
        : {}),
    },
    include: {
      _count: {
        select: { gatekeepers: true, checkInLogs: true },
      },
    },
  });

  return ApiResponse.success(
    { gate },
    { message: API_MESSAGES.GATE_UPDATED }
  );
});
