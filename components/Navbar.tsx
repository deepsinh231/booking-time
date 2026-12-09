"use client";

import {
  BookOpen,
  Flame,
  LogIn,
  LogOut,
  Menu,
  QrCode,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ToastProvider";

const NAV_LINKS = [
  { href: "/", label: "Book Tickets", icon: Ticket },
  { href: "/gate", label: "Gate Scanner", icon: QrCode },
  { href: "/admin", label: "Admin Portal", icon: ShieldCheck },
  { href: "/notes", label: "Design Notes", icon: BookOpen },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const { user: staff, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const handleLogout = async () => {
    try {
      await logout();
      showToast("Logged out successfully", "success");
      router.push("/login");
    } catch {
      showToast("Failed to log out", "error");
    }
  };

  return (
    <header className="print:hidden sticky top-0 z-40 border-b border-edge-warm bg-surface-elevated backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="animate-glow flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#ff9a1f] to-[#e0307a] text-white shadow-lg shadow-[#e0307a]/30">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-sm font-bold tracking-tight text-ink sm:text-base">
              Shree Temple Garba 2026
            </span>
            <span className="hidden text-[11px] font-medium text-accent sm:block">
              Official Navratri Pass &amp; Gate System
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const Icon = link.icon;
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-soft text-brand"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {!mounted ? (
            <div className="h-8 w-24" />
          ) : staff ? (
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-edge-warm bg-accent-soft px-3 py-1 text-xs font-semibold text-ink">
                {staff.role === "ADMIN"
                  ? `Admin: ${staff.name}`
                  : `${staff.gateName ?? "Gate"}: ${staff.name}`}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface-card px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-brand-ink hover:bg-brand-hover"
            >
              <LogIn className="h-3.5 w-3.5" />
              Staff Login
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-ink hover:bg-surface-muted md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-edge bg-surface-card px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? "bg-brand-soft text-brand"
                      : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
            <div className="mt-2 border-t border-edge pt-2">
              {staff ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    {staff.role === "ADMIN"
                      ? `Admin: ${staff.name}`
                      : `${staff.gateName ?? "Gate"}: ${staff.name}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface-muted px-3 py-1.5 text-xs font-semibold text-ink"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand px-3.5 py-2.5 text-sm font-semibold text-brand-ink"
                >
                  <LogIn className="h-4 w-4" />
                  Staff Login
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
