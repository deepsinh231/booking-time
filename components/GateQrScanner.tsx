"use client";

import { Html5Qrcode } from "html5-qrcode";
import {
  AlertOctagon,
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  PackageCheck,
  Search,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import useSWR from "swr";
import { DateWiseBreakdown } from "@/components/DateWiseBreakdown";
import { useToast } from "@/components/ToastProvider";
import { ApiClientError, swrFetcher } from "@/lib/apiClient";
import { computeHeadcountForDate } from "@/lib/bookingUtils";
import { apiService, type BookingDetail } from "@/lib/services/apiService";

interface GateQrScannerProps {
  selectedDate: string;
  selectedGateId: string;
}

type VerificationState =
  | { kind: "IDLE" }
  | { kind: "VALID"; booking: BookingDetail; scannedCode: string }
  | {
      kind: "ERROR_ALERT";
      title: string;
      message: string;
      detail?: string;
    };

const PASS_TYPE_LABELS: Record<string, string> = {
  DAY_ADULT: "Day Pass (Adult 12+)",
  DAY_CHILD: "Day Pass (Child 5–11)",
  ALL_DAYS_ADULT: "All-Days Pass (Adult 12+)",
  ALL_DAYS_CHILD: "All-Days Pass (Child 5–11)",
  FAMILY_PASS: "Family Pass (2 Adults + 2 Children)",
  UNDER_5: "Kids Under 5 (Free)",
};

function computeCheckedInForDate(
  booking: BookingDetail,
  festivalDate: string,
  allowed: { adults: number; children: number; under5: number }
) {
  const logs = (booking.checkInLogs ?? []).filter(
    (l) => l.festivalDay === festivalDate && l.status === "SUCCESS"
  );

  let adults = 0;
  let children = 0;
  let under5 = 0;

  for (const log of logs) {
    const a = log.adultsCount ?? 0;
    const c = log.childrenCount ?? 0;
    const u = log.under5Count ?? 0;
    if (a + c + u === 0) {
      return {
        adults: allowed.adults,
        children: allowed.children,
        under5: allowed.under5,
        total: allowed.adults + allowed.children + allowed.under5,
        logs,
      };
    }
    adults += a;
    children += c;
    under5 += u;
  }

  return {
    adults,
    children,
    under5,
    total: adults + children + under5,
    logs,
  };
}

export function GateQrScanner({
  selectedDate,
  selectedGateId,
}: GateQrScannerProps) {
  const { showToast } = useToast();
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [processingAction, setProcessingAction] = useState(false);
  const [result, setResult] = useState<VerificationState>({ kind: "IDLE" });
  const scannerRef = useRef<Html5Qrcode | null>(null);

  // Debounced search + pagination (10 per page, 2s debounce)
  const [searchPage, setSearchPage] = useState(1);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const searchParams = new URLSearchParams();
  if (debouncedQuery) searchParams.set("q", debouncedQuery);
  searchParams.set("page", String(searchPage));
  searchParams.set("limit", "10");

  const {
    data: searchData,
    isValidating: searchingList,
    mutate: mutateSearchList,
  } = useSWR<{
    bookings: BookingDetail[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  }>(`/api/gate/search?${searchParams.toString()}`, swrFetcher, {
    keepPreviousData: true,
  });

  const searchResults = searchData?.bookings ?? [];
  const searchPagination = searchData?.pagination ?? {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  };

  // Partial check-in inputs keyed by booking + updatedAt + selectedDate
  const [enteringOverride, setEnteringOverride] = useState<{
    key: string;
    adults: string;
    children: string;
    under5: string;
  } | null>(null);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore stop errors if already stopped
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // 2-second debounce on search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(manualCode.trim());
      setSearchPage(1);
    }, 2000);

    return () => clearTimeout(timer);
  }, [manualCode]);

  const selectBookingForVerification = (b: BookingDetail, scannedCode: string) => {
    const isPhysicalScan =
      b.physicalPassCode !== null &&
      b.physicalPassCode.toUpperCase() === scannedCode.toUpperCase();

    if (b.isDigitalQrRevoked && !isPhysicalScan && scannedCode === b.bookingCode) {
      setResult({
        kind: "ERROR_ALERT",
        title: "DENY ENTRY — MOBILE QR REVOKED",
        message: `Physical Pass (${b.physicalPassCode ?? "Issued"}) was already issued at the temple counter. Ask the visitor to present their physical pass.`,
      });
      return;
    }

    setResult({ kind: "VALID", booking: b, scannedCode });
  };

  const lookupCode = async (rawCode: string) => {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      showToast("Enter a booking code, physical ID, or phone.", "error");
      return;
    }

    setLookingUp(true);
    try {
      // If a 10-digit phone number is entered, search all bookings for that number
      if (/^\d{10}$/.test(trimmed)) {
        const searchRes = await apiService.gate.search(trimmed, 1, 10);
        const matches = searchRes.data.bookings;
        setDebouncedQuery(trimmed);
        setSearchPage(1);
        void mutateSearchList(searchRes.data, false);

        if (matches.length === 0) {
          setResult({
            kind: "ERROR_ALERT",
            title: "PASS NOT FOUND / INVALID",
            message: "No bookings found for this mobile number.",
          });
          return;
        }

        if (matches.length === 1) {
          const single = matches[0];
          selectBookingForVerification(
            single,
            single.physicalPassCode ?? single.bookingCode
          );
          return;
        }

        setResult({ kind: "IDLE" });
        showToast(
          `Found ${searchRes.data.pagination.total} bookings for this number — select one in Pass Directory below.`,
          "success"
        );
        return;
      }

      const res = await apiService.bookings.getByCode(trimmed);
      const b = res.data.booking;

      const isPhysicalScan =
        b.physicalPassCode !== null &&
        b.physicalPassCode.toUpperCase() === trimmed.toUpperCase();
      const isDigitalScan =
        b.bookingCode.toUpperCase() === trimmed.toUpperCase() ||
        trimmed.toLowerCase().includes(b.qrToken.toLowerCase());

      if (b.isDigitalQrRevoked && !isPhysicalScan && isDigitalScan) {
        setResult({
          kind: "ERROR_ALERT",
          title: "DENY ENTRY — MOBILE QR REVOKED",
          message: `Physical Pass (${b.physicalPassCode ?? "Issued"}) was already issued at the temple counter. Ask the visitor to present their physical pass.`,
        });
        return;
      }

      setResult({ kind: "VALID", booking: b, scannedCode: trimmed });
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Pass lookup failed.";
      setResult({
        kind: "ERROR_ALERT",
        title: "PASS NOT FOUND / INVALID",
        message: msg,
      });
    } finally {
      setLookingUp(false);
    }
  };

  const startCamera = async () => {
    try {
      const scanner = new Html5Qrcode("gate-qr-reader");
      scannerRef.current = scanner;
      setCameraActive(true);
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopCamera();
          setManualCode(decodedText);
          await lookupCode(decodedText);
        },
        () => {}
      );
    } catch {
      setCameraActive(false);
      showToast("Could not access camera. Use manual lookup.", "error");
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await lookupCode(manualCode);
  };

  // Compute date-specific allowed, checked-in, and remaining counts
  const dateStatus = useMemo(() => {
    if (result.kind !== "VALID") return null;
    const allowed = computeHeadcountForDate(result.booking.items, selectedDate);
    const checkedIn = computeCheckedInForDate(
      result.booking,
      selectedDate,
      allowed
    );
    const remaining = {
      adults: Math.max(0, allowed.adults - checkedIn.adults),
      children: Math.max(0, allowed.children - checkedIn.children),
      under5: Math.max(0, allowed.under5 - checkedIn.under5),
      total: 0,
    };
    remaining.total = remaining.adults + remaining.children + remaining.under5;
    return { allowed, checkedIn, remaining };
  }, [result, selectedDate]);

  const currentSelectionKey =
    result.kind === "VALID"
      ? `${result.booking.id}:${result.booking.updatedAt ?? ""}:${selectedDate}`
      : "";

  const adultsEntering =
    enteringOverride && enteringOverride.key === currentSelectionKey
      ? enteringOverride.adults
      : String(dateStatus?.remaining.adults ?? 0);
  const childrenEntering =
    enteringOverride && enteringOverride.key === currentSelectionKey
      ? enteringOverride.children
      : String(dateStatus?.remaining.children ?? 0);
  const under5Entering =
    enteringOverride && enteringOverride.key === currentSelectionKey
      ? enteringOverride.under5
      : String(dateStatus?.remaining.under5 ?? 0);

  const updateEnteringField = (
    field: "adults" | "children" | "under5",
    value: string
  ) => {
    setEnteringOverride({
      key: currentSelectionKey,
      adults: field === "adults" ? value : adultsEntering,
      children: field === "children" ? value : childrenEntering,
      under5: field === "under5" ? value : under5Entering,
    });
  };

  const parsedEntering = useMemo(() => {
    const parseVal = (v: string) => {
      if (v.trim() === "") return 0;
      const n = Number(v);
      return Number.isInteger(n) && n >= 0 ? n : -1;
    };
    const adults = parseVal(adultsEntering);
    const children = parseVal(childrenEntering);
    const under5 = parseVal(under5Entering);
    return {
      adults,
      children,
      under5,
      total:
        adults >= 0 && children >= 0 && under5 >= 0
          ? adults + children + under5
          : -1,
    };
  }, [adultsEntering, childrenEntering, under5Entering]);

  const validationError = useMemo(() => {
    if (!dateStatus) return null;
    if (dateStatus.allowed.total === 0) {
      return `This pass has no valid tickets for ${selectedDate}.`;
    }
    if (dateStatus.remaining.total === 0) {
      return null;
    }
    if (
      parsedEntering.adults < 0 ||
      parsedEntering.children < 0 ||
      parsedEntering.under5 < 0
    ) {
      return "Counts must be valid whole numbers (0 or higher).";
    }
    if (parsedEntering.adults > dateStatus.remaining.adults) {
      return `Adults cannot exceed remaining (${dateStatus.remaining.adults}).`;
    }
    if (parsedEntering.children > dateStatus.remaining.children) {
      return `Children cannot exceed remaining (${dateStatus.remaining.children}).`;
    }
    if (parsedEntering.under5 > dateStatus.remaining.under5) {
      return `Under-5 cannot exceed remaining (${dateStatus.remaining.under5}).`;
    }
    if (parsedEntering.total <= 0) {
      return "Enter at least 1 person to check in.";
    }
    return null;
  }, [dateStatus, parsedEntering, selectedDate]);

  const runCheckInAction = async (action: "CHECK_IN" | "HANDOVER_DANDIYA") => {
    if (result.kind !== "VALID") return;
    if (!selectedGateId) {
      showToast("Please select an active gate first.", "error");
      return;
    }

    if (action === "CHECK_IN") {
      if (validationError) {
        showToast(validationError, "error");
        return;
      }
    }

    setProcessingAction(true);
    try {
      const res = await apiService.checkin.verifyOrRecord({
        scannedCode: result.scannedCode,
        festivalDate: selectedDate,
        gateId: selectedGateId,
        action,
        ...(action === "CHECK_IN"
          ? {
              adultsCount: parsedEntering.adults,
              childrenCount: parsedEntering.children,
              under5Count: parsedEntering.under5,
            }
          : {}),
      });

      setResult({
        kind: "VALID",
        booking: res.data.booking,
        scannedCode: result.scannedCode,
      });
      void mutateSearchList();
      showToast(res.message, "success");
    } catch (err) {
      if (err instanceof ApiClientError) {
        const details = err.details as
          | { priorGateName?: string; priorScannedAt?: string }
          | undefined;
        setResult({
          kind: "ERROR_ALERT",
          title:
            err.code === "CHECKIN_DUPLICATE"
              ? "ALREADY CHECKED-IN TODAY"
              : err.code === "CHECKIN_QR_REVOKED"
                ? "DENY ENTRY — MOBILE QR REVOKED"
                : "ENTRY REJECTED",
          message: err.message,
          detail: details?.priorGateName
            ? `Checked in at ${details.priorGateName}${
                details.priorScannedAt
                  ? ` at ${new Date(details.priorScannedAt).toLocaleTimeString()}`
                  : ""
              }`
            : undefined,
        });
        showToast(err.message, "error");
      } else {
        showToast("Check-in request failed.", "error");
      }
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Scanner & Search Card */}
      <div className="rounded-2xl border border-edge bg-surface-card p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">
              QR Camera &amp; Pass Search
            </h2>
            <p className="text-xs text-ink-muted">
              Type partial phone, name, GRB or PHY code (auto-searches after 2s)
            </p>
          </div>
          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold ${
              cameraActive
                ? "bg-danger text-white"
                : "bg-brand text-brand-ink hover:bg-brand-hover"
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                Start Camera
              </>
            )}
          </button>
        </div>

        <div
          id="gate-qr-reader"
          className={`mx-auto mb-4 max-w-sm overflow-hidden rounded-xl border border-edge ${
            cameraActive ? "block" : "hidden"
          }`}
        />

        <form onSubmit={handleManualSubmit} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Search by Booking ID, Physical ID, Name, or partial Phone..."
            className="flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none"
          />
          <button
            type="submit"
            disabled={lookingUp}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-60"
          >
            {lookingUp ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Verify Pass
          </button>
        </form>
      </div>

      {/* Error Alert Card */}
      {result.kind === "ERROR_ALERT" && (
        <div className="rounded-2xl border-2 border-danger bg-danger-soft p-6">
          <div className="flex items-start gap-3">
            <AlertOctagon className="mt-0.5 h-7 w-7 shrink-0 text-danger" />
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-danger">
                {result.title}
              </h3>
              <p className="text-sm font-medium text-ink">{result.message}</p>
              {result.detail && (
                <p className="text-xs font-bold text-danger">{result.detail}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setResult({ kind: "IDLE" });
              setManualCode("");
            }}
            className="mt-4 rounded-xl bg-danger px-4 py-2 text-xs font-bold text-white"
          >
            Scan Next Visitor
          </button>
        </div>
      )}

      {/* Verification & Partial Check-In Card */}
      {result.kind === "VALID" && dateStatus && (
        <div
          className={`rounded-2xl border-2 p-6 ${
            dateStatus.allowed.total === 0
              ? "border-amber-500 bg-amber-500/10"
              : "border-success bg-success-soft"
          }`}
        >
          <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-2 ${
                  dateStatus.allowed.total === 0 ? "text-amber-400" : "text-success"
                }`}
              >
                <CheckCircle2 className="h-6 w-6" />
                <h3 className="text-lg font-extrabold">
                  {result.booking.items.length === 0
                    ? "DANDIYA-ONLY ORDER — NO ENTRY PASS"
                    : dateStatus.allowed.total === 0
                      ? `NOT VALID FOR ${selectedDate}`
                      : dateStatus.remaining.total === 0
                        ? "ALL PASS HOLDERS CHECKED IN TODAY"
                        : dateStatus.checkedIn.total > 0
                          ? `PARTIAL CHECK-IN — ${dateStatus.remaining.total} REMAINING`
                          : "ALLOW ENTRY — VERIFIED"}
                </h3>
              </div>
              <span className="rounded-full bg-surface-card px-3 py-1 font-mono text-xs font-bold text-ink">
                {result.booking.physicalPassCode
                  ? `PHYSICAL PASS (${result.booking.physicalPassCode})`
                  : `DIGITAL PASS (${result.booking.bookingCode})`}
              </span>
            </div>

            {/* Payer & Booking Meta */}
            <div className="grid gap-3 rounded-xl bg-surface-card p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-ink-muted">Visitor</p>
                <p className="text-sm font-bold text-ink">
                  {result.booking.payerName}
                </p>
                <p className="font-mono text-xs text-ink-muted">
                  {result.booking.payerPhone}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Booking &amp; Payment</p>
                <p className="text-xs font-semibold text-ink">
                  {result.booking.source} · {result.booking.paymentMethod}
                </p>
                <p className="text-xs text-ink-muted">
                  Total Paid: ${result.booking.totalAmount}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Selected Gate Date</p>
                <p className="font-mono text-sm font-bold text-brand">
                  {selectedDate}
                </p>
                <p className="text-xs text-ink-muted">
                  {result.booking.passDeliveryType}
                </p>
              </div>
            </div>

            {/* Date-Specific Headcount Breakdown (Allowed / Checked-In / Remaining) */}
            <div className="grid grid-cols-3 gap-3">
              {[
                {
                  label: "Adults (12+)",
                  allowed: dateStatus.allowed.adults,
                  checkedIn: dateStatus.checkedIn.adults,
                  remaining: dateStatus.remaining.adults,
                },
                {
                  label: "Children (5–11)",
                  allowed: dateStatus.allowed.children,
                  checkedIn: dateStatus.checkedIn.children,
                  remaining: dateStatus.remaining.children,
                },
                {
                  label: "Under 5",
                  allowed: dateStatus.allowed.under5,
                  checkedIn: dateStatus.checkedIn.under5,
                  remaining: dateStatus.remaining.under5,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-edge bg-surface-card p-3 text-center"
                >
                  <p className="text-xs font-semibold text-ink-muted">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-2xl font-extrabold text-ink">
                    {stat.allowed}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    In:{" "}
                    <span className="font-bold text-success">
                      {stat.checkedIn}
                    </span>{" "}
                    · Left:{" "}
                    <span className="font-bold text-brand">
                      {stat.remaining}
                    </span>
                  </p>
                </div>
              ))}
            </div>

            {/* Passes Valid on Selected Date */}
            <div className="rounded-xl bg-surface-card p-3.5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                Passes Valid on {selectedDate}
              </p>
              {result.booking.items.length === 0 ? (
                <p className="text-xs font-medium text-amber-400">
                  This is a Dandiya-Only order (no entry pass). Entry check-in is disabled — only Dandiya handover is permitted.
                </p>
              ) : dateStatus.allowed.total === 0 ? (
                <p className="text-xs text-amber-400">
                  No pass items cover {selectedDate}. Valid dates in this booking:{" "}
                  {Array.from(
                    new Set(result.booking.items.flatMap((i) => i.selectedDates))
                  )
                    .sort()
                    .join(", ")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {result.booking.items
                    .filter((i) => i.selectedDates.includes(selectedDate))
                    .map((item) => (
                      <span
                        key={item.id}
                        className="rounded-lg border border-edge bg-surface px-2.5 py-1 text-xs font-semibold text-ink"
                      >
                        {item.quantity} ×{" "}
                        {PASS_TYPE_LABELS[item.passType] ?? item.passType}
                      </span>
                    ))}
                </div>
              )}
            </div>

            {/* Collapsible Date-Wise Headcount Breakdown */}
            <DateWiseBreakdown
              items={result.booking.items}
              highlightDate={selectedDate}
            />

            {/* Partial Check-In Inputs (when remaining > 0) */}
            {dateStatus.allowed.total > 0 && dateStatus.remaining.total > 0 && (
              <div className="rounded-xl border border-edge bg-surface-card p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4 text-brand" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-ink">
                    Enter People Presenting Now (Max: {dateStatus.remaining.total})
                  </h4>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-muted">
                      Adults (Max {dateStatus.remaining.adults})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={dateStatus.remaining.adults}
                      disabled={dateStatus.remaining.adults === 0}
                      value={adultsEntering}
                      onChange={(e) => updateEnteringField("adults", e.target.value)}
                      className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-muted">
                      Children (Max {dateStatus.remaining.children})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={dateStatus.remaining.children}
                      disabled={dateStatus.remaining.children === 0}
                      value={childrenEntering}
                      onChange={(e) => updateEnteringField("children", e.target.value)}
                      className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none disabled:opacity-40"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-ink-muted">
                      Under 5 (Max {dateStatus.remaining.under5})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={dateStatus.remaining.under5}
                      disabled={dateStatus.remaining.under5 === 0}
                      value={under5Entering}
                      onChange={(e) => updateEnteringField("under5", e.target.value)}
                      className="w-full rounded-xl border border-edge bg-surface px-3 py-2 text-sm font-bold text-ink focus:border-brand focus:outline-none disabled:opacity-40"
                    />
                  </div>
                </div>
                {validationError && (
                  <p className="mt-2 text-xs font-bold text-danger">
                    {validationError}
                  </p>
                )}
              </div>
            )}

            {/* Dandiya Box */}
            <div className="flex items-center justify-between rounded-xl bg-surface-card px-4 py-3 text-sm">
              <span className="font-semibold text-ink">
                Dandiya Sticks: {result.booking.dandiyaCount} Pairs
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  result.booking.dandiyaGiven
                    ? "bg-surface-muted text-ink-muted"
                    : "bg-accent-soft text-accent"
                }`}
              >
                {result.booking.dandiyaCount === 0
                  ? "None Purchased"
                  : result.booking.dandiyaGiven
                    ? "Already Given"
                    : "Pending Handover"}
              </span>
            </div>

            {/* Check-In Logs for Today */}
            {dateStatus.checkedIn.logs.length > 0 && (
              <div className="rounded-xl bg-surface-card p-3.5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <Clock className="h-3.5 w-3.5" />
                  Check-In History ({selectedDate})
                </div>
                <div className="space-y-1.5">
                  {dateStatus.checkedIn.logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-semibold text-ink">
                        {log.gate?.name ?? "Gate"} · {log.adultsCount ?? 0}A /{" "}
                        {log.childrenCount ?? 0}C / {log.under5Count ?? 0}U5
                      </span>
                      <span className="font-mono text-ink-muted">
                        {new Date(log.scannedAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 sm:flex-row">
              {result.booking.items.length > 0 && (
                <button
                  type="button"
                  disabled={
                    processingAction ||
                    dateStatus.allowed.total === 0 ||
                    dateStatus.remaining.total === 0 ||
                    Boolean(validationError)
                  }
                  onClick={() => runCheckInAction("CHECK_IN")}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-success px-4 py-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {processingAction && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {dateStatus.allowed.total === 0
                    ? "Not Valid for Selected Date"
                    : dateStatus.remaining.total === 0
                      ? "All Pass Holders Checked In Today"
                      : dateStatus.checkedIn.total > 0
                        ? `Check In Remaining (${parsedEntering.total})`
                        : `Confirm Entry Check-In (${parsedEntering.total})`}
                </button>
              )}

              {result.booking.dandiyaCount > 0 &&
                !result.booking.dandiyaGiven && (
                  <button
                    type="button"
                    disabled={processingAction}
                    onClick={() => runCheckInAction("HANDOVER_DANDIYA")}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-50"
                  >
                    <PackageCheck className="h-4 w-4" />
                    Mark Dandiya Handed Over
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Paginated Live Search Results (10 per page) */}
      <div className="rounded-2xl border border-edge bg-surface-card p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ink">
              Pass Directory {debouncedQuery ? `— "${debouncedQuery}"` : ""}
            </h3>
            <p className="text-xs text-ink-muted">
              Showing {searchResults.length} of {searchPagination.total} bookings
              (10 per page)
            </p>
          </div>
          {searchingList && (
            <span className="inline-flex items-center gap-1.5 text-xs text-brand">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Searching...
            </span>
          )}
        </div>

        {searchResults.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-muted">
            No matching bookings found.
          </p>
        ) : (
          <div className="divide-y divide-edge">
            {searchResults.map((b) => {
              const hc = computeHeadcountForDate(b.items, selectedDate);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    selectBookingForVerification(
                      b,
                      b.physicalPassCode ?? b.bookingCode
                    )
                  }
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-surface-muted/60 px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand">
                        {b.bookingCode}
                      </span>
                      {b.physicalPassCode && (
                        <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                          {b.physicalPassCode}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-ink">
                        {b.payerName}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                      {b.payerPhone} · Valid on {selectedDate}: {hc.adults}A /{" "}
                      {hc.children}C / {hc.under5}U5
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border border-edge bg-surface px-2.5 py-1 text-[11px] font-bold text-ink">
                    Select
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {searchPagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-edge pt-3">
            <button
              type="button"
              disabled={searchPage <= 1 || searchingList}
              onClick={() => setSearchPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>
            <span className="text-xs font-semibold text-ink-muted">
              Page {searchPagination.page} of {searchPagination.totalPages}
            </span>
            <button
              type="button"
              disabled={
                searchPage >= searchPagination.totalPages || searchingList
              }
              onClick={() =>
                setSearchPage((p) =>
                  Math.min(searchPagination.totalPages, p + 1)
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
    </div>
  );
}
