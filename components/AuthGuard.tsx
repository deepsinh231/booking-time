"use client";

import type { StaffRole } from "@prisma/client";
import { Loader2, ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";

interface AuthGuardProps {
  allowedRoles: StaffRole[];
  title?: string;
  description?: string;
  children: ReactNode;
}

/**
 * Reusable role-based route guard backed by central AuthProvider.
 */
export function AuthGuard({
  allowedRoles,
  title = "Authentication Required",
  description = "Please sign in with an authorized staff account to continue.",
  children,
}: AuthGuardProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-[280px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-brand" />
      </div>
    );
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="rounded-2xl border border-edge bg-surface-card p-6 shadow-sm">
          <ShieldAlert className="mx-auto h-10 w-10 text-brand" />
          <h1 className="mt-3 text-lg font-bold text-ink">{title}</h1>
          <p className="mt-1 text-sm text-ink-muted">{description}</p>
          <Link
            href="/login"
            className="mt-4 inline-flex rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink"
          >
            Go to Staff Login
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
