"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useHospitalia } from "@/context/HospitaliaContext";

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center px-4">
      <div className="text-center max-w-sm">{children}</div>
    </div>
  );
}

/**
 * Renders the admin area only once the session and venue data are loaded.
 * The API enforces authorization on every call; this gate just provides the UX (redirects and states).
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { status, venues } = useHospitalia();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "unauthenticated") router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, pathname, router]);

  if (status === "ready" && venues.length > 0) return <>{children}</>;

  if (status === "ready") {
    return (
      <Centered>
        <h1 className="text-lg font-bold text-zinc-900">No venues available</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Your account has no venues assigned yet. Ask an owner or admin to give you access.
        </p>
      </Centered>
    );
  }

  if (status === "error") {
    return (
      <Centered>
        <h1 className="text-lg font-bold text-zinc-900">Unable to load your dashboard</h1>
        <p className="mt-1 text-sm text-zinc-500">Something went wrong while contacting the server.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 h-11 px-5 rounded-xl bg-[#064E3B] text-white text-sm font-semibold hover:bg-[#053d2e] focus:outline-none focus:ring-2 focus:ring-[#064E3B]/40 focus:ring-offset-2"
        >
          Try again
        </button>
      </Centered>
    );
  }

  return (
    <Centered>
      <div
        role="status"
        aria-live="polite"
        className="mx-auto h-8 w-8 rounded-full border-2 border-zinc-300 border-t-[#064E3B] animate-spin"
      />
      <p className="mt-3 text-sm text-zinc-500">
        {status === "unauthenticated" ? "Redirecting to sign in…" : "Loading your dashboard…"}
      </p>
    </Centered>
  );
}
