import {
  API_MESSAGES,
  ERROR_CODES,
  HTTP_STATUS,
  type ErrorCode,
  type HttpStatusCode,
} from "@/lib/config/apiConfig";

export interface ValidationFieldError {
  field: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: HttpStatusCode;
  public readonly code: ErrorCode;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(options: {
    statusCode: HttpStatusCode;
    code: ErrorCode;
    message: string;
    details?: unknown;
    isOperational?: boolean;
  }) {
    super(options.message);
    this.name = "AppError";
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
    this.isOperational = options.isOperational ?? true;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  static badRequest(
    message: string,
    code: ErrorCode = ERROR_CODES.BAD_REQUEST,
    details?: unknown
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code,
      message,
      details,
    });
  }

  static validation(
    details: ValidationFieldError[],
    message: string = API_MESSAGES.VALIDATION_ERROR
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
      message,
      details,
    });
  }

  static unauthorized(
    message: string = API_MESSAGES.AUTH_UNAUTHORIZED,
    code: ErrorCode = ERROR_CODES.AUTH_UNAUTHORIZED
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.UNAUTHORIZED,
      code,
      message,
    });
  }

  static forbidden(
    message: string = API_MESSAGES.AUTH_FORBIDDEN,
    code: ErrorCode = ERROR_CODES.AUTH_FORBIDDEN
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.FORBIDDEN,
      code,
      message,
    });
  }

  static notFound(
    message: string = "Requested resource was not found.",
    code: ErrorCode = ERROR_CODES.NOT_FOUND
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.NOT_FOUND,
      code,
      message,
    });
  }

  static conflict(
    message: string,
    code: ErrorCode = ERROR_CODES.DB_CONFLICT,
    details?: unknown
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.CONFLICT,
      code,
      message,
      details,
    });
  }

  static unprocessable(
    message: string,
    code: ErrorCode,
    details?: unknown
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY,
      code,
      message,
      details,
    });
  }

  static internal(
    message: string = API_MESSAGES.INTERNAL_ERROR,
    code: ErrorCode = ERROR_CODES.INTERNAL_ERROR,
    isOperational = false
  ): AppError {
    return new AppError({
      statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
      code,
      message,
      isOperational,
    });
  }
}
