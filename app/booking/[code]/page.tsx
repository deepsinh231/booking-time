"use client";

import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { Suspense, use, useEffect, useState } from "react";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import {
  DigitalPassCard,
  type BookingDetail,
} from "@/components/DigitalPassCard";
import { ApiClientError, apiFetch } from "@/lib/apiClient";

function BookingConfirmationContent({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ booking: BookingDetail }>(
      `/api/bookings/${encodeURIComponent(code)}`
    )
      .then((res) => setBooking(res.data.booking))
      .catch((err) => {
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load booking details."
        );
      })
      .finally(() => setLoading(false));
  }, [code]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-8">
      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-edge bg-surface-card">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : error || !booking ? (
        <div className="mx-auto max-w-md rounded-2xl border border-danger/40 bg-danger-soft p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-danger" />
          <h1 className="mt-2 text-lg font-bold text-ink">Pass Not Found</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {error ?? "Could not find this booking."}
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-sm font-bold text-brand-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Booking
          </Link>
        </div>
      ) : (
        <>
          <ConfettiBurst />
          <DigitalPassCard booking={booking} />
        </>
      )}
    </div>
  );
}

export default function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[280px] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      }
    >
      <BookingConfirmationContent params={params} />
    </Suspense>
  );
}
