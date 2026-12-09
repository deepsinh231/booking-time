import type { StaffRole } from "@prisma/client";
import type { ValidationFieldError } from "@/lib/core/appError";
import {
  collectErrors,
  optionalString,
  requireEmail,
  requireEnum,
  requireNonEmptyString,
} from "@/lib/validators/common";

const STAFF_ROLES: readonly StaffRole[] = ["ADMIN", "GATEKEEPER"];

export interface CreateGateInput {
  name: string;
  locationNote?: string;
}

export function validateCreateGateInput(
  body: Record<string, unknown>
): CreateGateInput {
  const errors: ValidationFieldError[] = [];
  const name = requireNonEmptyString(body.name, "name", errors, 2, 100);
  const locationNote = optionalString(
    body.locationNote,
    "locationNote",
    errors,
    250
  );
  collectErrors(errors);

  return { name, locationNote };
}

export interface UpdateGateInput {
  id: string;
  isActive?: boolean;
  name?: string;
  locationNote?: string;
}

export function validateUpdateGateInput(
  body: Record<string, unknown>
): UpdateGateInput {
  const errors: ValidationFieldError[] = [];
  const id = requireNonEmptyString(body.id, "id", errors, 3, 80);

  let isActive: boolean | undefined;
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      errors.push({ field: "isActive", message: "isActive must be a boolean." });
    } else {
      isActive = body.isActive;
    }
  }

  const name = optionalString(body.name, "name", errors, 100);
  const locationNote = optionalString(
    body.locationNote,
    "locationNote",
    errors,
    250
  );

  if (
    isActive === undefined &&
    name === undefined &&
    locationNote === undefined
  ) {
    errors.push({
      field: "body",
      message: "At least one updatable field (isActive, name, locationNote) is required.",
    });
  }

  collectErrors(errors);

  return { id, isActive, name, locationNote };
}

export interface CreateStaffInput {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  gateId?: string;
}

export function validateCreateStaffInput(
  body: Record<string, unknown>
): CreateStaffInput {
  const errors: ValidationFieldError[] = [];
  const name = requireNonEmptyString(body.name, "name", errors, 2, 120);
  const email = requireEmail(body.email, "email", errors);
  const password = requireNonEmptyString(body.password, "password", errors, 6, 128);
  const role = requireEnum(body.role, STAFF_ROLES, "role", errors, "GATEKEEPER");
  const gateId = optionalString(body.gateId, "gateId", errors, 80);

  if (role === "GATEKEEPER" && !gateId) {
    errors.push({
      field: "gateId",
      message: "gateId is required when creating a GATEKEEPER account.",
    });
  }

  collectErrors(errors);

  return { name, email, password, role, gateId };
}

export interface UpdateStaffInput {
  id: string;
  isActive?: boolean;
  newPassword?: string;
  gateId?: string;
}

export function validateUpdateStaffInput(
  body: Record<string, unknown>
): UpdateStaffInput {
  const errors: ValidationFieldError[] = [];
  const id = requireNonEmptyString(body.id, "id", errors, 3, 80);

  let isActive: boolean | undefined;
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      errors.push({ field: "isActive", message: "isActive must be a boolean." });
    } else {
      isActive = body.isActive;
    }
  }

  const newPassword = optionalString(body.newPassword, "newPassword", errors, 128);
  if (newPassword !== undefined && newPassword.length < 6) {
    errors.push({
      field: "newPassword",
      message: "newPassword must be at least 6 characters.",
    });
  }

  const gateId = optionalString(body.gateId, "gateId", errors, 80);

  if (
    isActive === undefined &&
    newPassword === undefined &&
    gateId === undefined
  ) {
    errors.push({
      field: "body",
      message: "At least one updatable field (isActive, newPassword, gateId) is required.",
    });
  }

  collectErrors(errors);

  return { id, isActive, newPassword, gateId };
}
