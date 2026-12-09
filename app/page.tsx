"use client";

import type { PassType } from "@prisma/client";
import { Loader2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CheckoutModal } from "@/components/CheckoutModal";
import { PriceSummaryCard } from "@/components/PriceSummaryCard";
import { TicketBuilder } from "@/components/TicketBuilder";
import { useToast } from "@/components/ToastProvider";
import { useFestivalSchedule } from "@/hooks/useFestival";
import {
  clearBookingDraft,
  loadValidatedBookingDraft,
  saveBookingDraft,
} from "@/lib/bookingStorage";
import {
  applyFamilyPassSavings,
  computeQuantitiesTotals,
  INITIAL_QUANTITIES,
  type PassQuantities,
} from "@/lib/bookingUtils";

export default function HomePage() {
  const { showToast } = useToast();
  const {
    days: festivalDays,
    pricing,
    allowAllDaysAfterStart,
    isLoading: loading,
  } = useFestivalSchedule();
  const [selectedDatesOverride, setSelectedDatesOverride] = useState<
    string[] | null
  >(null);
  const [quantities, setQuantities] =
    useState<PassQuantities>(INITIAL_QUANTITIES);
  const [dandiyaCount, setDandiyaCount] = useState(0);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const defaultBookable = festivalDays.find((d) => d.isBookable)?.date;
  const selectedDates = useMemo(
    () => selectedDatesOverride ?? (defaultBookable ? [defaultBookable] : []),
    [selectedDatesOverride, defaultBookable]
  );

  useEffect(() => {
    if (loading || festivalDays.length === 0 || hydrated) return;
    let active = true;

    Promise.resolve().then(() => {
      if (!active) return;
      const draft = loadValidatedBookingDraft(
        festivalDays,
        allowAllDaysAfterStart
      );
      if (draft) {
        setSelectedDatesOverride(draft.selectedDates);
        setQuantities(draft.quantities);
        setDandiyaCount(draft.dandiyaCount);
      }
      setHydrated(true);
    });

    return () => {
      active = false;
    };
  }, [loading, festivalDays, allowAllDaysAfterStart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveBookingDraft({
      selectedDates,
      quantities,
      dandiyaCount,
    });
  }, [hydrated, selectedDates, quantities, dandiyaCount]);

  const normalizeQuantitiesAndResetExtras = (next: PassQuantities) => {
    const guardianCount =
      next.ALL_DAYS_ADULT +
      next.ALL_DAYS_CHILD +
      next.DAY_ADULT +
      next.DAY_CHILD +
      next.FAMILY_PASS;
    if (guardianCount === 0) {
      return { ...next, UNDER_5: 0 };
    }
    return next;
  };

  const handleChangeDates = (nextDates: string[]) => {
    setSelectedDatesOverride(nextDates);
    if (nextDates.length === 0) {
      setQuantities((prev) =>
        normalizeQuantitiesAndResetExtras({
          ...prev,
          DAY_ADULT: 0,
          DAY_CHILD: 0,
          FAMILY_PASS: 0,
        })
      );
    }
  };

  const handleChangeQuantity = (passType: PassType, nextQty: number) => {
    setQuantities((prev) =>
      normalizeQuantitiesAndResetExtras({ ...prev, [passType]: nextQty })
    );
  };

  const handleApplyFamilySavings = () => {
    setQuantities((prev) => applyFamilyPassSavings(prev).updated);
    showToast("Converted to Family Pass — saving $6/day!", "success");
  };

  const { grandTotal } = computeQuantitiesTotals(
    quantities,
    selectedDates,
    dandiyaCount,
    pricing
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="mb-6 rounded-2xl border border-edge-warm bg-surface-card p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-accent">
          <Sparkles className="h-4 w-4" />
          Navratri 2026 Digital &amp; Physical Ticketing
        </div>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Book Your Shree Temple Garba Passes
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Choose upcoming festival dates, add single-day, all-days, or Family
          Passes, and get your instant QR pass.
        </p>
      </div>

      {loading ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-edge bg-surface-card">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <TicketBuilder
              festivalDays={festivalDays}
              pricing={pricing}
              allowAllDaysAfterStart={allowAllDaysAfterStart}
              selectedDates={selectedDates}
              onChangeDates={handleChangeDates}
              quantities={quantities}
              onChangeQuantity={handleChangeQuantity}
              onApplyFamilySavings={handleApplyFamilySavings}
              dandiyaCount={dandiyaCount}
              onChangeDandiya={setDandiyaCount}
            />
          </div>

          <div className="lg:col-span-4">
            <PriceSummaryCard
              selectedDates={selectedDates}
              quantities={quantities}
              dandiyaCount={dandiyaCount}
              pricing={pricing}
              onProceed={() => setCheckoutOpen(true)}
            />
          </div>
        </div>
      )}

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onResetBooking={() => {
          clearBookingDraft();
          setQuantities(INITIAL_QUANTITIES);
          setDandiyaCount(0);
          setSelectedDatesOverride([]);
        }}
        selectedDates={selectedDates}
        quantities={quantities}
        dandiyaCount={dandiyaCount}
        grandTotal={grandTotal}
      />
    </div>
  );
}
