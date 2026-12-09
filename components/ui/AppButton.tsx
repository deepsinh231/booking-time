"use client";

import { Loader2 } from "lucide-react";
import type { MouseEventHandler, ReactNode } from "react";

export type AppButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type AppButtonSize = "sm" | "md" | "lg";

export interface AppButtonProps {
  label: string;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  type?: "button" | "submit" | "reset";
  isDisabled?: boolean;
  isLoading?: boolean;
  isIconOnly?: boolean;
  icon?: ReactNode;
  endContent?: ReactNode;
  width?: string | number;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
}

const VARIANT_CLASSES: Record<AppButtonVariant, string> = {
  primary:
    "bg-brand text-brand-ink hover:bg-brand-hover shadow-sm border border-transparent",
  secondary:
    "bg-surface-card text-ink border border-edge hover:bg-surface-muted",
  ghost:
    "bg-transparent text-ink-muted hover:bg-surface-muted hover:text-ink border border-transparent",
  destructive:
    "bg-danger text-white hover:opacity-90 border border-transparent shadow-sm",
};

const SIZE_CLASSES: Record<AppButtonSize, string> = {
  sm: "h-8 px-2.5 text-xs rounded-lg",
  md: "h-9 px-3.5 text-xs rounded-xl",
  lg: "h-11 px-4 text-sm rounded-xl",
};

const ICON_ONLY_SIZE: Record<AppButtonSize, string> = {
  sm: "h-8 w-8 rounded-lg",
  md: "h-9 w-9 rounded-xl",
  lg: "h-11 w-11 rounded-xl",
};

/**
 * Custom Tailwind-themed project Button component.
 */
export function AppButton({
  label,
  variant = "secondary",
  size = "md",
  type = "button",
  isDisabled = false,
  isLoading = false,
  isIconOnly = false,
  icon,
  endContent,
  width,
  href,
  target,
  rel,
  onClick,
  className = "",
}: AppButtonProps) {
  const disabled = isDisabled || isLoading;
  const widthStyle =
    width !== undefined
      ? { width: typeof width === "number" ? `${width}px` : width }
      : undefined;

  const baseClasses = `inline-flex items-center justify-center gap-2 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 ${
    VARIANT_CLASSES[variant]
  } ${isIconOnly ? ICON_ONLY_SIZE[size] : SIZE_CLASSES[size]} ${className}`;

  const content = (
    <>
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {!isIconOnly && <span>{label}</span>}
      {!isIconOnly && endContent}
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={target}
        rel={rel}
        aria-label={isIconOnly ? label : undefined}
        style={widthStyle}
        className={baseClasses}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={isIconOnly ? label : undefined}
      style={widthStyle}
      className={baseClasses}
    >
      {content}
    </button>
  );
}
