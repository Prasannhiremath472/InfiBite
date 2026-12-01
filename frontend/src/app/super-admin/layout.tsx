import type { Metadata } from "next";
import React from "react";
import { SuperAdminRootContainer } from "@/components/super-admin/SuperAdminRootContainer";

export const metadata: Metadata = {
  title: "HOSPITALIA — Developer Super Admin Panel",
  description:
    "Internal SaaS control plane for managing hospitality clients, venues, subscriptions, billing, and platform operations.",
};

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SuperAdminRootContainer>{children}</SuperAdminRootContainer>;
}
