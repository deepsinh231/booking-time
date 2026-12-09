"use client";

import { useState } from "react";
import useSWR from "swr";
import { AuthGuard } from "@/components/AuthGuard";
import { GateQrScanner } from "@/components/GateQrScanner";
import { useAuth } from "@/components/providers/AuthProvider";
import { useFestivalSchedule } from "@/hooks/useFestival";
import { swrFetcher } from "@/lib/apiClient";

interface GateItem {
  id: string;
  name: string;
  isActive: boolean;
}

function GateContent() {
  const { user } = useAuth();
  const { days, todayDate } = useFestivalSchedule();
  const [selectedGateOverride, setSelectedGateOverride] = useState<string>("");
  const [selectedDateOverride, setSelectedDateOverride] = useState<string>("");

  const { data: gatesPayload } = useSWR<{ gates: GateItem[] }>(
    user?.role === "ADMIN" ? "/api/admin/gates" : null,
    swrFetcher
  );

  const activeGates = (gatesPayload?.gates ?? []).filter((g) => g.isActive);

  const defaultDate =
    days.find((d) => d.date === todayDate)?.date ?? days[0]?.date ?? "";
  const selectedDate = selectedDateOverride || defaultDate;

  const selectedGateId =
    user?.role === "GATEKEEPER"
      ? (user.gateId ?? "")
      : selectedGateOverride || activeGates[0]?.id || "";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-edge-warm bg-surface-card p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <span className="inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">
            {user?.role === "GATEKEEPER"
              ? `Active Checkpoint: ${user.gateName ?? "Assigned Gate"} (${user.name})`
              : `Admin Gate Mode (${user?.name ?? ""})`}
          </span>
          <h1 className="mt-2 text-xl font-extrabold text-ink">
            Multi-Gate QR Check-In Scanner
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {user?.role === "ADMIN" && (
            <select
              value={selectedGateId}
              onChange={(e) => setSelectedGateOverride(e.target.value)}
              aria-label="Select Gate"
              className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-semibold text-ink"
            >
              {activeGates.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedDate}
            onChange={(e) => setSelectedDateOverride(e.target.value)}
            aria-label="Festival Date"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-semibold text-ink"
          >
            {days.map((d) => (
              <option key={d.date} value={d.date}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <GateQrScanner
        selectedDate={selectedDate}
        selectedGateId={selectedGateId}
      />
    </div>
  );
}

export default function GatePage() {
  return (
    <AuthGuard
      allowedRoles={["GATEKEEPER", "ADMIN"]}
      title="Staff Authentication Required"
      description="Log in as a Gatekeeper or Admin to verify entry QR passes."
    >
      <GateContent />
    </AuthGuard>
  );
}
