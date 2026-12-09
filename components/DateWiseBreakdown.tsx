"use client";

import { CalendarDays, ChevronDown, ChevronUp } from "lucide-react";
import { useMemo, useState } from "react";
import { computeDateWiseBreakdown } from "@/lib/bookingUtils";

const PASS_SHORT_LABELS: Record<string, string> = {
  DAY_ADULT: "Day Adult",
  DAY_CHILD: "Day Child",
  ALL_DAYS_ADULT: "All-Days Adult",
  ALL_DAYS_CHILD: "All-Days Child",
  FAMILY_PASS: "Family Pass",
  UNDER_5: "Under 5",
};

function formatDayLabel(iso: string): string {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

interface DateWiseBreakdownProps {
  items: { passType: string; quantity: number; selectedDates: string[] }[];
  highlightDate?: string;
}

/**
 * Collapsible (closed by default) date-by-date headcount & pass breakdown.
 */
export function DateWiseBreakdown({
  items,
  highlightDate,
}: DateWiseBreakdownProps) {
  const [isOpen, setIsOpen] = useState(false);

  const rows = useMemo(() => computeDateWiseBreakdown(items), [items]);

  if (rows.length === 0) return null;

  return (
    <div className="rounded-2xl border border-edge bg-surface-muted/60">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-surface-muted/80 rounded-2xl"
      >
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink">
          <CalendarDays className="h-4 w-4 text-brand" />
          Date-Wise Headcount ({rows.length} {rows.length === 1 ? "Day" : "Days"})
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
          {isOpen ? "Hide" : "Show"}
          {isOpen ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {isOpen && (
        <div className="space-y-2 border-t border-edge/70 p-3">
          {rows.map((row) => {
            const isHighlighted = highlightDate === row.date;
            return (
              <div
                key={row.date}
                className={`rounded-xl border p-2.5 text-xs ${
                  isHighlighted
                    ? "border-brand bg-brand-soft"
                    : "border-edge/70 bg-surface-card"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-ink">
                      {formatDayLabel(row.date)}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      ({row.date})
                    </span>
                    {isHighlighted && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-brand-ink">
                        Selected Date
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] font-bold text-brand">
                    Total: {row.total}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 font-semibold text-ink">
                    Adults: {row.adults}
                  </span>
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 font-semibold text-ink">
                    Kids 5–11: {row.children}
                  </span>
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 font-semibold text-ink">
                    Under 5: {row.under5}
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] text-ink-muted">
                  Passes:{" "}
                  {row.items
                    .map(
                      (i) =>
                        `${i.quantity}× ${PASS_SHORT_LABELS[i.passType] ?? i.passType}`
                    )
                    .join(", ")}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
