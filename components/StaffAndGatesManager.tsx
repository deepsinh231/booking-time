"use client";

import { DoorOpen, KeyRound, Loader2, ShieldPlus, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";
import { ApiClientError, apiFetch } from "@/lib/apiClient";

export interface GateRecord {
  id: string;
  name: string;
  locationNote: string | null;
  isActive: boolean;
  _count: {
    gatekeepers: number;
    checkInLogs: number;
  };
}

export interface StaffRecord {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "GATEKEEPER";
  isActive: boolean;
  gateId: string | null;
  gate: { id: string; name: string; isActive: boolean } | null;
  createdAt: string;
}

export function StaffAndGatesManager({
  gates,
  staff,
  currentAdminId,
  onRefresh,
}: {
  gates: GateRecord[];
  staff: StaffRecord[];
  currentAdminId: string;
  onRefresh: () => void;
}) {
  const { showToast } = useToast();

  // Gate form
  const [gateName, setGateName] = useState("");
  const [gateNote, setGateNote] = useState("");
  const [creatingGate, setCreatingGate] = useState(false);

  // Gatekeeper form
  const [gkName, setGkName] = useState("");
  const [gkEmail, setGkEmail] = useState("");
  const [gkPassword, setGkPassword] = useState("");
  const [gkGateId, setGkGateId] = useState(gates.find((g) => g.isActive)?.id ?? "");
  const [creatingGk, setCreatingGk] = useState(false);

  // Admin form
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const handleCreateGate = async (e: FormEvent) => {
    e.preventDefault();
    if (gateName.trim().length < 2) {
      showToast("Gate name must be at least 2 characters.", "error");
      return;
    }

    setCreatingGate(true);
    try {
      await apiFetch("/api/admin/gates", {
        method: "POST",
        body: JSON.stringify({
          name: gateName.trim(),
          locationNote: gateNote.trim() || undefined,
        }),
      });
      setGateName("");
      setGateNote("");
      showToast("Entry gate created!", "success");
      onRefresh();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to create gate.",
        "error"
      );
    } finally {
      setCreatingGate(false);
    }
  };

  const handleToggleGate = async (gate: GateRecord) => {
    try {
      await apiFetch("/api/admin/gates", {
        method: "PATCH",
        body: JSON.stringify({ id: gate.id, isActive: !gate.isActive }),
      });
      showToast("Gate status updated.", "success");
      onRefresh();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to update gate.",
        "error"
      );
    }
  };

  const handleCreateGatekeeper = async (e: FormEvent) => {
    e.preventDefault();
    const targetGateId = gkGateId || gates.find((g) => g.isActive)?.id || "";
    if (!gkName.trim() || !gkEmail.trim() || gkPassword.length < 6 || !targetGateId) {
      showToast(
        "Fill name, valid email, password (min 6 chars), and select an active gate.",
        "error"
      );
      return;
    }

    setCreatingGk(true);
    try {
      await apiFetch("/api/admin/staff", {
        method: "POST",
        body: JSON.stringify({
          name: gkName.trim(),
          email: gkEmail.trim(),
          password: gkPassword,
          role: "GATEKEEPER",
          gateId: targetGateId,
        }),
      });
      setGkName("");
      setGkEmail("");
      setGkPassword("");
      showToast("Gatekeeper login created!", "success");
      onRefresh();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to create gatekeeper.",
        "error"
      );
    } finally {
      setCreatingGk(false);
    }
  };

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminName.trim() || !adminEmail.trim() || adminPassword.length < 6) {
      showToast("Fill name, valid email, and password (min 6 chars).", "error");
      return;
    }

    setCreatingAdmin(true);
    try {
      await apiFetch("/api/admin/staff", {
        method: "POST",
        body: JSON.stringify({
          name: adminName.trim(),
          email: adminEmail.trim(),
          password: adminPassword,
          role: "ADMIN",
        }),
      });
      setAdminName("");
      setAdminEmail("");
      setAdminPassword("");
      showToast("Admin account created!", "success");
      onRefresh();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to create admin.",
        "error"
      );
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleToggleStaff = async (member: StaffRecord) => {
    try {
      await apiFetch("/api/admin/staff", {
        method: "PATCH",
        body: JSON.stringify({ id: member.id, isActive: !member.isActive }),
      });
      showToast("Staff status updated.", "success");
      onRefresh();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to update staff.",
        "error"
      );
    }
  };

  const handleResetPassword = async (member: StaffRecord) => {
    const newPassword = window.prompt(
      `Enter new password (min 6 chars) for ${member.name}:`
    );
    if (!newPassword) return;
    if (newPassword.length < 6) {
      showToast("Password must be at least 6 characters.", "error");
      return;
    }

    try {
      await apiFetch("/api/admin/staff", {
        method: "PATCH",
        body: JSON.stringify({ id: member.id, newPassword }),
      });
      showToast(`Password reset for ${member.email}.`, "success");
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : "Failed to reset password.",
        "error"
      );
    }
  };

  const gatekeepers = staff.filter((s) => s.role === "GATEKEEPER");
  const admins = staff.filter((s) => s.role === "ADMIN");
  const activeGates = gates.filter((g) => g.isActive);

  return (
    <div className="space-y-8">
      {/* Section A: Gates */}
      <section className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <DoorOpen className="h-5 w-5 text-brand" />
          <h2 className="text-base font-bold text-ink">
            Section A — Manage Entry Gates
          </h2>
        </div>

        <form onSubmit={handleCreateGate} className="mb-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={gateName}
            onChange={(e) => setGateName(e.target.value)}
            placeholder="Gate Name (e.g., Gate 2 - East Entrance)"
            className="min-w-[220px] flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2 text-sm text-ink"
          />
          <input
            type="text"
            value={gateNote}
            onChange={(e) => setGateNote(e.target.value)}
            placeholder="Location Note (Optional)"
            className="min-w-[180px] flex-1 rounded-xl border border-edge bg-surface px-3.5 py-2 text-sm text-ink"
          />
          <button
            type="submit"
            disabled={creatingGate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-60"
          >
            {creatingGate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Add Gate
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-edge text-ink-muted">
                <th className="py-2 pr-3">Gate Name</th>
                <th className="py-2 pr-3">Gatekeepers</th>
                <th className="py-2 pr-3">Check-In Logs</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {gates.map((g) => (
                <tr key={g.id}>
                  <td className="py-2.5 pr-3 font-semibold text-ink">
                    {g.name}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-muted">
                    {g._count.gatekeepers}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-muted">
                    {g._count.checkInLogs}
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleGate(g)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${g.isActive
                        ? "bg-success-soft text-success"
                        : "bg-danger-soft text-danger"
                        }`}
                    >
                      {g.isActive ? "Active" : "Disabled"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section B: Gatekeepers */}
      <section className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-brand" />
          <h2 className="text-base font-bold text-ink">
            Section B — Gatekeeper Accounts
          </h2>
        </div>

        <form
          onSubmit={handleCreateGatekeeper}
          className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5"
        >
          <input
            type="text"
            value={gkName}
            onChange={(e) => setGkName(e.target.value)}
            placeholder="Full Name"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
          />
          <input
            type="email"
            value={gkEmail}
            onChange={(e) => setGkEmail(e.target.value)}
            placeholder="Email Address"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
          />
          <input
            type="password"
            value={gkPassword}
            onChange={(e) => setGkPassword(e.target.value)}
            placeholder="Password (min 6)"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
          />
          <select
            value={gkGateId}
            onChange={(e) => setGkGateId(e.target.value)}
            aria-label="Assign Gate"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
          >
            {activeGates.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={creatingGk}
            className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-60"
          >
            {creatingGk ? "Creating..." : "Create Gatekeeper Login"}
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-edge text-ink-muted">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Assigned Gate</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {gatekeepers.map((gk) => (
                <tr key={gk.id}>
                  <td className="py-2.5 pr-3 font-semibold text-ink">
                    {gk.name}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-muted">{gk.email}</td>
                  <td className="py-2.5 pr-3">
                    <span className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                      {gk.gate?.name ?? "Unassigned"}
                    </span>
                  </td>
                  <td className="flex gap-2 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleStaff(gk)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${gk.isActive
                        ? "bg-success-soft text-success"
                        : "bg-danger-soft text-danger"
                        }`}
                    >
                      {gk.isActive ? "Active" : "Suspended"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResetPassword(gk)}
                      className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-surface-muted"
                    >
                      <KeyRound className="h-3 w-3" />
                      Reset Password
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section C: Admins */}
      <section className="rounded-2xl border border-edge bg-surface-card p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <ShieldPlus className="h-5 w-5 text-brand" />
          <h2 className="text-base font-bold text-ink">
            Section C — Manage Admin Accounts
          </h2>
        </div>

        <form
          onSubmit={handleCreateAdmin}
          className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4"
        >
          <input
            type="text"
            value={adminName}
            onChange={(e) => setAdminName(e.target.value)}
            placeholder="Admin Full Name"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
          />
          <input
            type="email"
            value={adminEmail}
            onChange={(e) => setAdminEmail(e.target.value)}
            placeholder="Email Address"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
          />
          <input
            type="password"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            placeholder="Password (min 6)"
            className="rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
          />
          <button
            type="submit"
            disabled={creatingAdmin}
            className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-brand-ink hover:bg-brand-hover disabled:opacity-60"
          >
            {creatingAdmin ? "Creating..." : "Create Admin Account"}
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-edge text-ink-muted">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {admins.map((a) => (
                <tr key={a.id}>
                  <td className="py-2.5 pr-3 font-semibold text-ink">
                    {a.name} {a.id === currentAdminId ? "(You)" : ""}
                  </td>
                  <td className="py-2.5 pr-3 text-ink-muted">{a.email}</td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      disabled={a.id === currentAdminId}
                      onClick={() => handleToggleStaff(a)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold disabled:opacity-50 ${a.isActive
                        ? "bg-success-soft text-success"
                        : "bg-danger-soft text-danger"
                        }`}
                    >
                      {a.isActive ? "Active" : "Deactivated"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
