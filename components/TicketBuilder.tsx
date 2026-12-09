"use client";

import { Calendar, Minus, Plus, Sparkles, Users, X } from "lucide-react";
import type { PassType } from "@prisma/client";
import { useState, type FormEvent } from "react";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import type { PassQuantities } from "@/lib/bookingUtils";
import {
  DANDIYA_STICK_PRICE,
  PASS_UNIT_PRICES,
} from "@/lib/config/festivalConfig";
import type {
  FestivalDayItem,
  FestivalPricingConfig,
} from "@/lib/services/apiService";

export type { FestivalDayItem, PassQuantities };

interface TicketBuilderProps {
  festivalDays: FestivalDayItem[];
  pricing?: FestivalPricingConfig;
  allowAllDaysAfterStart?: boolean;
  selectedDates: string[];
  onChangeDates: (dates: string[]) => void;
  quantities: PassQuantities;
  onChangeQuantity: (passType: PassType, nextQty: number) => void;
  onApplyFamilySavings: () => void;
  dandiyaCount: number;
  onChangeDandiya: (nextCount: number) => void;
}

const PASS_ROWS: {
  type: PassType;
  title: string;
  subtitle: string;
  unitSuffix: string;
  requiresDate: boolean;
  isAllDays?: boolean;
  badge?: string;
}[] = [
  {
    type: "ALL_DAYS_ADULT",
    title: "All-Days Pass (Adult 12+)",
    subtitle: "Valid for all festival nights",
    unitSuffix: "flat",
    requiresDate: false,
    isAllDays: true,
  },
  {
    type: "ALL_DAYS_CHILD",
    title: "All-Days Pass (Child 5–11)",
    subtitle: "Valid for all festival nights",
    unitSuffix: "flat",
    requiresDate: false,
    isAllDays: true,
  },
  {
    type: "DAY_ADULT",
    title: "Day Pass (Adult 12+)",
    subtitle: "Valid on selected festival date(s)",
    unitSuffix: "/ day",
    requiresDate: true,
  },
  {
    type: "DAY_CHILD",
    title: "Day Pass (Child 5–11)",
    subtitle: "Valid on selected festival date(s)",
    unitSuffix: "/ day",
    requiresDate: true,
  },
  {
    type: "FAMILY_PASS",
    title: "Family Pass (2 Adults + 2 Children)",
    subtitle: "Best value bundle per selected day",
    unitSuffix: "/ day",
    requiresDate: true,
    badge: "Best Value",
  },
  {
    type: "UNDER_5",
    title: "Kids Under 5",
    subtitle: "Free entry (recorded for gate capacity)",
    unitSuffix: "Free",
    requiresDate: false,
  },
];

export function TicketBuilder({
  festivalDays,
  pricing,
  allowAllDaysAfterStart = false,
  selectedDates,
  onChangeDates,
  quantities,
  onChangeQuantity,
  onApplyFamilySavings,
  dandiyaCount,
  onChangeDandiya,
}: TicketBuilderProps) {
  const [bulkModal, setBulkModal] = useState<{
    type: PassType;
    title: string;
    value: string;
  } | null>(null);

  const passPrices = pricing?.passes ?? PASS_UNIT_PRICES;
  const dandiyaPrice = pricing?.dandiyaStickPerPair ?? DANDIYA_STICK_PRICE;
  const bookableDates = festivalDays
    .filter((d) => d.isBookable)
    .map((d) => d.date);
  const hasPastDays = festivalDays.some((d) => d.isPast);

  const toggleDate = (date: string) => {
    if (selectedDates.includes(date)) {
      onChangeDates(selectedDates.filter((d) => d !== date));
    } else {
      onChangeDates([...selectedDates, date].sort());
    }
  };

  const paidOrGuardianCount =
    quantities.ALL_DAYS_ADULT +
    quantities.ALL_DAYS_CHILD +
    quantities.DAY_ADULT +
    quantities.DAY_CHILD +
    quantities.FAMILY_PASS;
  const perDaySaving =
    2 * passPrices.DAY_ADULT +
    2 * passPrices.DAY_CHILD -
    passPrices.FAMILY_PASS;
  const totalSaving = perDaySaving * selectedDates.length;

  const canSuggestFamilySavings =
    perDaySaving > 0 &&
    quantities.DAY_ADULT >= 2 &&
    quantities.DAY_CHILD >= 2 &&
    selectedDates.length > 0;

  const visiblePassRows = PASS_ROWS.filter(
    (row) => row.type !== "UNDER_5" || paidOrGuardianCount > 0
  );

  const handleBulkSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!bulkModal) return;
    const parsed = Number(bulkModal.value || "0");
    if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 100) {
      onChangeQuantity(bulkModal.type, parsed);
    }
    setBulkModal(null);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-edge-warm bg-surface-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-brand" />
            <h2 className="text-base font-bold text-ink sm:text-lg">
              1. Select Festival Dates
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onChangeDates(bookableDates)}
              disabled={bookableDates.length === 0}
              className="rounded-lg border border-edge-warm bg-accent-soft px-3 py-1.5 text-xs font-semibold text-ink hover:opacity-90 disabled:opacity-50"
            >
              Select All ({bookableDates.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeDates([])}
              className="rounded-lg border border-edge bg-surface-muted px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Clear Dates
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {festivalDays.map((day) => {
            const isSelected = selectedDates.includes(day.date);
            return (
              <button
                key={day.date}
                type="button"
                disabled={!day.isBookable}
                onClick={() => toggleDate(day.date)}
                className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
                  !day.isBookable
                    ? "cursor-not-allowed border-edge bg-surface-muted text-ink-muted opacity-60"
                    : isSelected
                      ? "border-brand bg-brand text-brand-ink shadow-sm"
                      : "border-edge bg-surface-card text-ink hover:border-edge-warm hover:bg-accent-soft/40"
                }`}
              >
                <span className="text-xs font-bold">{day.label}</span>
                <span
                  className={`mt-0.5 text-[11px] ${
                    isSelected ? "opacity-90" : "text-ink-muted"
                  }`}
                >
                  {day.isPast
                    ? "Date Passed"
                    : !day.isActive
                      ? "Closed"
                      : day.date}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-edge-warm bg-surface-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand" />
            <h2 className="text-base font-bold text-ink sm:text-lg">
              2. Choose Passes
            </h2>
          </div>
          <span className="text-[11px] text-ink-muted">
            Double-click any pass row to enter quantity
          </span>
        </div>

        {canSuggestFamilySavings && (
          <div className="mb-4 flex flex-col justify-between gap-3 rounded-xl border border-success/40 bg-success-soft p-3.5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <p className="text-sm font-medium text-ink">
                <strong>Save ${totalSaving}!</strong> Convert 2 Adults + 2
                Children into a <strong>Family Pass</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={onApplyFamilySavings}
              className="shrink-0 rounded-lg bg-success px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
            >
              Apply Family Pass (Save ${perDaySaving}/day)
            </button>
          </div>
        )}

        <div className="divide-y divide-edge">
          {visiblePassRows.map((row) => {
            const allDaysLocked =
              Boolean(row.isAllDays) && hasPastDays && !allowAllDaysAfterStart;
            const noDatesLocked = row.requiresDate && selectedDates.length === 0;
            const disabled = allDaysLocked || noDatesLocked;
            const qty = quantities[row.type];

            return (
              <div
                key={row.type}
                onDoubleClick={() => {
                  if (!disabled) {
                    setBulkModal({
                      type: row.type,
                      title: row.title,
                      value: qty > 0 ? String(qty) : "",
                    });
                  }
                }}
                title={disabled ? undefined : "Double-click to enter quantity"}
                className={`flex select-none items-center justify-between gap-4 py-3.5 ${
                  disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-ink">
                      {row.title}
                    </span>
                    {row.badge && (
                      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                        {row.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-muted">
                    {allDaysLocked
                      ? "Disabled — festival days have already started"
                      : noDatesLocked
                        ? "Select at least 1 upcoming date above to enable"
                        : row.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-brand">
                    ${passPrices[row.type]} {row.unitSuffix}
                  </span>
                  <div className="flex items-center gap-1.5 rounded-xl border border-edge bg-surface-muted p-1">
                    <button
                      type="button"
                      disabled={disabled || qty <= 0}
                      onClick={() =>
                        onChangeQuantity(row.type, Math.max(0, qty - 1))
                      }
                      aria-label={`Decrease ${row.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-card text-ink shadow-xs hover:opacity-80 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-sm font-bold text-ink">
                      {qty}
                    </span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onChangeQuantity(row.type, qty + 1)}
                      aria-label={`Increase ${row.title}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-card text-ink shadow-xs hover:opacity-80 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-edge-warm bg-surface-card p-5 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-ink">
              3. Dandiya Sticks Add-On
            </h2>
            <p className="text-xs text-ink-muted">
              One-time purchase (${dandiyaPrice} / pair) — buy with passes or standalone
            </p>
          </div>

            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-brand">
                ${dandiyaPrice} / pair
              </span>
              <div className="flex items-center gap-1.5 rounded-xl border border-edge bg-surface-muted p-1">
                <button
                  type="button"
                  disabled={dandiyaCount <= 0}
                  onClick={() => onChangeDandiya(Math.max(0, dandiyaCount - 1))}
                  aria-label="Decrease Dandiya sticks"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-card text-ink shadow-xs hover:opacity-80 disabled:opacity-40"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-7 text-center text-sm font-bold text-ink">
                  {dandiyaCount}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeDandiya(dandiyaCount + 1)}
                  aria-label="Increase Dandiya sticks"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-card text-ink shadow-xs hover:opacity-80"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

      {bulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xs rounded-2xl border border-edge bg-surface-card p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">{bulkModal.title}</h3>
              <AppButton
                label="Close"
                variant="ghost"
                size="sm"
                isIconOnly
                icon={<X className="h-4 w-4" />}
                onClick={() => setBulkModal(null)}
              />
            </div>

            <form onSubmit={handleBulkSubmit} className="space-y-3">
              <AppInput
                label="Enter Quantity (0–100)"
                autoFocus
                value={bulkModal.value}
                onChange={(val) => {
                  const digitsOnly = val.replace(/[^\d]/g, "").slice(0, 3);
                  if (!digitsOnly || Number(digitsOnly) <= 100) {
                    setBulkModal((prev) =>
                      prev ? { ...prev, value: digitsOnly } : null
                    );
                  }
                }}
                placeholder="e.g. 10"
              />
              <div className="flex gap-2">
                <AppButton
                  label="Cancel"
                  variant="secondary"
                  size="md"
                  width="100%"
                  onClick={() => setBulkModal(null)}
                />
                <AppButton
                  type="submit"
                  label="Apply"
                  variant="primary"
                  size="md"
                  width="100%"
                />
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
