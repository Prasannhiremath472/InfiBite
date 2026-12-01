"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthCard, AuthError, AuthField, AuthSubmit, safeNext } from "@/components/auth/AuthCard";
import * as auth from "@/services/authService";
import { useHospitalia } from "@/context/HospitaliaContext";
import { ApiRequestError } from "@/services/apiClient";

function LoginForm() {
  const router = useRouter();
  const { beginSession } = useHospitalia();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await auth.login(email.trim(), password);
      beginSession();
      router.replace(next);
    } catch (err) {
      setError(
        err instanceof ApiRequestError && err.status === 401
          ? "Incorrect email or password."
          : err instanceof ApiRequestError
          ? err.message
          : "Unable to sign in. Please try again."
      );
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Sign in" subtitle="Access your venue dashboard">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <AuthField
          id="email"
          label="Email"
          type="email"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <AuthError message={error} />
        <AuthSubmit loading={loading}>Sign in</AuthSubmit>
      </form>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
