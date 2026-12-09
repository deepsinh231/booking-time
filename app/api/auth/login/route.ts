import {
  clearSessionCookie,
  setSessionCookie,
  signStaffToken,
  verifyPassword,
} from "@/lib/auth";
import { API_MESSAGES, ERROR_CODES } from "@/lib/config/apiConfig";
import { ApiResponse } from "@/lib/core/apiResponse";
import { AppError } from "@/lib/core/appError";
import { parseJsonBody, withApiHandler } from "@/lib/core/withApiHandler";
import { prisma } from "@/lib/prisma";
import { validateLoginInput } from "@/lib/validators/authValidator";

export const POST = withApiHandler(async (req) => {
  const body = await parseJsonBody(req);
  const { email, password } = validateLoginInput(body);

  const staff = await prisma.staffUser.findUnique({
    where: { email },
    include: {
      gate: {
        select: { id: true, name: true, isActive: true },
      },
    },
  });

  if (!staff) {
    throw AppError.unauthorized(
      API_MESSAGES.AUTH_INVALID_CREDENTIALS,
      ERROR_CODES.AUTH_INVALID_CREDENTIALS
    );
  }

  if (!staff.isActive) {
    await clearSessionCookie();
    throw AppError.forbidden(
      API_MESSAGES.AUTH_ACCOUNT_DISABLED,
      ERROR_CODES.AUTH_ACCOUNT_DISABLED
    );
  }

  const isPasswordValid = await verifyPassword(password, staff.passwordHash);
  if (!isPasswordValid) {
    throw AppError.unauthorized(
      API_MESSAGES.AUTH_INVALID_CREDENTIALS,
      ERROR_CODES.AUTH_INVALID_CREDENTIALS
    );
  }

  const sessionPayload = {
    userId: staff.id,
    name: staff.name,
    email: staff.email,
    role: staff.role,
    gateId: staff.gateId,
    gateName: staff.gate?.name ?? null,
  };

  const token = await signStaffToken(sessionPayload);
  await setSessionCookie(token);

  return ApiResponse.success(
    { user: sessionPayload },
    { message: API_MESSAGES.LOGIN_SUCCESS }
  );
});
