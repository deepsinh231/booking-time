"use client";

import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/ToastProvider";
import { AppButton } from "@/components/ui/AppButton";
import { AppInput } from "@/components/ui/AppInput";
import { ApiClientError } from "@/lib/apiClient";
import { apiService } from "@/lib/services/apiService";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { refreshAuth } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid staff email address.";
    }
    if (!password) {
      errs.password = "Password is required.";
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await apiService.auth.login(
        email.trim().toLowerCase(),
        password
      );
      await refreshAuth();
      showToast(`Welcome back, ${res.data.user.name}!`, "success");
      router.push(res.data.user.role === "ADMIN" ? "/admin" : "/gate");
    } catch (err) {
      if (err instanceof ApiClientError) {
        const nextErrs: Record<string, string> = {};
        for (const fe of err.fieldErrors) {
          nextErrs[fe.field] = fe.message;
        }
        setFieldErrors(nextErrs);
        showToast(err.message, "error");
      } else {
        showToast("Unable to sign in. Please try again.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-edge-warm bg-surface-card p-6 shadow-md sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-brand-ink">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-ink">Staff Portal Login</h1>
          <p className="mt-1 text-xs text-ink-muted">
            Sign in with your Temple Admin or Gatekeeper credentials
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AppInput
            label="Email Address"
            type="email"
            isRequired
            value={email}
            onChange={setEmail}
            placeholder="admin@templegarba.org"
            startIcon={<Mail className="h-4 w-4" />}
            error={fieldErrors.email}
          />

          <div className="space-y-1.5">
            <AppInput
              label="Password"
              type={showPassword ? "text" : "password"}
              isRequired
              value={password}
              onChange={setPassword}
              placeholder="Enter password"
              startIcon={<Lock className="h-4 w-4" />}
              error={fieldErrors.password}
            />
            <div className="flex justify-end">
              <AppButton
                label={showPassword ? "Hide Password" : "Show Password"}
                variant="ghost"
                size="sm"
                icon={
                  showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )
                }
                onClick={() => setShowPassword((prev) => !prev)}
              />
            </div>
          </div>

          <AppButton
            type="submit"
            label="Sign In to Portal"
            variant="primary"
            size="lg"
            width="100%"
            isLoading={submitting}
          />
        </form>

        <div className="mt-5 rounded-xl border border-edge bg-surface-muted p-3 text-xs text-ink-muted">
          <p className="font-semibold text-ink">Seeded Super Admin (Dev Hint):</p>
          <p className="mt-0.5">Email: admin@templegarba.org</p>
        </div>
      </div>
    </div>
  );
}
