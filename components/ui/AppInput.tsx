"use client";

import { useId, type ChangeEvent, type ReactNode } from "react";

export type AppInputType = "text" | "password" | "email" | "search" | "tel" | "url";
export type AppInputSize = "sm" | "md" | "lg";

export interface AppInputProps {
  label: string;
  isLabelHidden?: boolean;
  type?: AppInputType;
  value: string;
  onChange?: (value: string, e: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  isRequired?: boolean;
  isOptional?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  autoFocus?: boolean;
  maxLength?: number;
  inputMode?: "text" | "numeric" | "tel" | "email" | "search" | "url";
  startIcon?: ReactNode;
  error?: string;
  size?: AppInputSize;
  width?: string | number;
  className?: string;
}

const SIZE_CLASSES: Record<AppInputSize, string> = {
  sm: "h-8 text-xs",
  md: "h-9 text-xs",
  lg: "h-11 text-sm",
};

/**
 * Custom Tailwind-themed project Input component.
 */
export function AppInput({
  label,
  isLabelHidden = false,
  type = "text",
  value,
  onChange,
  placeholder,
  isRequired = false,
  isOptional = false,
  isDisabled = false,
  isReadOnly = false,
  autoFocus = false,
  maxLength,
  inputMode,
  startIcon,
  error,
  size = "lg",
  width = "100%",
  className = "",
}: AppInputProps) {
  const inputId = useId();
  const widthStyle =
    width !== undefined
      ? { width: typeof width === "number" ? `${width}px` : width }
      : undefined;

  return (
    <div style={widthStyle} className={`flex flex-col gap-1 ${className}`}>
      <label
        htmlFor={inputId}
        className={
          isLabelHidden
            ? "sr-only"
            : "block text-xs font-semibold text-ink-muted"
        }
      >
        {label}
        {isRequired && <span className="ml-0.5 text-danger">*</span>}
        {isOptional && (
          <span className="ml-1 font-normal opacity-75">(Optional)</span>
        )}
      </label>

      <div className="relative flex items-center">
        {startIcon && (
          <span className="pointer-events-none absolute left-3 text-ink-muted">
            {startIcon}
          </span>
        )}
        <input
          id={inputId}
          type={type}
          value={value}
          disabled={isDisabled}
          readOnly={isReadOnly}
          autoFocus={autoFocus}
          maxLength={maxLength}
          inputMode={inputMode}
          placeholder={placeholder}
          onChange={(e) => onChange?.(e.target.value, e)}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border bg-surface text-ink placeholder:text-ink-muted/60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
            SIZE_CLASSES[size]
          } ${startIcon ? "pl-9 pr-3.5" : "px-3.5"} ${
            error
              ? "border-danger focus:border-danger"
              : "border-edge focus:border-brand"
          }`}
        />
      </div>

      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
