"use client";

import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import { SuperAdminProvider } from "@/super-admin/context/SuperAdminContext";
import { SuperAdminAuthGate } from "./auth/SuperAdminAuthGate";
import { SuperAdminShell } from "./layout/SuperAdminShell";
import { ToastStack } from "./ui/ToastStack";

export const SuperAdminRootContainer: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const pathname = usePathname();
  const isLoginPage = pathname === "/super-admin/login";

  return (
    <SuperAdminProvider>
      {isLoginPage ? (
        <>
          <Suspense fallback={null}>{children}</Suspense>
          <ToastStack />
        </>
      ) : (
        <SuperAdminAuthGate>
          <SuperAdminShell>
            <Suspense fallback={<div className="text-xs text-zinc-500 p-6">Loading module...</div>}>
              {children}
            </Suspense>
          </SuperAdminShell>
        </SuperAdminAuthGate>
      )}
    </SuperAdminProvider>
  );
};
