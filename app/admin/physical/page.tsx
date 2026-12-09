"use client";

import { Loader2 } from "lucide-react";
import { Suspense, use } from "react";
import { AdminSubNav } from "@/components/AdminSubNav";
import { AuthGuard } from "@/components/AuthGuard";
import { PhysicalPassLinker } from "@/components/PhysicalPassLinker";

function AdminPhysicalContent({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const resolved = use(searchParams);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <AdminSubNav />
      <h1 className="mb-4 text-2xl font-extrabold text-ink">
        Physical Pass Issuance &amp; QR Revocation
      </h1>
      <PhysicalPassLinker initialCode={resolved.code ?? ""} />
    </div>
  );
}

export default function AdminPhysicalPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  return (
    <AuthGuard allowedRoles={["ADMIN"]} title="Admin Access Only">
      <Suspense
        fallback={
          <div className="flex min-h-[280px] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-brand" />
          </div>
        }
      >
        <AdminPhysicalContent searchParams={searchParams} />
      </Suspense>
    </AuthGuard>
  );
}
