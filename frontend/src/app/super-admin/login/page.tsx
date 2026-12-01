"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { SuperAdminLoginCard } from "@/components/super-admin/auth/SuperAdminAuthGate";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  return (
    <SuperAdminLoginCard onSuccess={() => router.push("/super-admin")} />
  );
}
