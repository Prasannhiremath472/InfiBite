import React from "react";

/** Centered, mobile-first card used by the sign-in and invitation screens. */
export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#064E3B]">Hospitalia</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
        </div>
        <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-5 sm:p-6">{children}</div>
      </div>
    </main>
  );
}

export function AuthField({
  label,
  id,
  hint,
  ...props
}: { label: string; id: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-zinc-700 mb-1.5">
        {label}
      </label>
      <input
        id={id}
        className="w-full h-11 px-3 text-sm bg-white border border-zinc-300 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]"
        {...props}
      />
      {hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}

export function AuthSubmit({ loading, children }: { loading: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full h-11 rounded-xl bg-[#064E3B] text-white text-sm font-semibold hover:bg-[#053d2e] active:translate-y-px transition focus:outline-none focus:ring-2 focus:ring-[#064E3B]/40 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {loading ? "Please wait…" : children}
    </button>
  );
}

export function AuthError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
      {message}
    </p>
  );
}

/** Only allow same-site relative redirect targets (prevents open redirects via ?next=). */
export function safeNext(next: string | null, fallback = "/admin"): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : fallback;
}
