"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ShieldCheck, Lock, ArrowRight } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { SABadge, SAButton, SAInput } from "../ui/Primitives";

const loginSchema = z.object({
  email: z.string().email("Enter your work email address"),
  password: z.string().min(1, "Enter your password"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const SuperAdminLoginCard: React.FC<{ onSuccess?: () => void }> = ({
  onSuccess,
}) => {
  const { signIn } = useSuperAdmin();
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setAuthError(null);
    setSubmitting(true);
    const res = await signIn(data.email, data.password);
    setSubmitting(false);
    if (!res.ok) {
      setAuthError(res.error ?? "Authentication failed.");
      return;
    }
    onSuccess?.();
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-[440px] space-y-5">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="w-11 h-11 rounded-lg bg-[#064E3B] text-white flex items-center justify-center font-bold text-lg shadow-sm mb-3">
            H
          </div>
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold tracking-tight text-zinc-950">
              HOSPITALIA
            </span>
            <SABadge variant="emerald">Platform Console</SABadge>
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Internal SaaS Platform Control Plane
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-white border border-zinc-200 rounded-xl shadow-sm p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5">
            <div>
              <h1 className="text-sm font-semibold text-zinc-950">
                Sign in to Platform Console
              </h1>
              <p className="text-xs text-zinc-500">
                Separate from venue admin and guest sessions
              </p>
            </div>
            <Lock className="w-4 h-4 text-zinc-400" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
            <div>
              <label htmlFor="sa-email" className="block text-xs font-medium text-zinc-700 mb-1">
                Work Email
              </label>
              <SAInput
                id="sa-email"
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="you@company.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-[11px] text-rose-600 mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="sa-password" className="block text-xs font-medium text-zinc-700 mb-1">
                Password
              </label>
              <SAInput
                id="sa-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••••••"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-[11px] text-rose-600 mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {authError && (
              <div role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {authError}
              </div>
            )}

            <SAButton type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
              <span>{submitting ? "Signing in…" : "Sign in"}</span>
              <ArrowRight className="w-4 h-4" />
            </SAButton>
          </form>
        </div>

        <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>India Market (INR) · Authorised platform staff only</span>
        </div>
      </div>
    </div>
  );
};

export const SuperAdminAuthGate: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, hydrated } = useSuperAdmin();

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center">
        <div role="status" className="flex items-center gap-2.5 text-xs font-medium text-zinc-500">
          <div className="w-4 h-4 border-2 border-[#064E3B] border-t-transparent rounded-full animate-spin" />
          <span>Loading Hospitalia Platform Console…</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <SuperAdminLoginCard />;
  }

  return <>{children}</>;
};
