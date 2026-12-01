"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  Eye,
  RotateCcw,
  Search,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { InvoiceRecord, TransactionRecord } from "@/super-admin/types";
import { formatGBPExact, formatUKDateTime } from "@/super-admin/utils/formatters";
import { SADataTable } from "@/components/super-admin/ui/DataTable";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  SAModal,
  SAPageHeader,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";
import { InvoicePreviewModal } from "@/components/super-admin/ui/InvoicePreviewModal";

interface TxnRow extends TransactionRecord {
  clientName: string;
}

export default function BillingPaymentsPage() {
  const { db, recordRefund } = useSuperAdmin();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(
    null
  );
  const [refundTarget, setRefundTarget] = useState<TxnRow | null>(null);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState("");

  const kpis = useMemo(() => {
    const collected = db.transactions
      .filter((t) => t.status === "Paid")
      .reduce((s, t) => s + t.amountGBP, 0);
    const pending = db.invoices
      .filter((i) => i.status === "Pending" || i.status === "Overdue")
      .reduce((s, i) => s + i.totalGBP, 0);
    const failed = db.transactions
      .filter((t) => t.status === "Failed")
      .reduce((s, t) => s + t.amountGBP, 0);
    const refunds = db.transactions.reduce(
      (s, t) => s + (t.refundedAmountGBP ?? 0),
      0
    );
    const mrr = db.subscriptions
      .filter((s) => s.status === "Active")
      .reduce((s, sub) => s + sub.effectiveMonthlyGBP, 0);
    const totalRevenue = collected - refunds;

    return { totalRevenue, mrr, collected, pending, failed, refunds };
  }, [db.invoices, db.subscriptions, db.transactions]);

  const rows = useMemo<TxnRow[]>(() => {
    return db.transactions
      .map((t) => ({
        ...t,
        clientName:
          db.clients.find((c) => c.id === t.clientId)?.businessName ??
          t.clientId,
      }))
      .filter((r) => {
        const q = search.trim().toLowerCase();
        if (q) {
          const hit =
            r.id.toLowerCase().includes(q) ||
            r.clientName.toLowerCase().includes(q) ||
            r.invoiceNumber.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (statusFilter !== "All" && r.status !== statusFilter) return false;
        return true;
      });
  }, [db.clients, db.transactions, search, statusFilter]);

  const columns: ColumnDef<TxnRow, unknown>[] = [
    {
      accessorKey: "id",
      header: "Transaction ID",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-zinc-600">
          {row.original.id}
        </span>
      ),
    },
    {
      accessorKey: "clientName",
      header: "Client",
      cell: ({ row }) => (
        <Link
          href={`/super-admin/clients/${row.original.clientId}`}
          className="font-medium text-zinc-900 hover:text-[#064E3B]"
        >
          {row.original.clientName}
        </Link>
      ),
    },
    {
      accessorKey: "invoiceNumber",
      header: "Invoice",
      cell: ({ row }) => {
        const inv = db.invoices.find((i) => i.id === row.original.invoiceId);
        return (
          <button
            onClick={() => inv && setPreviewInvoice(inv)}
            className="font-mono text-xs text-[#064E3B] hover:underline"
          >
            {row.original.invoiceNumber}
          </button>
        );
      },
    },
    {
      accessorKey: "amountGBP",
      header: "Amount",
      cell: ({ row }) => (
        <span className="font-semibold tabular-nums text-zinc-950">
          {formatGBPExact(row.original.amountGBP)}
        </span>
      ),
    },
    {
      accessorKey: "currency",
      header: "Currency",
    },
    {
      accessorKey: "paymentDate",
      header: "Payment Date",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-500 tabular-nums">
          {formatUKDateTime(row.original.paymentDate)}
        </span>
      ),
    },
    {
      accessorKey: "paymentMethod",
      header: "Method",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <SABadge variant={statusBadgeVariant(row.original.status)} dot>
          {row.original.status}
        </SABadge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const inv = db.invoices.find((i) => i.id === row.original.invoiceId);
        return (
          <div className="flex items-center gap-1">
            {inv && (
              <SAButton
                variant="outline"
                size="xs"
                onClick={() => setPreviewInvoice(inv)}
              >
                <Eye className="w-3 h-3" />
                <span>Invoice</span>
              </SAButton>
            )}
            {row.original.status === "Paid" && (
              <SAButton
                variant="ghost"
                size="xs"
                onClick={() => {
                  setRefundTarget(row.original);
                  setRefundAmount(row.original.amountGBP);
                  setRefundReason("");
                }}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Refund</span>
              </SAButton>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Billing & Payments"
        description="GBP financial ledger, demo transaction monitoring, collections, and refunds."
        badge={<SABadge variant="amber">Demo Ledger · Live Gateway Disconnected</SABadge>}
        actions={
          <Link href="/super-admin/invoices">
            <SAButton variant="outline" size="sm">
              Manage Invoices
            </SAButton>
          </Link>
        }
      />

      <div className="p-3.5 rounded-lg bg-amber-50/80 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <span>
          <strong>Prototype Payment Notice:</strong> Live payment processing (Stripe / GoCardless) is not connected in this frontend prototype. All figures below reflect demo GBP transactions and manual ledger reconciliations.
        </span>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          { label: "Total Revenue", val: kpis.totalRevenue },
          { label: "Monthly Recurring", val: kpis.mrr },
          { label: "Collected Payments", val: kpis.collected },
          { label: "Pending Payments", val: kpis.pending },
          { label: "Failed Payments", val: kpis.failed },
          { label: "Refunds", val: kpis.refunds },
        ].map((k) => (
          <SACard key={k.label} className="p-3.5">
            <p className="text-[11px] font-medium text-zinc-500">{k.label}</p>
            <p className="text-lg font-semibold text-zinc-950 mt-1 tabular-nums">
              {formatGBPExact(k.val)}
            </p>
          </SACard>
        ))}
      </div>

      <SACard className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transaction ID, invoice number, or client..."
              className="pl-8"
            />
          </div>
          <div className="inline-flex flex-wrap bg-zinc-100 p-0.5 rounded-md text-xs">
            {["All", "Paid", "Pending", "Failed", "Refunded", "Partially Refunded"].map(
              (s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2.5 py-1 rounded font-medium ${
                    statusFilter === s
                      ? "bg-white text-zinc-950 shadow-2xs"
                      : "text-zinc-600"
                  }`}
                >
                  {s}
                </button>
              )
            )}
          </div>
        </div>
      </SACard>

      <SADataTable columns={columns} data={rows} pageSize={10} />

      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
      />

      <SAModal
        isOpen={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`Record Demo Refund — ${refundTarget?.invoiceNumber ?? ""}`}
        maxWidth="sm"
      >
        {refundTarget && (
          <form
            className="space-y-3 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              recordRefund(refundTarget.id, refundAmount, refundReason);
              setRefundTarget(null);
            }}
          >
            <div>
              <label className="block font-medium mb-1">
                Refund Amount (£, max {formatGBPExact(refundTarget.amountGBP)})
              </label>
              <SAInput
                type="number"
                step="0.01"
                min={0.01}
                max={refundTarget.amountGBP}
                value={refundAmount}
                onChange={(e) => setRefundAmount(Number(e.target.value) || 0)}
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Reason *</label>
              <SAInput
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="e.g. Goodwill credit"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <SAButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRefundTarget(null)}
              >
                Cancel
              </SAButton>
              <SAButton type="submit" variant="danger" size="sm">
                Record Refund
              </SAButton>
            </div>
          </form>
        )}
      </SAModal>
    </div>
  );
}
