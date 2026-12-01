import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "success"
    | "warning"
    | "destructive"
    | "outline"
    | "coffee"
    | "emerald"
    | "amber"
    | "purple"
    | "blue"
    | "orange";
  size?: "sm" | "md";
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = "default",
  size = "sm",
  children,
  ...props
}) => {
  const baseStyles =
    "inline-flex items-center font-medium rounded-full transition-colors select-none";

  const variants = {
    default: "bg-[#FAF0E8] text-[#B84718] border border-[#EAD8CA]",
    orange: "bg-[#FAF0E8] text-[#B84718] border border-[#EAD8CA] font-bold",
    coffee: "bg-[#C85A2A] text-white border border-[#B84718] font-bold",
    emerald: "bg-[#FAF0E8] text-[#B84718] border border-[#EAD8CA]",
    success: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    warning: "bg-amber-50 text-amber-900 border border-amber-200",
    amber: "bg-amber-50 text-amber-900 border border-amber-200",
    destructive: "bg-rose-50 text-rose-700 border border-rose-200",
    outline: "border border-zinc-200 text-zinc-700 bg-white",
    purple: "bg-purple-50 text-purple-700 border border-purple-200",
    blue: "bg-sky-50 text-sky-800 border border-sky-200",
  };

  const sizes = {
    sm: "text-[11px] px-2 py-0.5 gap-1",
    md: "text-xs px-2.5 py-1 gap-1.5",
  };

  return (
    <span
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </span>
  );
};
