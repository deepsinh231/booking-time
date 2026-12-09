import { hashPassword, requireStaffAuth } from "@/lib/auth";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import { prisma } from "@/lib/prisma";
import {
  validateCreateStaffInput,
  validateUpdateStaffInput,
} from "@/lib/validators/adminValidator";

const STAFF_SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  gateId: true,
  gate: {
    select: { id: true, name: true, isActive: true },
  },
  createdAt: true,
} as const;

export const GET = withApiHandler(async () => {
  await requireStaffAuth(["ADMIN"]);

  const staff = await prisma.staffUser.findMany({
    select: STAFF_SAFE_SELECT,
    orderBy: { createdAt: "asc" },
  });

  return ApiResponse.success({ staff });
});

export const POST = withApiHandler(async (req) => {
  await requireStaffAuth(["ADMIN"]);
  const body = await parseJsonBody(req);
  const input = validateCreateStaffInput(body);

  const existingUser = await prisma.staffUser.findUnique({
    where: { email: input.email },
    select: { id: true },
  });

  if (existingUser) {
    throw AppError.conflict(
      API_MESSAGES.STAFF_EMAIL_EXISTS,
      ERROR_CODES.STAFF_EMAIL_EXISTS
    );
  }

  let assignedGateId: string | null = null;
  if (input.role === "GATEKEEPER") {
    if (!input.gateId) {
      throw AppError.badRequest(
        API_MESSAGES.STAFF_GATE_REQUIRED,
        ERROR_CODES.STAFF_GATE_REQUIRED
      );
    }

    const gate = await prisma.gate.findUnique({
      where: { id: input.gateId },
      select: { id: true, isActive: true },
    });

    if (!gate || !gate.isActive) {
      throw AppError.badRequest(
        API_MESSAGES.CHECKIN_GATE_INACTIVE,
        ERROR_CODES.CHECKIN_GATE_INACTIVE
      );
    }

    assignedGateId = gate.id;
  }

  const passwordHash = await hashPassword(input.password);

  const createdStaff = await prisma.staffUser.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      gateId: assignedGateId,
      isActive: true,
    },
    select: STAFF_SAFE_SELECT,
  });

  return ApiResponse.created(
    { staff: createdStaff },
    { message: API_MESSAGES.STAFF_CREATED }
  );
});

export const PATCH = withApiHandler(async (req) => {
  const admin = await requireStaffAuth(["ADMIN"]);
  const body = await parseJsonBody(req);
  const input = validateUpdateStaffInput(body);

  const target = await prisma.staffUser.findUnique({
    where: { id: input.id },
    select: { id: true, role: true },
  });

  if (!target) {
    throw AppError.notFound(
      API_MESSAGES.STAFF_NOT_FOUND,
      ERROR_CODES.STAFF_NOT_FOUND
    );
  }

  if (input.isActive === false && target.id === admin.userId) {
    throw AppError.badRequest(
      API_MESSAGES.STAFF_SELF_DEACTIVATE,
      ERROR_CODES.STAFF_SELF_DEACTIVATE
    );
  }

  if (input.gateId) {
    const gate = await prisma.gate.findUnique({
      where: { id: input.gateId },
      select: { id: true, isActive: true },
    });
    if (!gate || !gate.isActive) {
      throw AppError.badRequest(
        API_MESSAGES.CHECKIN_GATE_INACTIVE,
        ERROR_CODES.CHECKIN_GATE_INACTIVE
      );
    }
  }

  const passwordHash = input.newPassword
    ? await hashPassword(input.newPassword)
    : undefined;

  const updatedStaff = await prisma.staffUser.update({
    where: { id: input.id },
    data: {
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(passwordHash !== undefined ? { passwordHash } : {}),
      ...(input.gateId !== undefined ? { gateId: input.gateId } : {}),
    },
    select: STAFF_SAFE_SELECT,
  });

  return ApiResponse.success(
    { staff: updatedStaff },
    { message: API_MESSAGES.STAFF_UPDATED }
  );
});
