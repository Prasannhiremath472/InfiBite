"use client";

import React from "react";
import {
  CreditCard,
  Check,
  Download,
  Sparkles,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function BillingPage() {
  const invoices = [
    {
      id: "INV-2026-1102",
      date: "01 Nov 2026",
      amount: "£79.00",
      status: "Paid",
      pdf: "#",
    },
    {
      id: "INV-2026-1002",
      date: "01 Oct 2026",
      amount: "£79.00",
      status: "Paid",
      pdf: "#",
    },
    {
      id: "INV-2026-0902",
      date: "01 Sep 2026",
      amount: "£79.00",
      status: "Paid",
      pdf: "#",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Subscription & Billing
            </h1>
            <Badge variant="purple">Pro Plan</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Manage your UK SaaS subscription tier, active venues quota, and HMRC VAT invoices.
          </p>
        </div>
      </div>

      {/* Plan Card */}
      <div className="bg-gradient-to-br from-emerald-950 via-[#064E3B] to-[#032b20] text-white p-8 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Sparkles className="w-64 h-64 text-emerald-400" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-xs uppercase tracking-widest text-emerald-300 font-bold">
              Current Plan
            </span>
            <h2 className="text-3xl font-extrabold text-white mt-1">
              Hospitalia Pro
            </h2>
            <p className="text-sm text-emerald-100/90 mt-1 max-w-lg leading-relaxed">
              Full multi-tenant access for up to 5 UK venues, unlimited QR & NFC plaques, Apple & Google Wallet passes, and allergen compliance matrices.
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-6 text-xs text-emerald-200">
              <div className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Unlimited QR & NFC Plaques</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>UK 14-Allergen Matrix</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Anonymous Delayed Feedback</span>
              </div>
            </div>
          </div>

          <div className="text-left md:text-right bg-white/10 p-5 rounded-2xl border border-white/15 backdrop-blur-sm shrink-0">
            <span className="text-xs text-emerald-300 font-medium">Billed Monthly</span>
            <div className="text-3xl font-extrabold text-white mt-1">
              £79.00{" "}
              <span className="text-xs font-normal text-emerald-200">+ VAT</span>
            </div>
            <p className="text-[10px] text-emerald-300 mt-1">
              Next renewal: 01 Dec 2026
            </p>

            <div className="mt-4">
              <Button
                variant="brass"
                size="sm"
                onClick={() =>
                  alert("You are on Hospitalia Pro. Enterprise custom tiers available on request.")
                }
                className="w-full text-xs"
              >
                Upgrade to Enterprise
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
        <div className="p-5 border-b border-zinc-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-900">
            HMRC VAT Billing History
          </h3>
          <Badge variant="outline">UK Registered: GB 924 8192 10</Badge>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 font-semibold">
            <tr>
              <th className="p-4">Invoice Reference</th>
              <th className="p-4">Billing Date</th>
              <th className="p-4">Amount (GBP)</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {invoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-zinc-50/60 transition-colors">
                <td className="p-4 font-mono font-bold text-zinc-800">
                  {inv.id}
                </td>
                <td className="p-4 text-zinc-600">{inv.date}</td>
                <td className="p-4 font-bold text-zinc-900">{inv.amount}</td>
                <td className="p-4">
                  <Badge variant="emerald">{inv.status}</Badge>
                </td>
                <td className="p-4 text-right">
                  <button
                    onClick={() =>
                      alert(`Downloading UK HMRC Tax Invoice ${inv.id}`)
                    }
                    className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-lg hover:bg-zinc-100"
                    title="Download invoice"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
