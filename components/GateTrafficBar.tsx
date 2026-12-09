"use client";

import { DoorOpen } from "lucide-react";

export interface GateTrafficItem {
  id: string;
  name: string;
  isActive: boolean;
  checkInsForDate: number;
  totalLogs: number;
}

export function GateTrafficBar({
  gates,
  activeDate,
}: {
  gates: GateTrafficItem[];
  activeDate: string;
}) {
  return (
    <div className="rounded-2xl border border-edge bg-surface-card p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <DoorOpen className="h-4 w-4 text-brand" />
          <h2 className="text-sm font-bold text-ink">
            Gate-Wise Live Traffic ({activeDate})
          </h2>
        </div>
        <span className="text-xs text-ink-muted">Auto-syncs every 5s</span>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {gates.length === 0 ? (
          <p className="text-xs text-ink-muted">No entry gates configured.</p>
        ) : (
          gates.map((gate) => (
            <div
              key={gate.id}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                gate.isActive
                  ? "border-edge-warm bg-accent-soft/50 text-ink"
                  : "border-edge bg-surface-muted text-ink-muted opacity-60"
              }`}
            >
              <span className="font-bold">{gate.name}</span>
              <span className="rounded-md bg-brand px-2 py-0.5 font-mono text-[11px] font-bold text-brand-ink">
                {gate.checkInsForDate} in
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
