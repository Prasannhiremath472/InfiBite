"use client";

import React, { useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

/* Card */
export const SACard: React.FC<
  React.HTMLAttributes<HTMLDivElement> & { noPadding?: boolean }
> = ({ className, children, noPadding = false, ...props }) => (
  <div
    className={cn(
      "bg-white border border-zinc-200/90 rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
      !noPadding && "p-5",
      className
    )}
    {...props}
  >
    {children}
  </div>
);

/* Button */
interface SAButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "xs" | "sm" | "md" | "lg";
}

export const SAButton: React.FC<SAButtonProps> = ({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}) => {
  const variants = {
    primary:
      "bg-[#064E3B] text-white hover:bg-[#053e2f] border border-transparent shadow-xs",
    secondary:
      "bg-zinc-900 text-white hover:bg-zinc-800 border border-transparent",
    outline:
      "bg-white text-zinc-700 hover:bg-zinc-50 border border-zinc-200 hover:border-zinc-300",
    ghost: "bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 border border-transparent",
    danger:
      "bg-rose-600 text-white hover:bg-rose-700 border border-transparent shadow-xs",
  };
  const sizes = {
    xs: "h-7 px-2.5 text-xs gap-1 rounded-md",
    sm: "h-8 px-3 text-xs gap-1.5 rounded-md",
    md: "h-9 px-3.5 text-[13px] gap-1.5 rounded-md",
    lg: "h-10 px-4 text-sm gap-2 rounded-lg",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

/* Badge */
export type SABadgeVariant =
  | "neutral"
  | "emerald"
  | "amber"
  | "rose"
  | "sky"
  | "outline";

export const SABadge: React.FC<{
  variant?: SABadgeVariant;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}> = ({ variant = "neutral", children, className, dot = false }) => {
  const styles: Record<SABadgeVariant, string> = {
    neutral: "bg-zinc-100 text-zinc-700 border-zinc-200/80",
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    rose: "bg-rose-50 text-rose-700 border-rose-200",
    sky: "bg-sky-50 text-sky-800 border-sky-200",
    outline: "bg-white text-zinc-600 border-zinc-200",
  };
  const dotColors: Record<SABadgeVariant, string> = {
    neutral: "bg-zinc-500",
    emerald: "bg-emerald-600",
    amber: "bg-amber-500",
    rose: "bg-rose-600",
    sky: "bg-sky-600",
    outline: "bg-zinc-400",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium rounded-md border whitespace-nowrap",
        styles[variant],
        className
      )}
    >
      {dot && <span className={cn("w-1.5 h-1.5 rounded-full", dotColors[variant])} />}
      {children}
    </span>
  );
};

export function statusBadgeVariant(status: string): SABadgeVariant {
  switch (status) {
    case "Active":
    case "Paid":
    case "Completed":
    case "Resolved":
    case "Connected (Demo)":
      return "emerald";
    case "Trial":
    case "Trialing":
    case "Pending":
    case "Invited":
    case "Pending Invite":
    case "In Setup":
    case "In Progress":
    case "Sandbox Active":
    case "Partially Refunded":
      return "amber";
    case "Suspended":
    case "Past Due":
    case "Failed":
    case "Overdue":
    case "Cancelled":
    case "Deactivated":
    case "Urgent":
      return "rose";
    case "Draft":
    case "Refunded":
    case "Open":
      return "sky";
    default:
      return "neutral";
  }
}

/* Form Controls */
export const SAInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full h-9 px-3 text-[13px] bg-white border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/15 focus:border-[#064E3B] disabled:bg-zinc-50 disabled:text-zinc-500 transition-colors",
      className
    )}
    {...props}
  />
));
SAInput.displayName = "SAInput";

export const SASelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "w-full h-9 px-2.5 text-[13px] bg-white border border-zinc-200 rounded-md text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/15 focus:border-[#064E3B] disabled:bg-zinc-50 transition-colors",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
SASelect.displayName = "SASelect";

export const SATextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full px-3 py-2 text-[13px] bg-white border border-zinc-200 rounded-md text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/15 focus:border-[#064E3B] disabled:bg-zinc-50 transition-colors",
      className
    )}
    {...props}
  />
));
SATextarea.displayName = "SATextarea";

export const SASwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}> = ({ checked, onChange, disabled, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={cn(
      "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20 disabled:opacity-45 disabled:cursor-not-allowed",
      checked ? "bg-[#064E3B]" : "bg-zinc-200"
    )}
  >
    <span
      className={cn(
        "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-xs transform transition-transform",
        checked ? "translate-x-4" : "translate-x-0"
      )}
    />
  </button>
);

/* Page Header */
export const SAPageHeader: React.FC<{
  title: string;
  description?: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}> = ({ title, description, actions, badge }) => (
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-zinc-200/80 mb-5">
    <div>
      <div className="flex items-center gap-2.5">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
          {title}
        </h1>
        {badge}
      </div>
      {description && (
        <p className="text-[13px] text-zinc-500 mt-0.5">{description}</p>
      )}
    </div>
    {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

/* Modal */
export const SAModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl";
}> = ({ isOpen, onClose, title, description, children, maxWidth = "lg" }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", onKey);
    }
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widths = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "3xl": "max-w-3xl",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div
        className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative z-10 w-full bg-white rounded-xl border border-zinc-200 shadow-xl overflow-hidden my-8",
          widths[maxWidth]
        )}
      >
        <div className="px-5 py-4 border-b border-zinc-100 flex items-start justify-between bg-zinc-50/60">
          <div>
            <h3 className="text-sm font-semibold text-zinc-950">{title}</h3>
            {description && (
              <p className="text-xs text-zinc-500 mt-0.5">{description}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-700 p-1 rounded-md hover:bg-zinc-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

/* Confirm Dialog */
export const SAConfirmDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  children?: React.ReactNode;
}> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  danger = false,
  children,
}) => (
  <SAModal isOpen={isOpen} onClose={onClose} title={title} maxWidth="md">
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
            danger
              ? "bg-rose-50 text-rose-600 border border-rose-200"
              : "bg-amber-50 text-amber-700 border border-amber-200"
          )}
        >
          <AlertTriangle className="w-4 h-4" />
        </div>
        <p className="text-[13px] text-zinc-600 leading-relaxed">{message}</p>
      </div>
      {children}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
        <SAButton variant="outline" size="sm" onClick={onClose}>
          Cancel
        </SAButton>
        <SAButton
          variant={danger ? "danger" : "primary"}
          size="sm"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </SAButton>
      </div>
    </div>
  </SAModal>
);

/* Empty State */
export const SAEmptyState: React.FC<{
  icon: React.ElementType;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon: Icon, title, description, action }) => (
  <div className="py-12 px-4 text-center flex flex-col items-center justify-center">
    <div className="w-10 h-10 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-500 mb-3">
      <Icon className="w-5 h-5" />
    </div>
    <p className="text-sm font-medium text-zinc-900">{title}</p>
    <p className="text-xs text-zinc-500 mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
