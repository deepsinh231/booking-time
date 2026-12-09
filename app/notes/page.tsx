import {
  CheckCircle2,
  Coins,
  Lock,
  MailCheck,
  QrCode,
  Search,
  ShieldAlert,
  Sparkles,
  Users,
  Wand2,
} from "lucide-react";

const NOTES = [
  {
    icon: Sparkles,
    title: "Multi-Day Festival & Dynamic Past-Date Protection",
    body: "Admin can configure festival dates from the portal. Once the festival begins, any past calendar dates are automatically locked against new bookings while remaining nights stay open. All-Days Pass availability after start is also admin-configurable.",
  },
  {
    icon: CheckCircle2,
    title: "Smart Family Pass Savings Math",
    body: "2 Adult Day Passes ($30) + 2 Child Day Passes ($16) total $46/day, whereas a Family Pass is $40/day. Whenever >= 2 Adults and >= 2 Children are selected on chosen dates, the UI surfaces a 1-click $6/day savings conversion.",
  },
  {
    icon: Wand2,
    title: "Standalone Dandiya-Only Orders",
    body: "Devotees who forgot to add Dandiya sticks during their pass booking (or only want Dandiya) can purchase Dandiya Sticks standalone without selecting an entry pass. Both backend and gate scanner block entry check-in and physical pass binding on Dandiya-only orders, allowing Dandiya handover only.",
  },
  {
    icon: Users,
    title: "Date-Specific Headcount & Partial Per-Person Check-In",
    body: "Gate verification computes allowed Adults, Children (5–11), and Under-5 strictly for the selected festival date (so All-Days + single-day combos never over-count on other days). Gatekeepers enter exact arriving counts with frontend/backend validation, allowing remaining group members to check in later.",
  },
  {
    icon: Lock,
    title: "18+ Payer, 10-Digit Phone Validation & Privacy Masking",
    body: "Bookings require explicit 18+ confirmation and exact 10-digit mobile numbers enforced on both forms and API validators. All API responses, PDFs, and emails mask mobile numbers to show only the first 2 digits (e.g., 95********), and WhatsApp share opens the contact picker so passes can be sent to any number.",
  },
  {
    icon: QrCode,
    title: "Digital-to-Physical Pass State Locking",
    body: "When an online buyer chooses Physical Pass Pickup and receives a printed card at the temple counter, binding atomically sets isDigitalQrRevoked = true so scanning the old mobile QR triggers a RED denial alert, while phone lookups still list all bookings for that number.",
  },
  {
    icon: ShieldAlert,
    title: "Serializable Multi-Gate Concurrency Control",
    body: "Check-ins execute inside PostgreSQL Serializable transactions (prisma.$transaction), preventing simultaneous duplicate scans across multiple entry gates and locking Dandiya handover globally across all gates.",
  },
  {
    icon: MailCheck,
    title: "Background Email Queue & One-Time Delivery Limit",
    body: "Booking creation queues A5 PDF generation and rich HTML email delivery via Next.js after() so checkout responds instantly. An emailSentAt timestamp enforces a strict one-time email limit per booking to prevent spam or duplicate dispatches.",
  },
  {
    icon: Search,
    title: "2-Second Debounced Search, Pagination & No-Reload Admin UI",
    body: "Both /gate and /admin use 2-second debounced partial search (phone, name, GRB, or PHY code) with 10-per-page server-side pagination and SWR keepPreviousData so filtering never flashes or reloads the page.",
  },
  {
    icon: Coins,
    title: "Counter POS, Dynamic Pricing & Automatic Light/Dark Theme",
    body: "Organizers have a dedicated Walk-In Counter POS (/admin/pos) for Cash/UPI bookings with thermal/A5 print receipts, live pricing & staff/gate management, automatic system light/dark Navratri Night theme, and mobile-ready PWA support.",
  },
];

export default function NotesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 rounded-2xl border border-edge-warm bg-surface-card p-6 shadow-xs">
        <h1 className="text-2xl font-extrabold text-ink">
          Design Decisions &amp; Architecture Notes
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Business assumptions, extra features, security guarantees, and
          multi-gate concurrency patterns behind Shree Temple Garba 2026.
        </p>
      </div>

      <div className="space-y-4">
        {NOTES.map((note) => {
          const Icon = note.icon;
          return (
            <article
              key={note.title}
              className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">{note.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {note.body}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
