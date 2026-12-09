export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type HttpStatusCode = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS];

export const ERROR_CODES = {
  // General & Validation
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INVALID_JSON: "INVALID_JSON",
  BAD_REQUEST: "BAD_REQUEST",
  NOT_FOUND: "NOT_FOUND",
  INTERNAL_ERROR: "INTERNAL_ERROR",

  // Auth & Authorization
  AUTH_INVALID_CREDENTIALS: "AUTH_INVALID_CREDENTIALS",
  AUTH_UNAUTHORIZED: "AUTH_UNAUTHORIZED",
  AUTH_FORBIDDEN: "AUTH_FORBIDDEN",
  AUTH_ACCOUNT_DISABLED: "AUTH_ACCOUNT_DISABLED",
  AUTH_CONFIG_MISSING: "AUTH_CONFIG_MISSING",

  // Bookings & Pricing
  BOOKING_NOT_FOUND: "BOOKING_NOT_FOUND",
  BOOKING_AGE_REQUIRED: "BOOKING_AGE_REQUIRED",
  BOOKING_EMPTY_ITEMS: "BOOKING_EMPTY_ITEMS",
  BOOKING_INVALID_DATE: "BOOKING_INVALID_DATE",
  BOOKING_PAST_DATE: "BOOKING_PAST_DATE",
  BOOKING_INVALID_PASS_TYPE: "BOOKING_INVALID_PASS_TYPE",
  BOOKING_ZERO_PASSES: "BOOKING_ZERO_PASSES",
  FESTIVAL_DATES_REQUIRED: "FESTIVAL_DATES_REQUIRED",

  // Physical Pass
  PHYSICAL_PASS_ALREADY_ISSUED: "PHYSICAL_PASS_ALREADY_ISSUED",
  PHYSICAL_PASS_CODE_IN_USE: "PHYSICAL_PASS_CODE_IN_USE",
  PHYSICAL_PASS_CODE_REQUIRED: "PHYSICAL_PASS_CODE_REQUIRED",

  // Gate Check-In
  CHECKIN_QR_REVOKED: "CHECKIN_QR_REVOKED",
  CHECKIN_DUPLICATE: "CHECKIN_DUPLICATE",
  CHECKIN_INVALID_DATE: "CHECKIN_INVALID_DATE",
  CHECKIN_DANDIYA_ALREADY_GIVEN: "CHECKIN_DANDIYA_ALREADY_GIVEN",
  CHECKIN_NO_DANDIYA_IN_BOOKING: "CHECKIN_NO_DANDIYA_IN_BOOKING",
  CHECKIN_GATE_REQUIRED: "CHECKIN_GATE_REQUIRED",
  CHECKIN_GATE_INACTIVE: "CHECKIN_GATE_INACTIVE",

  // Admin: Gates & Staff
  GATE_NOT_FOUND: "GATE_NOT_FOUND",
  GATE_ALREADY_EXISTS: "GATE_ALREADY_EXISTS",
  STAFF_NOT_FOUND: "STAFF_NOT_FOUND",
  STAFF_EMAIL_EXISTS: "STAFF_EMAIL_EXISTS",
  STAFF_GATE_REQUIRED: "STAFF_GATE_REQUIRED",
  STAFF_SELF_DEACTIVATE: "STAFF_SELF_DEACTIVATE",

  // Database & External Services
  DB_UNIQUE_VIOLATION: "DB_UNIQUE_VIOLATION",
  DB_FOREIGN_KEY_VIOLATION: "DB_FOREIGN_KEY_VIOLATION",
  DB_CONFLICT: "DB_CONFLICT",
  DB_UNAVAILABLE: "DB_UNAVAILABLE",
  MAIL_SEND_FAILED: "MAIL_SEND_FAILED",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const SUCCESS_CODES = {
  OK: "SUCCESS",
  CREATED: "CREATED",
} as const;

export type SuccessCode = (typeof SUCCESS_CODES)[keyof typeof SUCCESS_CODES];

export const API_MESSAGES = {
  SUCCESS: "Request completed successfully.",
  CREATED: "Resource created successfully.",
  VALIDATION_ERROR: "Request validation failed.",
  INVALID_JSON: "Invalid or malformed JSON request body.",
  INTERNAL_ERROR: "An unexpected server error occurred.",

  // Auth
  LOGIN_SUCCESS: "Authenticated successfully.",
  LOGOUT_SUCCESS: "Logged out successfully.",
  AUTH_INVALID_CREDENTIALS: "Invalid email or password.",
  AUTH_UNAUTHORIZED: "Authentication required. Please log in.",
  AUTH_FORBIDDEN: "You do not have permission to perform this action.",
  AUTH_ACCOUNT_DISABLED: "Your staff account has been deactivated.",
  AUTH_CONFIG_MISSING: "Server authentication secret is not configured.",

  // Bookings
  BOOKING_CREATED: "Booking confirmed successfully.",
  BOOKING_FOUND: "Booking retrieved successfully.",
  BOOKING_NOT_FOUND: "Booking not found for the provided code or phone.",
  BOOKING_AGE_REQUIRED: "Payer must confirm they are 18 years of age or older.",
  BOOKING_EMPTY_ITEMS: "At least one pass item is required.",
  BOOKING_ZERO_PASSES: "Total pass count must be greater than zero.",
  BOOKING_PAST_DATE: "Cannot book passes for past festival dates that have already ended.",
  FESTIVAL_DATES_UPDATED: "Festival dates updated successfully.",
  FESTIVAL_DATES_REQUIRED: "At least one valid festival date or startDate is required.",
  PRICING_UPDATED: "Pass prices updated successfully.",

  // Physical Pass
  PHYSICAL_PASS_BOUND: "Physical pass linked and digital QR permanently revoked.",
  PHYSICAL_PASS_ALREADY_ISSUED: "A physical pass has already been issued for this booking.",
  PHYSICAL_PASS_CODE_IN_USE: "This physical pass code is already assigned to another booking.",
  PHYSICAL_PASS_CODE_REQUIRED: "Physical pass code is required.",

  // Check-In
  CHECKIN_SUCCESS: "Entry verified and checked in successfully.",
  CHECKIN_DANDIYA_SUCCESS: "Dandiya sticks handover recorded.",
  CHECKIN_QR_REVOKED:
    "DENY ENTRY — MOBILE QR REVOKED. A physical pass was already issued for this booking.",
  CHECKIN_DUPLICATE: "ALREADY CHECKED-IN TODAY for this festival date.",
  CHECKIN_INVALID_DATE: "This pass is not valid for the selected festival date.",
  CHECKIN_DANDIYA_ALREADY_GIVEN: "Dandiya sticks have already been distributed for this booking.",
  CHECKIN_NO_DANDIYA_IN_BOOKING: "This booking does not include any Dandiya sticks.",
  CHECKIN_GATE_REQUIRED: "An active entry gate must be specified for check-in.",
  CHECKIN_GATE_INACTIVE: "Selected entry gate is inactive or does not exist.",

  // Gates & Staff
  GATE_CREATED: "Entry gate created successfully.",
  GATE_UPDATED: "Entry gate updated successfully.",
  GATE_NOT_FOUND: "Entry gate not found.",
  GATE_ALREADY_EXISTS: "An entry gate with this name already exists.",
  STAFF_CREATED: "Staff account created successfully.",
  STAFF_UPDATED: "Staff account updated successfully.",
  STAFF_NOT_FOUND: "Staff user not found.",
  STAFF_EMAIL_EXISTS: "A staff account with this email already exists.",
  STAFF_GATE_REQUIRED: "An active gate must be assigned for gatekeeper accounts.",
  STAFF_SELF_DEACTIVATE: "You cannot deactivate your own active admin account.",

  // Email / PDF
  PDF_EMAIL_SENT: "Pass PDF sent to email successfully.",
  MAIL_SEND_FAILED: "Failed to send email via SMTP.",

  // DB
  DB_UNIQUE_VIOLATION: "A record with this unique value already exists.",
  DB_FOREIGN_KEY_VIOLATION: "Referenced record does not exist.",
  DB_CONFLICT: "Concurrent update conflict detected. Please retry scan.",
  DB_UNAVAILABLE: "Database service is temporarily unavailable.",
} as const;

export const AUTH_CONFIG = {
  COOKIE_NAME: "garba_staff_session",
  TOKEN_TTL_SECONDS: 60 * 60 * 12,
  BCRYPT_SALT_ROUNDS: 12,
} as const;
