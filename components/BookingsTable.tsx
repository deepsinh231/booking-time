"use client";

import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  ExternalLink,
  FileDown,
  Loader2,
  Search,
} from "lucide-react";
import Link from "next/link";
import type { BookingDetail } from "@/components/DigitalPassCard";
import type { FestivalDayItem } from "@/components/TicketBuilder";

interface BookingsTableProps {
  bookings: BookingDetail[];
  festivalDays: FestivalDayItem[];
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: string;
  onStatusChange: (val: string) => void;
  dateFilter: string;
  onDateChange: (val: string) => void;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  onPageChange?: (page: number) => void;
  isRefreshing?: boolean;
}

export function BookingsTable({
  bookings,
  festivalDays,
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  dateFilter,
  onDateChange,
  pagination,
  onPageChange,
  isRefreshing = false,
}: BookingsTableProps) {
  const handleExportCsv = () => {
    const header = [
      "BookingCode",
      "PayerName",
      "Phone",
      "Source",
      "DeliveryType",
      "PhysicalPassCode",
      "TotalAmount",
      "DandiyaCount",
      "CheckedInDates",
    ];

    const rows = bookings.map((b) => [
      b.bookingCode,
      `"${b.payerName.replace(/"/g, '""')}"`,
      b.payerPhone,
      b.source,
      b.passDeliveryType,
      b.physicalPassCode ?? "",
      b.totalAmount.toString(),
      b.dandiyaCount.toString(),
      `"${b.checkedInDates.join(";")}"`,
    ]);

    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `garba-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-ink-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search Booking ID, Physical ID, Name, or Phone (2s debounce)"
            className="w-full rounded-xl border border-edge bg-surface py-2.5 pr-3.5 pl-10 text-sm text-ink focus:border-brand focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isRefreshing && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-brand">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Updating...
            </span>
          )}
          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value)}
            aria-label="Filter by pass status"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="ALL">All Bookings</option>
            <option value="DIGITAL_ONLY">Digital Only</option>
            <option value="PHYSICAL_PENDING">Physical Pending</option>
            <option value="PHYSICAL_ISSUED">Physical Issued</option>
            <option value="CHECKED_IN_TODAY">Checked-In Today</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => onDateChange(e.target.value)}
            aria-label="Filter by festival date"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-semibold text-ink"
          >
            <option value="">All Dates</option>
            {festivalDays.map((d) => (
              <option key={d.date} value={d.date}>
                {d.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-edge-warm bg-accent-soft px-3.5 py-2 text-xs font-bold text-ink hover:opacity-90"
          >
            <FileDown className="h-4 w-4 text-accent" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead>
            <tr className="border-b border-edge text-ink-muted">
              <th className="py-2.5 pr-3 font-semibold">Booking ID</th>
              <th className="py-2.5 pr-3 font-semibold">Payer &amp; Phone</th>
              <th className="py-2.5 pr-3 font-semibold">Source</th>
              <th className="py-2.5 pr-3 font-semibold">Pass Status</th>
              <th className="py-2.5 pr-3 font-semibold">Dandiya</th>
              <th className="py-2.5 pr-3 font-semibold">Total</th>
              <th className="py-2.5 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-edge">
            {bookings.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 text-center text-sm text-ink-muted"
                >
                  No bookings found for the selected filters.
                </td>
              </tr>
            ) : (
              bookings.map((b) => (
                <tr key={b.id} className="hover:bg-surface-muted/50">
                  <td className="py-3 pr-3 font-mono font-bold text-ink">
                    {b.bookingCode}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-ink">{b.payerName}</p>
                    <p className="text-[11px] text-ink-muted">{b.payerPhone}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink">
                      {b.source}
                    </span>
                  </td>
                  <td className="py-3 pr-3">
                    {b.physicalPassCode ? (
                      <span className="rounded-md bg-success-soft px-2 py-0.5 font-mono text-[11px] font-bold text-success">
                        {b.physicalPassCode}
                      </span>
                    ) : b.passDeliveryType === "PHYSICAL_PICKUP" ? (
                      <span className="rounded-md bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning">
                        Pickup Pending
                      </span>
                    ) : (
                      <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                        Digital QR
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-3 text-ink">
                    {b.dandiyaCount} {b.dandiyaGiven ? "(Given)" : ""}
                  </td>
                  <td className="py-3 pr-3 font-bold text-ink">
                    ${b.totalAmount}
                  </td>
                  <td className="py-3">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/booking/${b.bookingCode}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-2 py-1 text-[11px] font-semibold text-ink hover:bg-surface-muted"
                      >
                        <ExternalLink className="h-3 w-3" />
                        View
                      </Link>
                      <a
                        href={`/api/pass-pdf?code=${encodeURIComponent(b.bookingCode)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-2 py-1 text-[11px] font-semibold text-ink hover:bg-surface-muted"
                      >
                        <Download className="h-3 w-3" />
                        PDF
                      </a>
                      {!b.physicalPassCode && b.items.length > 0 && (
                        <Link
                          href={`/admin/physical?code=${encodeURIComponent(b.bookingCode)}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-brand px-2 py-1 text-[11px] font-semibold text-brand-ink hover:bg-brand-hover"
                        >
                          <CreditCard className="h-3 w-3" />
                          Issue Card
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-3">
          <p className="text-xs text-ink-muted">
            Showing {bookings.length} of {pagination.total} bookings (10 per page)
          </p>
          {pagination.totalPages > 1 && onPageChange && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1 || isRefreshing}
                onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Previous
              </button>
              <span className="text-xs font-semibold text-ink-muted">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages || isRefreshing}
                onClick={() =>
                  onPageChange(
                    Math.min(pagination.totalPages, pagination.page + 1)
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
