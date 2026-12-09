"use client";

import useSWR from "swr";
import { swrFetcher } from "@/lib/apiClient";
import { DANDIYA_STICK_PRICE, PASS_UNIT_PRICES } from "@/lib/config/festivalConfig";
import type {
  FestivalPricingConfig,
  FestivalSchedulePayload,
} from "@/lib/services/apiService";

const DEFAULT_PRICING: FestivalPricingConfig = {
  passes: PASS_UNIT_PRICES,
  dandiyaStickPerPair: DANDIYA_STICK_PRICE,
};

/**
 * Single centralized SWR hook for festival dates and pricing across the entire app.
 */
export function useFestivalSchedule() {
  const { data, error, isLoading, mutate } = useSWR<FestivalSchedulePayload>(
    "/api/festival",
    swrFetcher,
    {
      dedupingInterval: 30_000,
      revalidateOnFocus: false,
    }
  );

  return {
    festivalName: data?.festivalName ?? "Shree Temple Garba 2026",
    todayDate: data?.todayDate ?? "",
    days: data?.dates ?? [],
    pricing: data?.pricing ?? DEFAULT_PRICING,
    allowAllDaysAfterStart: data?.allowAllDaysAfterStart ?? false,
    isLoading,
    error,
    refreshFestival: mutate,
  };
}
