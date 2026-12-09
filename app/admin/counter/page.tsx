"use client";

import type { PassType } from "@prisma/client";
import { Loader2, Printer } from "lucide-react";
import QRCode from "qrcode";
import { Suspense, useState, type FormEvent } from "react";
import { AdminSubNav } from "@/components/AdminSubNav";
import { AuthGuard } from "@/components/AuthGuard";
import { PriceSummaryCard } from "@/components/PriceSummaryCard";
import { TicketBuilder } from "@/components/TicketBuilder";
import { useToast } from "@/components/ToastProvider";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { useFestivalSchedule } from "@/hooks/useFestival";
import { ApiClientError } from "@/lib/apiClient";
import {
  applyFamilyPassSavings,
  buildBookingItemsPayload,
  INITIAL_QUANTITIES,
  type PassQuantities,
} from "@/lib/bookingUtils";
import { apiService } from "@/lib/services/apiService";

function AdminCounterContent() {
  const { showToast } = useToast();
  const {
    days: festivalDays,
    pricing,
    allowAllDaysAfterStart,
  } = useFestivalSchedule();
  const [selectedDatesOverride, setSelectedDatesOverride] = useState<
    string[] | null
  >(null);
  const [quantities, setQuantities] =
    useState<PassQuantities>(INITIAL_QUANTITIES);
  const [dandiyaCount, setDandiyaCount] = useState(0);

  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "COUNTER_CASH" | "COUNTER_UPI"
  >("COUNTER_CASH");
  const [issuanceMode, setIssuanceMode] = useState<"DIGITAL" | "PHYSICAL">(
    "DIGITAL"
  );
  const [physicalCardId, setPhysicalCardId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [receipt, setReceipt] = useState<{
    bookingCode: string;
    payerName: string;
    totalAmount: number;
    physicalPassCode: string | null;
    qrDataUrl: string;
  } | null>(null);

  const defaultBookable = festivalDays.find((d) => d.isBookable)?.date;
  const selectedDates =
    selectedDatesOverride ?? (defaultBookable ? [defaultBookable] : []);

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

  const handleChangeQuantity = (type: PassType, nextQty: number) => {
    setQuantities((prev) =>
      normalizeQuantitiesAndResetExtras({ ...prev, [type]: nextQty })
    );
  };

  const handleApplyFamilySavings = () => {
    setQuantities((prev) => applyFamilyPassSavings(prev).updated);
    showToast("Family Pass savings applied!", "success");
  };

  const resetOrder = () => {
    setQuantities(INITIAL_QUANTITIES);
    setDandiyaCount(0);
    setVisitorName("");
    setVisitorPhone("");
    setVisitorEmail("");
    setPhysicalCardId("");
    setReceipt(null);
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (
      visitorName.trim().length < 2 ||
      !/^\d{10}$/.test(visitorPhone.trim())
    ) {
      showToast("Enter valid Visitor Name and 10-digit Mobile Number.", "error");
      return;
    }
    if (issuanceMode === "PHYSICAL" && physicalCardId.trim().length < 4) {
      showToast("Enter the Physical Card ID to bind.", "error");
      return;
    }

    const items = buildBookingItemsPayload(quantities, selectedDates);
    if (items.length === 0 && dandiyaCount <= 0) {
      showToast("Select at least one pass or Dandiya sticks.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiService.bookings.create({
        items,
        dandiyaCount,
        payerName: visitorName.trim(),
        payerPhone: visitorPhone.trim(),
        payerEmail: visitorEmail.trim() || undefined,
        isAdultConfirmed: true,
        source: "TEMPLE_COUNTER",
        passDeliveryType:
          issuanceMode === "PHYSICAL" ? "PHYSICAL_PICKUP" : "DIGITAL_ONLY",
        paymentMethod,
        physicalPassCode:
          issuanceMode === "PHYSICAL" ? physicalCardId.trim() : undefined,
      });

      const qrUrl = `${window.location.origin}/gate?token=${res.data.booking.qrToken}`;
      const qrDataUrl = await QRCode.toDataURL(qrUrl, {
        errorCorrectionLevel: "H",
        width: 220,
      });

      setReceipt({
        bookingCode: res.data.booking.bookingCode,
        payerName: res.data.booking.payerName,
        totalAmount: res.data.booking.totalAmount,
        physicalPassCode: res.data.booking.physicalPassCode,
        qrDataUrl,
      });
      showToast("Walk-in booking confirmed!", "success");
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to create booking.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <AdminSubNav />

      <h1 className="print:hidden mb-4 text-2xl font-extrabold text-ink">
        Temple Counter Walk-In POS
      </h1>

      <div className="print:hidden grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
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

        <div className="space-y-4 lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-2xl border border-edge bg-surface-card p-5 shadow-xs"
          >
            <h2 className="text-base font-bold text-ink">
              Visitor &amp; Payment Details
            </h2>

            <AppInput
              label="Visitor Full Name"
              isRequired
              value={visitorName}
              onChange={setVisitorName}
              placeholder="Visitor Full Name"
            />
            <AppInput
              label="Mobile Number"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              isRequired
              value={visitorPhone}
              onChange={(val) => setVisitorPhone(val.replace(/\D/g, "").slice(0, 10))}
              placeholder="10-digit mobile e.g., 9876543210"
            />
            <AppInput
              label="Email (Optional for SMTP PDF)"
              type="email"
              isOptional
              value={visitorEmail}
              onChange={setVisitorEmail}
              placeholder="you@example.com"
            />

            <div className="grid grid-cols-2 gap-2">
              <AppButton
                label="Cash Received"
                variant={
                  paymentMethod === "COUNTER_CASH" ? "primary" : "secondary"
                }
                size="md"
                width="100%"
                onClick={() => setPaymentMethod("COUNTER_CASH")}
              />
              <AppButton
                label="Counter UPI"
                variant={
                  paymentMethod === "COUNTER_UPI" ? "primary" : "secondary"
                }
                size="md"
                width="100%"
                onClick={() => setPaymentMethod("COUNTER_UPI")}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <AppButton
                label="Printable Receipt"
                variant={issuanceMode === "DIGITAL" ? "primary" : "secondary"}
                size="md"
                width="100%"
                onClick={() => setIssuanceMode("DIGITAL")}
              />
              <AppButton
                label="Assign Physical Card"
                variant={issuanceMode === "PHYSICAL" ? "primary" : "secondary"}
                size="md"
                width="100%"
                onClick={() => setIssuanceMode("PHYSICAL")}
              />
            </div>

            {issuanceMode === "PHYSICAL" && (
              <AppInput
                label="Physical Card ID"
                isRequired
                value={physicalCardId}
                onChange={(val) => setPhysicalCardId(val.toUpperCase())}
                placeholder="e.g., PHY-4M8R9W2T"
              />
            )}
          </form>

          <PriceSummaryCard
            selectedDates={selectedDates}
            quantities={quantities}
            dandiyaCount={dandiyaCount}
            pricing={pricing}
            ctaLabel={
              submitting ? "Confirming..." : "Confirm Walk-In Booking"
            }
            onProceed={() => handleSubmit()}
          />
        </div>
      </div>

      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:static print:bg-white">
          <div className="w-full max-w-sm rounded-2xl border border-edge bg-surface-card p-6 text-center shadow-xl print:border-0 print:shadow-none">
            <p className="text-xs font-bold uppercase tracking-wider text-accent">
              Shree Temple Garba 2026
            </p>
            <h3 className="mt-1 font-mono text-2xl font-extrabold text-ink">
              {receipt.bookingCode}
            </h3>
            <p className="text-sm font-semibold text-ink">{receipt.payerName}</p>
            {receipt.physicalPassCode && (
              <p className="mt-1 font-mono text-xs font-bold text-success">
                Physical Card: {receipt.physicalPassCode}
              </p>
            )}

            <div className="my-4 flex justify-center rounded-xl bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={receipt.qrDataUrl}
                alt="Walk-in QR"
                className="h-40 w-40"
              />
            </div>

            <p className="text-base font-extrabold text-brand">
              Paid: ${receipt.totalAmount}
            </p>

            <div className="print:hidden mt-5 flex gap-2">
              <AppButton
                label="Print Receipt"
                variant="secondary"
                size="md"
                width="100%"
                icon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              />
              <AppButton
                label="Next Walk-In"
                variant="primary"
                size="md"
                width="100%"
                onClick={resetOrder}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminCounterPage() {
  return (
    <AuthGuard allowedRoles={["ADMIN"]} title="Admin Access Only">
      <Suspense
        fallback={
          <div className="flex min-h-[280px] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-brand" />
          </div>
        }
      >
        <AdminCounterContent />
      </Suspense>
    </AuthGuard>
  );
}
