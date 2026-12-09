import type { ValidationFieldError } from "@/lib/core/appError";
import {
  collectErrors,
  requireEmail,
  requireNonEmptyString,
} from "@/lib/validators/common";

export interface LoginInput {
  email: string;
  password: string;
}

export function validateLoginInput(body: Record<string, unknown>): LoginInput {
  const errors: ValidationFieldError[] = [];
  const email = requireEmail(body.email, "email", errors);
  const password = requireNonEmptyString(body.password, "password", errors, 1, 128);
  collectErrors(errors);

  return { email, password };
}
