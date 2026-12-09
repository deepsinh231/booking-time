"use client";

import type { PassType } from "@prisma/client";
import { DollarSign } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { ApiClientError } from "@/lib/apiClient";
import {
  apiService,
  type FestivalPricingConfig,
} from "@/lib/services/apiService";

const PASS_PRICE_FIELDS: { key: PassType; label: string }[] = [
  { key: "DAY_ADULT", label: "DAY_ADULT (Day Pass — Adult 12+)" },
  { key: "DAY_CHILD", label: "DAY_CHILD (Day Pass — Child 5–11)" },
  { key: "ALL_DAYS_ADULT", label: "ALL_DAYS_ADULT (All-Days — Adult 12+)" },
  { key: "ALL_DAYS_CHILD", label: "ALL_DAYS_CHILD (All-Days — Child 5–11)" },
  { key: "FAMILY_PASS", label: "FAMILY_PASS (2 Adults + 2 Children)" },
  { key: "UNDER_5", label: "UNDER_5 (Kids Under 5)" },
];

export function AdminPricingManager({
  pricing,
  onUpdated,
}: {
  pricing: FestivalPricingConfig;
  onUpdated: () => void;
}) {
  const { showToast } = useToast();
  const [passes, setPasses] = useState<Record<PassType, string>>({
    DAY_ADULT: String(pricing.passes.DAY_ADULT),
    DAY_CHILD: String(pricing.passes.DAY_CHILD),
    ALL_DAYS_ADULT: String(pricing.passes.ALL_DAYS_ADULT),
    ALL_DAYS_CHILD: String(pricing.passes.ALL_DAYS_CHILD),
    FAMILY_PASS: String(pricing.passes.FAMILY_PASS),
    UNDER_5: String(pricing.passes.UNDER_5),
  });
  const [dandiya, setDandiya] = useState(String(pricing.dandiyaStickPerPair));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();

    const parsedPasses = {} as Record<PassType, number>;
    for (const field of PASS_PRICE_FIELDS) {
      const val = Number(passes[field.key]);
      if (!Number.isInteger(val) || val < 0) {
        showToast(`Invalid price for ${field.key}`, "error");
        return;
      }
      parsedPasses[field.key] = val;
    }

    const parsedDandiya = Number(dandiya);
    if (!Number.isInteger(parsedDandiya) || parsedDandiya < 0) {
      showToast("Invalid Dandiya price", "error");
      return;
    }

    setSaving(true);
    try {
      await apiService.festival.updatePricing({
        passes: parsedPasses,
        dandiyaStickPerPair: parsedDandiya,
      });
      showToast("Pass prices updated!", "success");
      onUpdated();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to save prices.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-2">
        <DollarSign className="h-5 w-5 text-brand" />
        <h2 className="text-sm font-bold text-ink">
          Ticket &amp; Pass Pricing Configuration ($)
        </h2>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PASS_PRICE_FIELDS.map((field) => (
            <AppInput
              key={field.key}
              label={field.label}
              size="md"
              value={passes[field.key]}
              onChange={(val) =>
                setPasses((prev) => ({
                  ...prev,
                  [field.key]: val.replace(/[^\d]/g, ""),
                }))
              }
            />
          ))}
          <AppInput
            label="DANDIYA_STICK (Per Pair)"
            size="md"
            value={dandiya}
            onChange={(val) => setDandiya(val.replace(/[^\d]/g, ""))}
          />
        </div>

        <AppButton
          type="submit"
          label="Save Pass Prices"
          variant="primary"
          size="md"
          isLoading={saving}
        />
      </form>
    </div>
  );
}
