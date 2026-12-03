"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard, AuthError, AuthField, AuthSubmit } from "@/components/auth/AuthCard";
import { ApiRequestError } from "@/services/apiClient";
import { platformAcceptInvite } from "@/super-admin/services/platformClient";

function PlatformInviteForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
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
      await platformAcceptInvite(token, password);
      router.replace("/super-admin");
    } catch (err) {
      const detail = err instanceof ApiRequestError ? err.details?.[0]?.message : undefined;
      setError(detail ?? (err instanceof ApiRequestError ? err.message : "Unable to activate your account."));
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthCard title="Invitation link invalid" subtitle="Ask a platform owner to send a new invitation.">
        <p className="text-sm text-zinc-600 text-center">This link is missing its invitation token.</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Set up your console account" subtitle="Choose a password to join the Hospitalia platform team">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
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

export default function PlatformInvitePage() {
  return (
    <Suspense fallback={null}>
      <PlatformInviteForm />
    </Suspense>
  );
}
