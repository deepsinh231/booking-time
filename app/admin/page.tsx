"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { AdminPricingManager } from "@/components/AdminPricingManager";
import { AdminStatsCards, type AdminKpis } from "@/components/AdminStatsCards";
import { AdminSubNav } from "@/components/AdminSubNav";
import { AuthGuard } from "@/components/AuthGuard";
import { BookingsTable } from "@/components/BookingsTable";
import type { BookingDetail } from "@/components/DigitalPassCard";
import { FestivalDatesManager } from "@/components/FestivalDatesManager";
import {
  GateTrafficBar,
  type GateTrafficItem,
} from "@/components/GateTrafficBar";
import { useFestivalSchedule } from "@/hooks/useFestival";
import { swrFetcher } from "@/lib/apiClient";

interface BookingsApiPayload {
  bookings: BookingDetail[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  kpis: AdminKpis;
  gateTraffic: GateTrafficItem[];
}

function AdminDashboardContent() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 2000);
    return () => clearTimeout(timer);
  }, [search]);

  const queryParams = new URLSearchParams();
  if (debouncedSearch) queryParams.set("search", debouncedSearch);
  if (statusFilter !== "ALL") queryParams.set("status", statusFilter);
  if (dateFilter) queryParams.set("date", dateFilter);
  queryParams.set("page", String(page));
  queryParams.set("limit", "10");

  const bookingsKey = `/api/bookings?${queryParams.toString()}`;

  const {
    data: bookingsData,
    isLoading: loadingBookings,
    isValidating,
  } = useSWR<BookingsApiPayload>(bookingsKey, swrFetcher, {
    refreshInterval: 5000,
    keepPreviousData: true,
  });

  const {
    days: festivalDays,
    pricing: festivalPricing,
    allowAllDaysAfterStart,
    refreshFestival,
  } = useFestivalSchedule();

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <AdminSubNav />

      <div>
        <h1 className="text-2xl font-extrabold text-ink">
          Admin Master Dashboard
        </h1>
        <p className="text-xs text-ink-muted">
          Live multi-gate telemetry &amp; booking controls (SWR 5s sync)
        </p>
      </div>

      {loadingBookings && !bookingsData ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-edge bg-surface-card">
          <Loader2 className="h-7 w-7 animate-spin text-brand" />
        </div>
      ) : bookingsData ? (
        <>
          <AdminStatsCards kpis={bookingsData.kpis} />
          <GateTrafficBar
            gates={bookingsData.gateTraffic}
            activeDate={bookingsData.kpis.activeDate}
          />
          {festivalDays.length > 0 && (
            <FestivalDatesManager
              days={festivalDays}
              allowAllDaysAfterStart={allowAllDaysAfterStart}
              onUpdated={() => refreshFestival()}
            />
          )}
          <AdminPricingManager
            pricing={festivalPricing}
            onUpdated={() => refreshFestival()}
          />
          <BookingsTable
            bookings={bookingsData.bookings}
            festivalDays={festivalDays}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
            dateFilter={dateFilter}
            onDateChange={(val) => {
              setDateFilter(val);
              setPage(1);
            }}
            pagination={bookingsData.pagination}
            onPageChange={setPage}
            isRefreshing={isValidating}
          />
        </>
      ) : null}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AuthGuard
      allowedRoles={["ADMIN"]}
      title="Admin Authentication Required"
      description="Sign in with an Admin account to view live festival metrics and bookings."
    >
      <AdminDashboardContent />
    </AuthGuard>
  );
}
