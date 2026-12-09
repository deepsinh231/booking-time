import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { StaffRole } from "@prisma/client";
import {
  API_MESSAGES,
  AUTH_CONFIG,
  ERROR_CODES,
} from "@/lib/config/apiConfig";
import { AppError } from "@/lib/core/appError";
import { prisma } from "@/lib/prisma";

export interface StaffSessionPayload {
  userId: string;
  name: string;
  email: string;
  role: StaffRole;
  gateId: string | null;
  gateName: string | null;
}

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw AppError.internal(
      API_MESSAGES.AUTH_CONFIG_MISSING,
      ERROR_CODES.AUTH_CONFIG_MISSING,
      true
    );
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, AUTH_CONFIG.BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function signStaffToken(
  payload: StaffSessionPayload
): Promise<string> {
  const secret = getJwtSecretBytes();
  return new SignJWT({
    userId: payload.userId,
    name: payload.name,
    email: payload.email,
    role: payload.role,
    gateId: payload.gateId,
    gateName: payload.gateName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${AUTH_CONFIG.TOKEN_TTL_SECONDS}s`)
    .sign(secret);
}

export async function verifyStaffToken(
  token: string
): Promise<StaffSessionPayload | null> {
  try {
    const secret = getJwtSecretBytes();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.userId !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string"
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      name: payload.name,
      email: payload.email,
      role: payload.role as StaffRole,
      gateId: typeof payload.gateId === "string" ? payload.gateId : null,
      gateName: typeof payload.gateName === "string" ? payload.gateName : null,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  const isHttpsApp = (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith(
    "https://"
  );
  cookieStore.set(AUTH_CONFIG.COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true" || isHttpsApp,
    path: "/",
    maxAge: AUTH_CONFIG.TOKEN_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_CONFIG.COOKIE_NAME);
}

export async function getSessionStaff(): Promise<StaffSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_CONFIG.COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifyStaffToken(token);
  if (!decoded) return null;

  const staff = await prisma.staffUser.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      gateId: true,
      gate: {
        select: { name: true },
      },
    },
  });

  if (!staff || !staff.isActive) {
    return null;
  }

  return {
    userId: staff.id,
    name: staff.name,
    email: staff.email,
    role: staff.role,
    gateId: staff.gateId,
    gateName: staff.gate?.name ?? null,
  };
}

export async function requireStaffAuth(
  allowedRoles?: StaffRole[]
): Promise<StaffSessionPayload> {
  const session = await getSessionStaff();
  if (!session) {
    throw AppError.unauthorized(
      API_MESSAGES.AUTH_UNAUTHORIZED,
      ERROR_CODES.AUTH_UNAUTHORIZED
    );
  }

  if (allowedRoles && !allowedRoles.includes(session.role)) {
    throw AppError.forbidden(
      API_MESSAGES.AUTH_FORBIDDEN,
      ERROR_CODES.AUTH_FORBIDDEN
    );
  }

  return session;
}
