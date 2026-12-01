import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "brass" | "coffee" | "orange";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      "inline-flex items-center justify-center font-medium rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none";

    const variants = {
      primary:
        "bg-[#C85A2A] text-white hover:bg-[#B84718] focus:ring-[#C85A2A] shadow-sm font-bold active:scale-[0.98]",
      orange:
        "bg-[#C85A2A] text-white hover:bg-[#B84718] focus:ring-[#C85A2A] shadow-md font-bold active:scale-[0.98]",
      coffee:
        "bg-[#C85A2A] text-white hover:bg-[#B84718] focus:ring-[#C85A2A] shadow-sm font-bold active:scale-[0.98]",
      secondary:
        "bg-[#FAF0E8] text-[#B84718] hover:bg-[#F3E3D6] focus:ring-[#C85A2A] active:scale-[0.98]",
      outline:
        "border border-[#EAD8CA] bg-white text-[#B84718] hover:bg-[#FAF4EE] hover:border-[#D97D52] focus:ring-[#C85A2A] shadow-sm active:scale-[0.98]",
      ghost:
        "text-[#B84718] hover:text-[#8D2F0E] hover:bg-[#FAF4EE] focus:ring-[#C85A2A]",
      danger:
        "bg-rose-700 text-white hover:bg-rose-800 focus:ring-rose-500 shadow-sm active:scale-[0.98]",
      brass:
        "bg-gradient-to-r from-[#D96B36] via-[#C85A2A] to-[#B84718] text-white font-semibold hover:brightness-105 shadow-sm active:scale-[0.98]",
    };

    const sizes = {
      sm: "text-xs px-3 py-1.5 gap-1.5 h-8",
      md: "text-sm px-4 py-2 gap-2 h-9",
      lg: "text-sm px-5 py-2.5 gap-2.5 h-11",
      icon: "p-2 h-9 w-9",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
