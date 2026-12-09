"use client";

import { Download, Loader2, Mail, MessageCircle, PlusCircle } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import { DateWiseBreakdown } from "@/components/DateWiseBreakdown";
import { useToast } from "@/components/ToastProvider";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { ApiClientError } from "@/lib/apiClient";
import { computeHeadcountFromItems } from "@/lib/bookingUtils";
import { apiService, type BookingDetail } from "@/lib/services/apiService";

export type { BookingDetail };

const PASS_TYPE_LABELS: Record<string, string> = {
  DAY_ADULT: "Day Pass (Adult 12+)",
  DAY_CHILD: "Day Pass (Child 5–11)",
  ALL_DAYS_ADULT: "All-Days Pass (Adult 12+)",
  ALL_DAYS_CHILD: "All-Days Pass (Child 5–11)",
  FAMILY_PASS: "Family Pass (2 Adults + 2 Children)",
  UNDER_5: "Kids Under 5 (Free)",
};

const SOURCE_LABELS: Record<string, string> = {
  ONLINE: "Online Booking",
  TEMPLE_COUNTER: "Temple Counter POS",
};

const DELIVERY_LABELS: Record<string, string> = {
  DIGITAL_ONLY: "Digital E-Pass",
  PHYSICAL_PICKUP: "Physical Pass Pickup",
};

const PAYMENT_LABELS: Record<string, string> = {
  ONLINE_MOCK: "Online Payment",
  COUNTER_CASH: "Counter Cash",
  COUNTER_UPI: "Counter UPI",
};

function formatShortDate(iso: string): string {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatDateSummary(dates: string[]): string {
  if (dates.length === 0) return "—";
  const sorted = [...dates].sort();
  if (sorted.length > 3) {
    return `${sorted.length} days (${formatShortDate(sorted[0])} – ${formatShortDate(
      sorted[sorted.length - 1]
    )})`;
  }
  return sorted.map(formatShortDate).join(", ");
}

interface DigitalPassCardProps {
  booking: BookingDetail;
  onBookAnother?: () => void;
  isModal?: boolean;
}

export function DigitalPassCard({
  booking,
  onBookAnother,
  isModal = false,
}: DigitalPassCardProps) {
  const { showToast } = useToast();
  const [qrUrl, setQrUrl] = useState<string>("");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailInput, setEmailInput] = useState(booking.payerEmail ?? "");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailAlreadySent, setEmailAlreadySent] = useState(
    Boolean(booking.emailSentAt)
  );

  useEffect(() => {
    const appOrigin =
      typeof window !== "undefined" ? window.location.origin : "";
    const qrPayload = `${appOrigin}/gate?token=${booking.qrToken}`;
    QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "H",
      margin: 1,
      width: 240,
    })
      .then(setQrUrl)
      .catch(() => {});
  }, [booking.qrToken]);

  const { adults, children, under5 } = computeHeadcountFromItems(booking.items);

  const allDates = Array.from(
    new Set(booking.items.flatMap((i) => i.selectedDates))
  ).sort();

  const isPhysicalPickup = booking.passDeliveryType === "PHYSICAL_PICKUP";
  const isDandiyaOnly = booking.items.length === 0 && booking.dandiyaCount > 0;
  const generatedTimeText = booking.createdAt
    ? new Date(booking.createdAt).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });

  const handleSendEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (emailAlreadySent) {
      showToast(
        "Pass email has already been sent for this booking (one-time limit).",
        "error"
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.trim())) {
      showToast("Please enter a valid email address.", "error");
      return;
    }

    setSendingEmail(true);
    try {
      await apiService.bookings.sendPassEmail(
        booking.bookingCode,
        emailInput.trim()
      );
      setEmailAlreadySent(true);
      showToast("Pass PDF sent to email!", "success");
      setShowEmailForm(false);
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Failed to send email.";
      showToast(msg, "error");
    } finally {
      setSendingEmail(false);
    }
  };

  const passUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/booking/${booking.bookingCode}`
      : "";
  const whatsappMessage =
    booking.items.length === 0 && booking.dandiyaCount > 0
      ? `Shree Temple Garba 2026\nBooking: ${booking.bookingCode}\nDandiya Sticks: ${booking.dandiyaCount} pair(s)\nPass: ${passUrl}`
      : `Shree Temple Garba 2026\nBooking: ${booking.bookingCode}\nHeadcount: ${adults} Adults, ${children} Kids, ${under5} U5\nPass: ${passUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  const bannerClass = booking.isDigitalQrRevoked
    ? "bg-danger text-white"
    : isPhysicalPickup
      ? "bg-amber-500 text-white"
      : "bg-emerald-500 text-white";

  const bannerText = booking.isDigitalQrRevoked
    ? `Digital QR Revoked — Physical Pass Issued (${booking.physicalPassCode})`
    : isDandiyaOnly
      ? "Dandiya-Only Order Confirmed! Show this QR at the gate or counter to collect your Dandiya Sticks (No entry pass included)."
      : isPhysicalPickup
        ? "Pickup Pass Ready! Show this QR at the Temple Counter to collect your Physical Pass before entering the gate."
        : "Booking Confirmed! Show this QR code at any temple entry gate.";

  return (
    <div className={isModal ? "w-full max-w-md" : "mx-auto w-full max-w-xl"}>
      <div
        className={`rounded-t-3xl px-5 py-3 text-center text-sm font-semibold ${bannerClass}`}
      >
        {bannerText}
      </div>

      <div className="rounded-b-3xl border border-t-0 border-edge-warm bg-surface-card p-6 shadow-2xl">
        <div className="text-center">
          <div className="text-xs font-semibold tracking-[0.28em] text-accent">
            SHREE TEMPLE GARBA 2026
          </div>
          <div className="mt-1 font-mono text-3xl font-black tracking-wider text-brand">
            {booking.bookingCode}
          </div>
        </div>

        <div className="my-5 grid place-items-center">
          <div className="rounded-2xl border border-edge bg-white p-3.5 shadow-xs">
            {qrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrUrl}
                alt={`QR Code for ${booking.bookingCode}`}
                className="h-44 w-44 object-contain"
              />
            ) : (
              <div className="flex h-44 w-44 items-center justify-center text-xs text-stone-500">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            )}
          </div>
        </div>

        {/* Perforated ticket divider */}
        <div className="relative -mx-6 my-4 flex items-center">
          <span className="h-5 w-5 -translate-x-2.5 rounded-full bg-surface" />
          <span className="flex-1 border-t-2 border-dashed border-edge" />
          <span className="h-5 w-5 translate-x-2.5 rounded-full bg-surface" />
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-ink-muted">Name</dt>
            <dd className="font-semibold text-ink">{booking.payerName}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Mobile</dt>
            <dd className="font-semibold text-ink">{booking.payerPhone}</dd>
          </div>
          {booking.payerEmail && (
            <div className="col-span-2">
              <dt className="text-xs text-ink-muted">Email</dt>
              <dd className="font-semibold text-ink break-all">
                {booking.payerEmail}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-ink-muted">Booking Source</dt>
            <dd className="font-semibold text-ink">
              {SOURCE_LABELS[booking.source] ?? booking.source}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Payment Method</dt>
            <dd className="font-semibold text-ink">
              {PAYMENT_LABELS[booking.paymentMethod] ?? booking.paymentMethod}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Delivery Type</dt>
            <dd className="font-semibold text-ink">
              {DELIVERY_LABELS[booking.passDeliveryType] ??
                booking.passDeliveryType}
            </dd>
          </div>
          {booking.physicalPassCode && (
            <div>
              <dt className="text-xs text-ink-muted">Physical Pass ID</dt>
              <dd className="font-mono font-bold text-brand">
                {booking.physicalPassCode}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-ink-muted">Headcount</dt>
            <dd className="font-semibold text-ink">
              {adults} Adults · {children} Kids · {under5} U5
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Dandiya Sticks</dt>
            <dd className="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
              <span>
                {booking.dandiyaCount > 0
                  ? `${booking.dandiyaCount} pair${booking.dandiyaCount > 1 ? "s" : ""}`
                  : "None"}
              </span>
              {booking.dandiyaCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    booking.dandiyaGiven
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-amber-500/15 text-amber-400"
                  }`}
                >
                  {booking.dandiyaGiven ? "Handed Over" : "Pending Pickup"}
                </span>
              )}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-xs text-ink-muted">Valid Dates</dt>
            <dd className="font-semibold text-ink">
              {isDandiyaOnly
                ? "N/A (Dandiya-Only Order)"
                : formatDateSummary(allDates)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Checked-In Dates</dt>
            <dd className="font-semibold text-ink">
              {isDandiyaOnly
                ? "N/A (No Entry Pass)"
                : booking.checkedInDates.length > 0
                  ? booking.checkedInDates.map(formatShortDate).join(", ")
                  : "Not checked in yet"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-muted">Booked At</dt>
            <dd className="font-semibold text-ink">{generatedTimeText}</dd>
          </div>
        </dl>

        {/* Itemized Pass Breakdown */}
        {booking.items.length > 0 && (
          <div className="mt-4 rounded-2xl border border-edge bg-surface-muted/60 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Pass Breakdown
              </span>
              <span className="text-xs font-semibold text-ink-muted">
                {booking.items.length} item{booking.items.length > 1 ? "s" : ""}
              </span>
            </div>
            <div className="divide-y divide-edge/70">
              {booking.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ink">
                      {item.quantity} ×{" "}
                      {PASS_TYPE_LABELS[item.passType] ?? item.passType}
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-muted">
                      Valid: {formatDateSummary(item.selectedDates)}
                      {typeof item.unitPrice === "number" && item.unitPrice > 0
                        ? ` · $${item.unitPrice} each`
                        : ""}
                    </div>
                  </div>
                  <div className="shrink-0 font-mono text-xs font-bold text-ink">
                    {item.subtotal === 0 ? "Free" : `$${item.subtotal}`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible Date-Wise Headcount Breakdown */}
        {booking.items.length > 0 && (
          <div className="mt-3">
            <DateWiseBreakdown items={booking.items} />
          </div>
        )}

        {/* Check-In Activity Log */}
        {booking.checkInLogs && booking.checkInLogs.length > 0 && (
          <div className="mt-3 rounded-2xl border border-edge bg-surface-muted/60 p-3.5">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
              Check-In Activity
            </div>
            <div className="space-y-1.5">
              {booking.checkInLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-ink">
                    {formatShortDate(log.festivalDay)}
                    {log.gate?.name ? ` · ${log.gate.name}` : ""}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    {log.status} ·{" "}
                    {new Date(log.scannedAt).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-muted px-4 py-3">
          <span className="text-xs font-semibold text-ink-muted">
            Total Paid
          </span>
          <span className="font-mono text-2xl font-black text-brand">
            ${booking.totalAmount}
          </span>
        </div>

        <div className="print:hidden mt-5 grid grid-cols-2 gap-2 text-sm font-semibold">
          <AppButton
            label="Download PDF"
            variant="secondary"
            size="md"
            width="100%"
            icon={<Download className="h-4 w-4" />}
            href={`/api/pass-pdf?code=${encodeURIComponent(booking.bookingCode)}`}
          />

          <AppButton
            label={emailAlreadySent ? "Email Sent" : "Email PDF"}
            variant="secondary"
            size="md"
            width="100%"
            icon={<Mail className="h-4 w-4" />}
            onClick={() => {
              if (emailAlreadySent) {
                showToast(
                  "Pass email has already been sent for this booking (one-time limit).",
                  "error"
                );
                return;
              }
              setShowEmailForm((prev) => !prev);
            }}
          />

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-bold text-stone-950 transition hover:brightness-105"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>

          {onBookAnother ? (
            <AppButton
              label="Book Another"
              variant="primary"
              size="md"
              width="100%"
              icon={<PlusCircle className="h-4 w-4" />}
              onClick={onBookAnother}
            />
          ) : (
            <Link
              href="/"
              className="flex items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-xs font-bold text-brand-ink hover:bg-brand-hover"
            >
              <PlusCircle className="h-4 w-4" />
              Book Another
            </Link>
          )}
        </div>

        {showEmailForm && (
          <form
            onSubmit={handleSendEmail}
            className="print:hidden mt-3 flex flex-col gap-2 rounded-xl border border-edge bg-surface-muted p-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <AppInput
                label="Recipient Email"
                type="email"
                size="md"
                value={emailInput}
                onChange={setEmailInput}
                placeholder="Enter recipient email..."
              />
            </div>
            <AppButton
              type="submit"
              label="Send"
              variant="primary"
              size="md"
              isLoading={sendingEmail}
            />
          </form>
        )}
      </div>
    </div>
  );
}
