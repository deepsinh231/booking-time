"use client";

import { ArrowRight, Receipt } from "lucide-react";
import { AppButton } from "@/components/ui/AppButton";
import {
  computeQuantitiesTotals,
  type PassQuantities,
} from "@/lib/bookingUtils";
import type { FestivalPricingConfig } from "@/lib/services/apiService";

interface PriceSummaryCardProps {
  selectedDates: string[];
  quantities: PassQuantities;
  dandiyaCount: number;
  pricing?: FestivalPricingConfig;
  ctaLabel?: string;
  onProceed: () => void;
}

export function PriceSummaryCard({
  selectedDates,
  quantities,
  dandiyaCount,
  pricing,
  ctaLabel = "Proceed to Checkout",
  onProceed,
}: PriceSummaryCardProps) {
  const { lineItems, headcount, grandTotal } = computeQuantitiesTotals(
    quantities,
    selectedDates,
    dandiyaCount,
    pricing
  );

  return (
    <aside className="rounded-2xl border border-edge-warm bg-surface-card p-5 shadow-sm lg:sticky lg:top-20">
      <div className="mb-4 flex items-center gap-2 border-b border-edge pb-3">
        <Receipt className="h-5 w-5 text-brand" />
        <h2 className="text-base font-bold text-ink">Price Summary</h2>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
          Adults: {headcount.adults}
        </span>
        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
          Kids 5–11: {headcount.children}
        </span>
        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-semibold text-ink">
          Under-5: {headcount.under5}
        </span>
      </div>

      {headcount.total === 0 && dandiyaCount > 0 && (
        <div className="mb-4 rounded-xl border border-edge-warm bg-accent-soft px-3 py-2 text-xs font-semibold text-accent">
          Dandiya-Only Order (No entry pass included)
        </div>
      )}

      {selectedDates.length > 0 && headcount.total > 0 && (
        <div className="mb-4">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Selected Dates ({selectedDates.length})
          </p>
          <div className="flex flex-wrap gap-1">
            {selectedDates.map((d) => (
              <span
                key={d}
                className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent"
              >
                {d}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2 border-t border-edge pt-3 text-sm">
        {lineItems.length === 0 ? (
          <p className="text-xs text-ink-muted">
            Select passes on the left to see your itemized summary.
          </p>
        ) : (
          lineItems.map((item) => (
            <div key={item.label} className="flex justify-between gap-2">
              <span className="text-ink-muted">{item.label}</span>
              <span className="font-semibold text-ink">${item.amount}</span>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-edge pt-4">
        <span className="text-sm font-bold text-ink">Grand Total</span>
        <span className="text-2xl font-extrabold text-brand">${grandTotal}</span>
      </div>

      <div className="mt-4">
        <AppButton
          label={ctaLabel}
          variant="primary"
          size="lg"
          width="100%"
          isDisabled={headcount.total === 0 && dandiyaCount === 0}
          endContent={<ArrowRight className="h-4 w-4" />}
          onClick={onProceed}
        />
      </div>
    </aside>
  );
}
