"use client";

import React from "react";
import { Download, Printer, Send, CheckCircle2 } from "lucide-react";
import { InvoiceRecord } from "@/super-admin/types";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { formatINRExact, formatDate } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SAModal,
  statusBadgeVariant,
} from "./Primitives";

interface InvoicePreviewModalProps {
  invoice: InvoiceRecord | null;
  onClose: () => void;
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  invoice,
  onClose,
}) => {
  const { db, sendInvoiceReminder, markInvoicePaid, pushToast } = useSuperAdmin();

  if (!invoice) return null;

  const client = db.clients.find((c) => c.id === invoice.clientId);

  const handleDownloadInvoiceHtml = () => {
    const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>${invoice.invoiceNumber}</title>
<style>body{font-family:Inter,system-ui,sans-serif;padding:40px;color:#18181b;max-width:760px;margin:auto}table{width:100%;border-collapse:collapse;margin:24px 0}th,td{border-bottom:1px solid #e4e4e7;padding:10px 8px;text-align:left}th{font-size:11px;text-transform:uppercase;color:#71717a}.right{text-align:right}</style>
</head>
<body>
<h1>${esc(db.settings.legalEntity)}</h1>
<p>GSTIN: ${esc(db.settings.gstin || "—")}</p>
<hr/>
<h2>Invoice ${invoice.invoiceNumber}</h2>
<p><strong>Billed To:</strong> ${esc(client?.businessName ?? invoice.clientId)} (${esc(client?.billingContact ?? "")})<br/>
<strong>Billing Period:</strong> ${esc(invoice.billingPeriod)}<br/>
<strong>Issue Date:</strong> ${formatDate(invoice.issueDate)} · <strong>Due Date:</strong> ${formatDate(invoice.dueDate)}<br/>
<strong>Status:</strong> ${invoice.status}</p>
<table>
<thead><tr><th>Description</th><th class="right">Qty</th><th class="right">Unit (₹)</th><th class="right">Total (₹)</th></tr></thead>
<tbody>
${invoice.lineItems
  .map(
    (li) =>
      `<tr><td>${esc(li.description)}</td><td class="right">${li.quantity}</td><td class="right">${formatINRExact(li.unitPriceINR)}</td><td class="right">${formatINRExact(li.totalINR)}</td></tr>`
  )
  .join("")}
</tbody>
</table>
<p class="right">Subtotal: ${formatINRExact(invoice.subtotalINR)}<br/>
GST (${Math.round(invoice.gstRate * 100)}%): ${formatINRExact(invoice.gstINR)}<br/>
<strong>Total Due (INR): ${formatINRExact(invoice.totalINR)}</strong></p>
</body></html>`;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${invoice.invoiceNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: `Downloaded ${invoice.invoiceNumber}`,
      description: "Saved GST invoice statement (HTML/print-ready).",
      variant: "success",
    });
  };

  return (
    <SAModal
      isOpen={Boolean(invoice)}
      onClose={onClose}
      title={`Invoice ${invoice.invoiceNumber}`}
      description="GST Tax Invoice Preview"
      maxWidth="2xl"
    >
      <div className="space-y-5">
        <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-5 space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-zinc-200">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-[#064E3B] text-white flex items-center justify-center text-xs font-bold">
                  H
                </div>
                <span className="font-semibold text-sm text-zinc-950">
                  {db.settings.legalEntity}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                GSTIN: {db.settings.gstin} · India
              </p>
              <p className="text-xs text-zinc-500">{db.settings.supportEmail}</p>
            </div>
            <div className="sm:text-right">
              <div className="flex sm:justify-end items-center gap-2">
                <span className="font-mono text-sm font-semibold text-zinc-900">
                  {invoice.invoiceNumber}
                </span>
                <SABadge variant={statusBadgeVariant(invoice.status)} dot>
                  {invoice.status}
                </SABadge>
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Issued: {formatDate(invoice.issueDate)}
              </p>
              <p className="text-xs text-zinc-500">
                Due: {formatDate(invoice.dueDate)}
              </p>
            </div>
          </div>

          {/* Client Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                Billed To
              </p>
              <p className="font-semibold text-zinc-900 mt-1">
                {client?.businessName ?? invoice.clientId}
              </p>
              <p className="text-zinc-600">Attn: {client?.billingContact}</p>
              <p className="text-zinc-500">{client?.businessEmail}</p>
              <p className="text-zinc-500">
                {client?.city}, {client?.country}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                Billing Period
              </p>
              <p className="font-medium text-zinc-900 mt-1">
                {invoice.billingPeriod}
              </p>
              <p className="text-zinc-500 mt-1">
                Subscription Ref: <span className="font-mono">{invoice.subscriptionId}</span>
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white border border-zinc-200 rounded-md overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold">Description</th>
                  <th className="text-right px-3 py-2 font-semibold">Qty</th>
                  <th className="text-right px-3 py-2 font-semibold">Unit</th>
                  <th className="text-right px-3 py-2 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {invoice.lineItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2.5 text-zinc-800 font-medium">
                      {item.description}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-600">
                      {item.quantity}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-zinc-600">
                      {formatINRExact(item.unitPriceINR)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-medium text-zinc-900">
                      {formatINRExact(item.totalINR)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-60 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINRExact(invoice.subtotalINR)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>GST ({Math.round(invoice.gstRate * 100)}%)</span>
                <span className="tabular-nums">{formatINRExact(invoice.gstINR)}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-zinc-950 pt-2 border-t border-zinc-200">
                <span>Total (INR)</span>
                <span className="tabular-nums">{formatINRExact(invoice.totalINR)}</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] text-zinc-500 bg-white border border-zinc-200 rounded px-3 py-2">
            Payments are recorded manually: no payment gateway is connected. Use “Mark paid” only after you have confirmed the money in your bank or UPI account.
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SAButton
              variant="outline"
              size="sm"
              onClick={handleDownloadInvoiceHtml}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF / Statement</span>
            </SAButton>
            <SAButton
              variant="outline"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </SAButton>
          </div>

          <div className="flex items-center gap-2">
            <SAButton
              variant="outline"
              size="sm"
              onClick={() => sendInvoiceReminder(invoice.id)}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send Invoice</span>
            </SAButton>
            {(invoice.status === "Pending" || invoice.status === "Overdue") && (
              <SAButton
                variant="primary"
                size="sm"
                onClick={() => {
                  markInvoicePaid(invoice.id, "Bank Transfer");
                  onClose();
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark as Paid (Manual)</span>
              </SAButton>
            )}
          </div>
        </div>
      </div>
    </SAModal>
  );
};
