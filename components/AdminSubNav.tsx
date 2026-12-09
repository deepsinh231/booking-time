"use client";

import { CreditCard, LayoutDashboard, Store, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_TABS = [
  { href: "/admin", label: "Overview & Bookings", icon: LayoutDashboard },
  { href: "/admin/pos", label: "Counter POS Booking", icon: Store },
  { href: "/admin/physical", label: "Issue Physical Pass", icon: CreditCard },
  { href: "/admin/staff", label: "Gates & Staff Management", icon: Users },
];

export function AdminSubNav() {
  const pathname = usePathname();

  return (
    <div className="print:hidden mb-6 flex gap-2 overflow-x-auto border-b border-edge pb-3">
      {ADMIN_TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive =
          tab.href === "/admin/pos"
            ? pathname === "/admin/pos" || pathname === "/admin/counter"
            : pathname === tab.href;

        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              isActive
                ? "bg-brand text-brand-ink shadow-sm"
                : "border border-edge bg-surface-card text-ink-muted hover:bg-surface-muted hover:text-ink"
            }`}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
