"use client";

import React from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { cn } from "@/lib/utils";

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useSuperAdmin();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const icon =
          t.variant === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : t.variant === "error" ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          ) : t.variant === "warning" ? (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          );

        return (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto bg-white border border-zinc-200 rounded-lg shadow-lg p-3.5 flex items-start gap-2.5 transition-all"
            )}
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-zinc-900">{t.title}</p>
              {t.description && (
                <p className="text-xs text-zinc-500 mt-0.5">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-zinc-400 hover:text-zinc-700 p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
