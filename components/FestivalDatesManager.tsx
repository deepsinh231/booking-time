"use client";

import { CalendarCog } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { FestivalDayItem } from "@/components/TicketBuilder";
import { useToast } from "@/components/ToastProvider";
import { AppButton } from "@/components/ui/AppButton";
import { ApiClientError } from "@/lib/apiClient";
import { apiService } from "@/lib/services/apiService";

interface FestivalDatesManagerProps {
  days: FestivalDayItem[];
  allowAllDaysAfterStart: boolean;
  onUpdated: () => void;
}

export function FestivalDatesManager({
  days,
  allowAllDaysAfterStart,
  onUpdated,
}: FestivalDatesManagerProps) {
  const { showToast } = useToast();
  const [startDate, setStartDate] = useState(days[0]?.date ?? "2026-10-15");
  const [daysCount, setDaysCount] = useState(9);
  const [saving, setSaving] = useState(false);

  const handleGenerateSchedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      showToast("Select a valid start date.", "error");
      return;
    }

    setSaving(true);
    try {
      await apiService.festival.updateSchedule({ startDate, daysCount });
      showToast("Festival schedule updated!", "success");
      onUpdated();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Failed to update festival dates.";
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDay = async (targetDate: string) => {
    const updated = days.map((d) =>
      d.date === targetDate ? { ...d, isActive: !d.isActive } : d
    );
    setSaving(true);
    try {
      await apiService.festival.updateSchedule({ dates: updated });
      showToast(`Updated ${targetDate}`, "success");
      onUpdated();
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Failed to toggle date.";
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAllDaysRule = async () => {
    setSaving(true);
    try {
      await apiService.festival.updateSchedule({
        allowAllDaysAfterStart: !allowAllDaysAfterStart,
      });
      showToast(
        !allowAllDaysAfterStart
          ? "All-Days Pass enabled even after past dates."
          : "All-Days Pass disabled once festival starts.",
        "success"
      );
      onUpdated();
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Failed to update rule.";
      showToast(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarCog className="h-5 w-5 text-brand" />
          <h2 className="text-sm font-bold text-ink">
            Admin Festival Date Schedule
          </h2>
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-edge bg-surface px-3 py-1.5 text-xs font-semibold text-ink">
          <input
            type="checkbox"
            checked={allowAllDaysAfterStart}
            disabled={saving}
            onChange={handleToggleAllDaysRule}
            className="h-4 w-4 rounded border-edge text-brand"
          />
          <span>Allow All-Days Pass after festival starts</span>
        </label>
      </div>

      <form
        onSubmit={handleGenerateSchedule}
        className="mb-4 flex flex-wrap items-end gap-3"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-muted">
            Navratri Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-semibold text-ink"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink-muted">
            Total Days
          </label>
          <input
            type="number"
            min={1}
            max={30}
            value={daysCount}
            onChange={(e) => setDaysCount(Number(e.target.value))}
            className="w-24 rounded-xl border border-edge bg-surface px-3 py-2 text-xs font-semibold text-ink"
          />
        </div>

        <AppButton
          type="submit"
          label="Set Schedule"
          variant="primary"
          size="md"
          isLoading={saving}
        />
      </form>

      <div className="flex flex-wrap gap-2">
        {days.map((d) => (
          <button
            key={d.date}
            type="button"
            disabled={saving}
            onClick={() => handleToggleDay(d.date)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              d.isPast
                ? "border-edge bg-surface-muted text-ink-muted opacity-60"
                : d.isActive
                  ? "border-success/40 bg-success-soft text-success"
                  : "border-danger/40 bg-danger-soft text-danger"
            }`}
          >
            {d.label} ({d.isPast ? "Past" : d.isActive ? "Active" : "Paused"})
          </button>
        ))}
      </div>
    </div>
  );
}
