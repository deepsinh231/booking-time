import { NextResponse } from "next/server";
import {
  API_MESSAGES,
  HTTP_STATUS,
  SUCCESS_CODES,
  type ErrorCode,
  type HttpStatusCode,
  type SuccessCode,
} from "@/lib/config/apiConfig";
import type { AppError } from "@/lib/core/appError";

export interface SuccessEnvelope<T> {
  success: true;
  code: SuccessCode;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
  timestamp: string;
}

export interface ErrorEnvelope {
  success: false;
  code: ErrorCode;
  message: string;
  details?: unknown;
  timestamp: string;
}

/**
 * Single centralized response builder for ALL API routes.
 * Every JSON and binary API response MUST be emitted through this class.
 */
export class ApiResponse {
  static success<T>(
    data: T,
    options?: {
      message?: string;
      statusCode?: HttpStatusCode;
      code?: SuccessCode;
      meta?: Record<string, unknown>;
      headers?: HeadersInit;
    }
  ): NextResponse<SuccessEnvelope<T>> {
    const status = options?.statusCode ?? HTTP_STATUS.OK;
    const payload: SuccessEnvelope<T> = {
      success: true,
      code: options?.code ?? SUCCESS_CODES.OK,
      message: options?.message ?? API_MESSAGES.SUCCESS,
      data,
      ...(options?.meta ? { meta: options.meta } : {}),
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(payload, {
      status,
      headers: options?.headers,
    });
  }

  static created<T>(
    data: T,
    options?: {
      message?: string;
      meta?: Record<string, unknown>;
      headers?: HeadersInit;
    }
  ): NextResponse<SuccessEnvelope<T>> {
    return ApiResponse.success(data, {
      statusCode: HTTP_STATUS.CREATED,
      code: SUCCESS_CODES.CREATED,
      message: options?.message ?? API_MESSAGES.CREATED,
      meta: options?.meta,
      headers: options?.headers,
    });
  }

  static error(
    appError: AppError,
    headers?: HeadersInit
  ): NextResponse<ErrorEnvelope> {
    const payload: ErrorEnvelope = {
      success: false,
      code: appError.code,
      message: appError.message,
      ...(appError.details !== undefined ? { details: appError.details } : {}),
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(payload, {
      status: appError.statusCode,
      headers,
    });
  }

  static binary(
    buffer: Buffer | Uint8Array,
    options: {
      contentType: string;
      filename: string;
      disposition?: "attachment" | "inline";
      statusCode?: HttpStatusCode;
    }
  ): NextResponse {
    const body = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const disposition = options.disposition ?? "attachment";

    return new NextResponse(body as unknown as BodyInit, {
      status: options.statusCode ?? HTTP_STATUS.OK,
      headers: {
        "Content-Type": options.contentType,
        "Content-Disposition": `${disposition}; filename="${options.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  }
}
