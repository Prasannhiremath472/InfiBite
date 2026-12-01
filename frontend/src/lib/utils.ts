import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const LOCALE = "en-IN";

/** Menu-style price: ₹40/-  (Indian digit grouping: ₹1,25,000/-). Hospitalia is INR-only. */
export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString(LOCALE)}/-`;
}

export function formatINR(amount: number): string {
  return formatCurrency(amount);
}

/** Exact money for bills and invoices: ₹1,234.50 */
export function formatMoney(amount: number): string {
  return new Intl.NumberFormat(LOCALE, { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

export function formatDate(dateStr: string | Date): string {
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" }).format(d);
}

export function formatTime(dateStr: string | Date): string {
  const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr;
  return new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit", hour12: true }).format(d);
}
