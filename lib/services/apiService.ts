import type { PassType, StaffRole } from "@prisma/client";
import { apiFetch } from "@/lib/apiClient";
import type { BookingItemPayload } from "@/lib/bookingUtils";

export interface StaffSession {
  userId: string;
  name: string;
  email: string;
  role: StaffRole;
  gateId: string | null;
  gateName: string | null;
}

export interface FestivalDayItem {
  date: string;
  label: string;
  dayNumber: number;
  isActive: boolean;
  isPast: boolean;
  isBookable: boolean;
}

export interface FestivalPricingConfig {
  passes: Record<PassType, number>;
  dandiyaStickPerPair: number;
}

export interface FestivalSchedulePayload {
  festivalName: string;
  todayDate: string;
  dates: FestivalDayItem[];
  pricing: FestivalPricingConfig;
  allowAllDaysAfterStart: boolean;
}

export interface BookingDetail {
  id: string;
  bookingCode: string;
  qrToken: string;
  source: "ONLINE" | "TEMPLE_COUNTER";
  passDeliveryType: "DIGITAL_ONLY" | "PHYSICAL_PICKUP";
  paymentMethod: string;
  payerName: string;
  payerPhone: string;
  payerEmail: string | null;
  emailSentAt?: string | null;
  physicalPassCode: string | null;
  isDigitalQrRevoked: boolean;
  totalAmount: number;
  dandiyaCount: number;
  dandiyaGiven: boolean;
  checkedInDates: string[];
  createdAt?: string;
  updatedAt?: string;
  items: {
    id: string;
    passType: string;
    quantity: number;
    selectedDates: string[];
    unitPrice?: number;
    subtotal: number;
  }[];
  checkInLogs?: {
    id: string;
    scannedCode: string;
    festivalDay: string;
    status: string;
    adultsCount?: number;
    childrenCount?: number;
    under5Count?: number;
    notes?: string | null;
    scannedAt: string;
    gate?: { id?: string; name: string } | null;
  }[];
}

export const apiService = {
  auth: {
    me: () =>
      apiFetch<{ authenticated: boolean; user: StaffSession | null }>(
        "/api/auth/me"
      ),
    login: (email: string, password: string) =>
      apiFetch<{ user: StaffSession }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    logout: () => apiFetch<null>("/api/auth/logout", { method: "POST" }),
  },
  festival: {
    getSchedule: () => apiFetch<FestivalSchedulePayload>("/api/festival"),
    updateSchedule: (payload: Record<string, unknown>) =>
      apiFetch("/api/admin/festival-dates", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    updatePricing: (payload: FestivalPricingConfig) =>
      apiFetch<FestivalPricingConfig>("/api/admin/pricing", {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
  },
  bookings: {
    create: (payload: {
      items: BookingItemPayload[];
      dandiyaCount: number;
      payerName: string;
      payerPhone: string;
      payerEmail?: string;
      isAdultConfirmed: boolean;
      source: "ONLINE" | "TEMPLE_COUNTER";
      passDeliveryType: "DIGITAL_ONLY" | "PHYSICAL_PICKUP";
      paymentMethod: "ONLINE_MOCK" | "COUNTER_CASH" | "COUNTER_UPI";
      physicalPassCode?: string;
    }) =>
      apiFetch<{ booking: BookingDetail }>("/api/bookings", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    getByCode: (code: string) =>
      apiFetch<{ booking: BookingDetail }>(
        `/api/bookings/${encodeURIComponent(code)}`
      ),
    sendPassEmail: (code: string, email: string) =>
      apiFetch("/api/pass-pdf", {
        method: "POST",
        body: JSON.stringify({ code, email }),
      }),
    bindPhysicalPass: (bookingCode: string, physicalPassCode: string) =>
      apiFetch<{ booking: BookingDetail }>("/api/physical-pass", {
        method: "POST",
        body: JSON.stringify({ bookingCode, physicalPassCode }),
      }),
  },
  checkin: {
    verifyOrRecord: (payload: {
      scannedCode: string;
      festivalDate: string;
      gateId: string;
      action: "CHECK_IN" | "HANDOVER_DANDIYA";
      adultsCount?: number;
      childrenCount?: number;
      under5Count?: number;
    }) =>
      apiFetch<{ booking: BookingDetail }>("/api/checkin", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },
  gate: {
    search: (q: string, page = 1, limit = 10) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      params.set("page", String(page));
      params.set("limit", String(limit));
      return apiFetch<{
        bookings: BookingDetail[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      }>(`/api/gate/search?${params.toString()}`);
    },
  },
};
