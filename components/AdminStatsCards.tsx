"use client";

import { DollarSign, Package, Ticket, Users } from "lucide-react";

export interface AdminKpis {
  totalRevenue: number;
  onlineRevenue: number;
  counterRevenue: number;
  totalBookings: number;
  expectedHeadcount: {
    adults: number;
    children: number;
    under5: number;
    total: number;
  };
  checkedInHeadcount: {
    adults: number;
    children: number;
    under5: number;
    total: number;
  };
  dandiyaSold: number;
  dandiyaDistributed: number;
  activeDate: string;
}

export function AdminStatsCards({ kpis }: { kpis: AdminKpis }) {
  const cards = [
    {
      title: "Total Revenue",
      value: `$${kpis.totalRevenue.toLocaleString()}`,
      sub: `Online $${kpis.onlineRevenue} • Counter $${kpis.counterRevenue}`,
      icon: DollarSign,
    },
    {
      title: "Total Bookings",
      value: kpis.totalBookings.toString(),
      sub: "Confirmed online & walk-in orders",
      icon: Ticket,
    },
    {
      title: `Checked-In (${kpis.activeDate})`,
      value: `${kpis.checkedInHeadcount.total} / ${kpis.expectedHeadcount.total}`,
      sub: `Adults ${kpis.checkedInHeadcount.adults} • Kids ${kpis.checkedInHeadcount.children} • U5 ${kpis.checkedInHeadcount.under5}`,
      icon: Users,
    },
    {
      title: "Dandiya Inventory",
      value: `${kpis.dandiyaDistributed} / ${kpis.dandiyaSold}`,
      sub: "Distributed vs. Total Sold pairs",
      icon: Package,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {card.title}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-extrabold text-ink">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{card.sub}</p>
          </div>
        );
      })}
    </div>
  );
}
