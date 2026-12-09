"use client";

import { Loader2 } from "lucide-react";
import useSWR from "swr";
import { AdminSubNav } from "@/components/AdminSubNav";
import { AuthGuard } from "@/components/AuthGuard";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  StaffAndGatesManager,
  type GateRecord,
  type StaffRecord,
} from "@/components/StaffAndGatesManager";
import { swrFetcher } from "@/lib/apiClient";

function AdminStaffContent() {
  const { user } = useAuth();
  const {
    data: gatesData,
    isLoading: loadingGates,
    mutate: mutateGates,
  } = useSWR<{ gates: GateRecord[] }>("/api/admin/gates", swrFetcher);

  const {
    data: staffData,
    isLoading: loadingStaff,
    mutate: mutateStaff,
  } = useSWR<{ staff: StaffRecord[] }>("/api/admin/staff", swrFetcher);

  const refreshAll = () => {
    mutateGates();
    mutateStaff();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <AdminSubNav />
      <h1 className="mb-4 text-2xl font-extrabold text-ink">
        Admins, Entry Gates &amp; Gatekeepers
      </h1>
      {loadingGates || loadingStaff ? (
        <div className="flex min-h-[260px] items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-brand" />
        </div>
      ) : (
        <StaffAndGatesManager
          gates={gatesData?.gates ?? []}
          staff={staffData?.staff ?? []}
          currentAdminId={user?.userId ?? ""}
          onRefresh={refreshAll}
        />
      )}
    </div>
  );
}

export default function AdminStaffPage() {
  return (
    <AuthGuard allowedRoles={["ADMIN"]} title="Admin Access Only">
      <AdminStaffContent />
    </AuthGuard>
  );
}
