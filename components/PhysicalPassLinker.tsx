"use client";

import { Html5Qrcode } from "html5-qrcode";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  CreditCard,
  Loader2,
  Search,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { BookingDetail } from "@/components/DigitalPassCard";
import { useToast } from "@/components/ToastProvider";
import { ApiClientError, apiFetch } from "@/lib/apiClient";

export function PhysicalPassLinker({ initialCode = "" }: { initialCode?: string }) {
  const { showToast } = useToast();
  const [query, setQuery] = useState(initialCode);
  const [physicalCardId, setPhysicalCardId] = useState("");
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [searching, setSearching] = useState(false);
  const [binding, setBinding] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [boundSuccess, setBoundSuccess] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch { }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => { });
      }
    };
  }, []);

  const searchBooking = async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      showToast("Enter a Booking ID (GRB-...) or phone number.", "error");
      return;
    }

    setSearching(true);
    setBoundSuccess(null);
    try {
      const res = await apiFetch<{ booking: BookingDetail }>(
        `/api/bookings/${encodeURIComponent(trimmed)}`
      );
      setBooking(res.data.booking);
    } catch (err) {
      setBooking(null);
      const msg =
        err instanceof ApiClientError ? err.message : "Booking not found.";
      showToast(msg, "error");
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    if (!initialCode) return;
    let active = true;
    apiFetch<{ booking: BookingDetail }>(
      `/api/bookings/${encodeURIComponent(initialCode.trim())}`
    )
      .then((res) => {
        if (active) setBooking(res.data.booking);
      })
      .catch(() => {
        if (active) setBooking(null);
      });
    return () => {
      active = false;
    };
  }, [initialCode]);

  const startCamera = async () => {
    try {
      const scanner = new Html5Qrcode("physical-pickup-reader");
      scannerRef.current = scanner;
      setCameraActive(true);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 200, height: 200 } },
        async (decodedText) => {
          await stopCamera();
          setQuery(decodedText);
          await searchBooking(decodedText);
        },
        () => { }
      );
    } catch {
      setCameraActive(false);
      showToast("Could not access camera.", "error");
    }
  };

  const handleBind = async (e: FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    if (physicalCardId.trim().length < 4) {
      showToast("Enter a valid Physical Card ID (e.g., PHY-4M8R9W2T).", "error");
      return;
    }

    setBinding(true);
    try {
      const res = await apiFetch<{ booking: BookingDetail }>(
        "/api/physical-pass",
        {
          method: "POST",
          body: JSON.stringify({
            bookingCode: booking.bookingCode,
            physicalPassCode: physicalCardId.trim(),
          }),
        }
      );
      setBooking(res.data.booking);
      setBoundSuccess(
        `${res.data.booking.physicalPassCode} is now active and ${res.data.booking.bookingCode} digital QR is permanently revoked.`
      );
      setPhysicalCardId("");
      showToast("Physical pass bound successfully!", "success");
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Failed to bind card.";
      showToast(msg, "error");
    } finally {
      setBinding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">
            Step 1 — Find Online Booking
          </h2>
          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className="inline-flex items-center gap-1.5 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-bold text-ink hover:bg-surface-muted"
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-3.5 w-3.5 text-danger" />
                Stop Scanner
              </>
            ) : (
              <>
                <Camera className="h-3.5 w-3.5 text-brand" />
                Scan Pickup QR
              </>
            )}
          </button>
        </div>

        <div
          id="physical-pickup-reader"
          className={`mx-auto mb-4 max-w-xs overflow-hidden rounded-xl border border-edge ${cameraActive ? "block" : "hidden"
            }`}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchBooking(query);
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Booking ID (GRB-...) or Mobile Number"
            className="flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Search
          </button>
        </form>
      </div>

      {boundSuccess && (
        <div className="flex items-start gap-3 rounded-2xl border border-success/40 bg-success-soft p-4">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          <p className="text-sm font-semibold text-ink">{boundSuccess}</p>
        </div>
      )}

      {booking && (
        <div className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
          <h2 className="mb-3 text-base font-bold text-ink">
            Step 2 — Verify &amp; Link Physical Card
          </h2>

          <div className="mb-4 grid grid-cols-1 gap-3 rounded-xl bg-surface-muted p-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-ink-muted">Booking ID</p>
              <p className="font-mono font-bold text-ink">
                {booking.bookingCode}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Payer &amp; Phone</p>
              <p className="font-semibold text-ink">
                {booking.payerName} ({booking.payerPhone})
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Status</p>
              <p className="font-bold text-success">
                PAID (${booking.totalAmount}) • Dandiya: {booking.dandiyaCount}
              </p>
            </div>
          </div>

          {booking.items.length === 0 ? (
            <div className="rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm font-semibold text-ink">
              Dandiya-Only Order — Physical pass binding is not applicable because this order has no entry pass.
            </div>
          ) : booking.physicalPassCode ? (
            <div className="rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm font-semibold text-ink">
              Physical Card Already Linked:{" "}
              <span className="font-mono">{booking.physicalPassCode}</span>
            </div>
          ) : (
            <form onSubmit={handleBind} className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={physicalCardId}
                onChange={(e) => setPhysicalCardId(e.target.value.toUpperCase())}
                placeholder="Enter or Scan Physical Card ID (e.g., PHY-4M8R9W2T)"
                className="flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2.5 font-mono text-sm text-ink focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={binding}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-60"
              >
                {binding ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Bind Physical Pass &amp; Revoke Digital QR
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
