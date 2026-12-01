"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard, AuthError, AuthField, AuthSubmit } from "@/components/auth/AuthCard";
import * as auth from "@/services/authService";
import { useHospitalia } from "@/context/HospitaliaContext";
import { ApiRequestError } from "@/services/apiClient";

function AcceptInviteForm() {
  const router = useRouter();
  const { beginSession } = useHospitalia();
  const token = useSearchParams().get("token") ?? "";
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await auth.acceptInvite(token, password, name.trim() || undefined);
      beginSession();
      router.replace("/admin");
    } catch (err) {
      const detail = err instanceof ApiRequestError ? err.details?.[0]?.message : undefined;
      setError(detail ?? (err instanceof ApiRequestError ? err.message : "Unable to activate your account."));
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthCard title="Invitation link invalid" subtitle="Ask your team owner to send a new invitation." >
        <p className="text-sm text-zinc-600 text-center">This link is missing its invitation token.</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set up your account" subtitle="Choose a password to join your team">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <AuthField id="name" label="Your name (optional)" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 10 characters with upper-case, lower-case and a number."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <AuthField
          id="confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <AuthError message={error} />
        <AuthSubmit loading={loading}>Activate account</AuthSubmit>
      </form>
    </AuthCard>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={null}>
      <AcceptInviteForm />
    </Suspense>
  );
}
