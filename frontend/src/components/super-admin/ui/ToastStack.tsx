"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { cn } from "@/lib/utils";
import { SAButton, SAModal } from "./Primitives";

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast, inviteLink, clearInviteLink } = useSuperAdmin();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the link is selectable in the box below */
    }
  };

  return (
    <>
      <SAModal isOpen={Boolean(inviteLink)} onClose={clearInviteLink} title={inviteLink?.title ?? ""} description={inviteLink?.description} maxWidth="md">
        <div className="space-y-3">
          <input
            readOnly
            value={inviteLink?.url ?? ""}
            onFocus={(e) => e.currentTarget.select()}
            aria-label="One-time link"
            className="w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-mono text-zinc-800"
          />
          <p className="text-[11px] text-zinc-500">
            This link works once and expires. It is shown only now, so copy it before closing. No email is sent automatically.
          </p>
          <div className="flex justify-end gap-2">
            <SAButton variant="outline" size="sm" onClick={clearInviteLink}>Close</SAButton>
            <SAButton variant="primary" size="sm" onClick={copy}>{copied ? "Copied" : "Copy link"}</SAButton>
          </div>
        </div>
      </SAModal>
      {toasts.length > 0 && (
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
      )}
    </>
  );
};
