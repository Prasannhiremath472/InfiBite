"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ShieldCheck, Lock, ArrowRight, KeyRound, CheckCircle2 } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { SuperAdminRole } from "@/super-admin/types";
import { SABadge, SAButton, SAInput } from "../ui/Primitives";

const loginSchema = z.object({
  email: z.string().email("Enter a valid @hospitalia.co.uk work email"),
  password: z.string().min(4, "Passphrase must be at least 4 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const SuperAdminLoginCard: React.FC<{ onSuccess?: () => void }> = ({
  onSuccess,
}) => {
  const { signIn, signInAsRole, db } = useSuperAdmin();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "edward@hospitalia.co.uk",
      password: "hospitalia-dev-owner",
    },
  });

  const onSubmit = (data: LoginFormValues) => {
    setAuthError(null);
    const res = signIn(data.email, data.password);
    if (!res.ok) {
      setAuthError(res.error ?? "Authentication failed.");
      return;
    }
    onSuccess?.();
  };

  const roles: { role: SuperAdminRole; desc: string }[] = [
    { role: "Super Owner", desc: "Full control + delete & ownership" },
    { role: "Super Admin", desc: "Operations, onboarding & plans" },
    { role: "Finance Admin", desc: "Billing, invoices & subscriptions" },
    { role: "Support Admin", desc: "Clients, venues & tickets only" },
  ];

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
            <SABadge variant="emerald">Developer Super Admin</SABadge>
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Internal SaaS Platform Control Plane · UK Production Prototype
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
                Isolated from Venue Admin & Guest Hub sessions
              </p>
            </div>
            <Lock className="w-4 h-4 text-zinc-400" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Internal Work Email
              </label>
              <SAInput
                type="email"
                placeholder="edward@hospitalia.co.uk"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-[11px] text-rose-600 mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Developer Passphrase
              </label>
              <SAInput
                type="password"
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
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {authError}
              </div>
            )}

            <SAButton type="submit" variant="primary" size="lg" className="w-full">
              <span>Authenticate & Enter Console</span>
              <ArrowRight className="w-4 h-4" />
            </SAButton>
          </form>

          {/* 1-Click Role Access for Prototype Evaluation */}
          <div className="pt-4 border-t border-zinc-100 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <KeyRound className="w-3 h-3" />
                Quick Demo Role Access
              </span>
              <span className="text-[11px] text-zinc-400">RBAC Active</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {roles.map((item) => {
                const user = db.superAdminUsers.find((u) => u.role === item.role);
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => {
                      signInAsRole(item.role);
                      onSuccess?.();
                    }}
                    className="text-left p-2.5 rounded-lg border border-zinc-200 hover:border-[#064E3B] hover:bg-emerald-50/40 transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-900 group-hover:text-[#064E3B]">
                        {item.role}
                      </span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-zinc-300 group-hover:text-[#064E3B]" />
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-1">
                      {user?.name ?? item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>
            2FA Enforced Policy · Local Demo Persistence · UK Market (GBP)
          </span>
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
        <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-500">
          <div className="w-4 h-4 border-2 border-[#064E3B] border-t-transparent rounded-full animate-spin" />
          <span>Loading Hospitalia Super Admin...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <SuperAdminLoginCard />;
  }

  return <>{children}</>;
};
