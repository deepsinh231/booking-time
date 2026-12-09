"use client";

import { CreditCard, Loader2, QrCode, Smartphone, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";
import { ApiClientError } from "@/lib/apiClient";
import {
  buildBookingItemsPayload,
  type PassQuantities,
} from "@/lib/bookingUtils";
import { apiService } from "@/lib/services/apiService";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResetBooking?: () => void;
  selectedDates: string[];
  quantities: PassQuantities;
  dandiyaCount: number;
  grandTotal: number;
}

export function CheckoutModal({
  isOpen,
  onClose,
  onResetBooking,
  selectedDates,
  quantities,
  dandiyaCount,
  grandTotal,
}: CheckoutModalProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [payerName, setPayerName] = useState("");
  const [payerPhone, setPayerPhone] = useState("");
  const [payerEmail, setPayerEmail] = useState("");
  const [passDeliveryType, setPassDeliveryType] = useState<
    "DIGITAL_ONLY" | "PHYSICAL_PICKUP"
  >("DIGITAL_ONLY");
  const [isAdultConfirmed, setIsAdultConfirmed] = useState(false);
  const [payTab, setPayTab] = useState<"CARD" | "UPI">("CARD");
  const [upiId, setUpiId] = useState("devotee@upi");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (payerName.trim().length < 2) {
      errs.payerName = "Please enter your full name (at least 2 characters).";
    }
    if (!/^\d{10}$/.test(payerPhone.trim())) {
      errs.payerPhone = "Please enter a valid 10-digit mobile number.";
    }
    if (
      payerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail.trim())
    ) {
      errs.payerEmail = "Please enter a valid email address.";
    }
    if (!isAdultConfirmed) {
      errs.isAdultConfirmed = "You must confirm that you are 18 years or older.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await apiService.bookings.create({
        items: buildBookingItemsPayload(quantities, selectedDates),
        dandiyaCount,
        payerName: payerName.trim(),
        payerPhone: payerPhone.trim(),
        payerEmail: payerEmail.trim() || undefined,
        isAdultConfirmed,
        source: "ONLINE",
        passDeliveryType,
        paymentMethod: "ONLINE_MOCK",
      });

      showToast("Booking confirmed! Opening your pass...", "success");
      setPayerName("");
      setPayerPhone("");
      setPayerEmail("");
      setIsAdultConfirmed(false);
      onResetBooking?.();
      onClose();
      router.push(`/booking/${res.data.booking.bookingCode}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        const nextErrs: Record<string, string> = {};
        for (const fe of err.fieldErrors) {
          nextErrs[fe.field] = fe.message;
        }
        setFieldErrors(nextErrs);
        showToast(err.message, "error");
      } else {
        showToast("Unable to complete booking. Please try again.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex min-h-full items-center justify-center py-4">
        <div className="w-full max-w-lg rounded-2xl border border-edge bg-surface-card p-6 shadow-xl">
          <div className="mb-4 flex items-center justify-between border-b border-edge pb-3">
            <h3 className="text-lg font-bold text-ink">
              Checkout &amp; Confirm Pass
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
              aria-label="Close checkout"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink-muted">
                Payer Full Name *
              </label>
              <input
                type="text"
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                placeholder="e.g., Rahul Patel"
                className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
              {fieldErrors.payerName && (
                <p className="mt-1 text-xs text-danger">
                  {fieldErrors.payerName}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-muted">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={payerPhone}
                  onChange={(e) =>
                    setPayerPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="10-digit mobile e.g., 9876543210"
                  className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
                {fieldErrors.payerPhone && (
                  <p className="mt-1 text-xs text-danger">
                    {fieldErrors.payerPhone}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-muted">
                  Email for PDF <span className="font-normal opacity-75">(Optional)</span>
                </label>
                <input
                  type="email"
                  value={payerEmail}
                  onChange={(e) => setPayerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
                />
                {fieldErrors.payerEmail && (
                  <p className="mt-1 text-xs text-danger">
                    {fieldErrors.payerEmail}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-muted">
                Pass Delivery Option
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPassDeliveryType("DIGITAL_ONLY")}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left ${
                    passDeliveryType === "DIGITAL_ONLY"
                      ? "border-brand bg-brand-soft"
                      : "border-edge bg-surface-card hover:bg-surface-muted"
                  }`}
                >
                  <QrCode className="mt-0.5 h-4 w-4 text-brand" />
                  <div>
                    <p className="text-xs font-bold text-ink">Digital E-Pass</p>
                    <p className="text-[11px] text-ink-muted">
                      Instant QR &amp; PDF on mobile
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPassDeliveryType("PHYSICAL_PICKUP")}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left ${
                    passDeliveryType === "PHYSICAL_PICKUP"
                      ? "border-brand bg-brand-soft"
                      : "border-edge bg-surface-card hover:bg-surface-muted"
                  }`}
                >
                  <CreditCard className="mt-0.5 h-4 w-4 text-accent" />
                  <div>
                    <p className="text-xs font-bold text-ink">
                      Physical Pass Pickup
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      Collect printed badge at counter
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-edge bg-surface-muted p-3.5">
              <div className="mb-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setPayTab("CARD")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
                    payTab === "CARD"
                      ? "bg-surface-card text-ink shadow-xs"
                      : "text-ink-muted"
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Credit / Debit Card
                </button>
                <button
                  type="button"
                  onClick={() => setPayTab("UPI")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
                    payTab === "UPI"
                      ? "bg-surface-card text-ink shadow-xs"
                      : "text-ink-muted"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  UPI / Instant Pay
                </button>
              </div>

              {payTab === "CARD" ? (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <input
                    type="text"
                    readOnly
                    value="4242 •••• •••• 4242"
                    className="col-span-3 rounded-lg border border-edge bg-surface-card px-3 py-2 text-ink"
                  />
                  <input
                    type="text"
                    readOnly
                    value="12/28"
                    className="col-span-2 rounded-lg border border-edge bg-surface-card px-3 py-2 text-ink"
                  />
                  <input
                    type="text"
                    readOnly
                    value="123"
                    className="rounded-lg border border-edge bg-surface-card px-3 py-2 text-ink"
                  />
                </div>
              ) : (
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full rounded-lg border border-edge bg-surface-card px-3 py-2 text-xs text-ink"
                />
              )}
            </div>

            <div>
              <label className="flex items-start gap-2.5 text-xs text-ink-muted">
                <input
                  type="checkbox"
                  checked={isAdultConfirmed}
                  onChange={(e) => setIsAdultConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-edge text-brand focus:ring-brand"
                />
                <span>
                  I confirm that I am <strong className="text-ink">18 years of age or older</strong>.
                </span>
              </label>
              {fieldErrors.isAdultConfirmed && (
                <p className="mt-1 text-xs text-danger">
                  {fieldErrors.isAdultConfirmed}
                </p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 rounded-xl border border-edge bg-surface-card px-4 py-2.5 text-sm font-semibold text-ink hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Pay ${grandTotal} &amp; Confirm Booking
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
