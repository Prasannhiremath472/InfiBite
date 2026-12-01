"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  Eye,
  Send,
  CheckCircle2,
  Search,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { InvoiceRecord } from "@/super-admin/types";
import { formatGBPExact, formatUKDate } from "@/super-admin/utils/formatters";
import { SADataTable } from "@/components/super-admin/ui/DataTable";
import {
  SABadge,
  SAButton,
  SACard,
  SAInput,
  SAModal,
  SAPageHeader,
  SASelect,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";
import { InvoicePreviewModal } from "@/components/super-admin/ui/InvoicePreviewModal";

interface InvoiceRow extends InvoiceRecord {
  clientName: string;
}

export default function InvoicesPage() {
  const searchParams = useSearchParams();
  const { db, markInvoicePaid, sendInvoiceReminder, createManualInvoice } =
    useSuperAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(
    null
  );

  const [newOpen, setNewOpen] = useState(
    searchParams.get("action") === "new"
  );
  const [newForm, setNewForm] = useState({
    clientId: db.clients[0]?.id ?? "",
    description: "Custom NFC Plaque Hardware Batch (20 Units)",
    subtotalGBP: 180,
    dueDays: 14,
  });

  const rows = useMemo<InvoiceRow[]>(() => {
    return db.invoices
      .map((inv) => ({
        ...inv,
        clientName:
          db.clients.find((c) => c.id === inv.clientId)?.businessName ??
          inv.clientId,
      }))
      .filter((r) => {
        const q = search.trim().toLowerCase();
        if (q) {
          const hit =
            r.invoiceNumber.toLowerCase().includes(q) ||
            r.clientName.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (statusFilter !== "All" && r.status !== statusFilter) return false;
        return true;
      });
  }, [db.clients, db.invoices, search, statusFilter]);

  const columns: ColumnDef<InvoiceRow, unknown>[] = [
    {
      accessorKey: "invoiceNumber",
      header: "Invoice Number",
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-zinc-900">
          {row.original.invoiceNumber}
        </span>
      ),
    },
    {
      accessorKey: "clientName",
      header: "Client",
    },
    {
      accessorKey: "billingPeriod",
      header: "Billing Period",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-500">
          {row.original.billingPeriod}
        </span>
      ),
    },
    {
      accessorKey: "issueDate",
      header: "Issue Date",
      cell: ({ row }) => (
        <span className="text-xs tabular-nums">
          {formatUKDate(row.original.issueDate)}
        </span>
      ),
    },
    {
      accessorKey: "dueDate",
      header: "Due Date",
      cell: ({ row }) => (
        <span className="text-xs tabular-nums">
          {formatUKDate(row.original.dueDate)}
        </span>
      ),
    },
    {
      accessorKey: "subtotalGBP",
      header: "Subtotal",
      cell: ({ row }) => (
        <span className="tabular-nums">
          {formatGBPExact(row.original.subtotalGBP)}
        </span>
      ),
    },
    {
      accessorKey: "vatGBP",
      header: "VAT (20%)",
      cell: ({ row }) => (
        <span className="tabular-nums text-zinc-500">
          {formatGBPExact(row.original.vatGBP)}
        </span>
      ),
    },
    {
      accessorKey: "totalGBP",
      header: "Total",
      cell: ({ row }) => (
        <span className="font-semibold tabular-nums text-zinc-950">
          {formatGBPExact(row.original.totalGBP)}
        </span>
      ),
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
      cell: ({ row }) => (
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <SAButton
            variant="outline"
            size="xs"
            onClick={() => setPreviewInvoice(row.original)}
          >
            <Eye className="w-3 h-3" />
            <span>View</span>
          </SAButton>
          <SAButton
            variant="ghost"
            size="xs"
            onClick={() => sendInvoiceReminder(row.original.id)}
            title="Send Invoice"
          >
            <Send className="w-3 h-3" />
          </SAButton>
          {(row.original.status === "Pending" ||
            row.original.status === "Overdue") && (
            <SAButton
              variant="ghost"
              size="xs"
              onClick={() =>
                markInvoicePaid(row.original.id, "Manual Recording")
              }
              title="Mark as Paid (Manual)"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            </SAButton>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Invoices"
        description="UK VAT invoice registry, statement downloads, and manual payment reconciliation."
        badge={<SABadge variant="neutral">{db.invoices.length} Invoices</SABadge>}
        actions={
          <SAButton
            variant="primary"
            size="md"
            onClick={() => setNewOpen(true)}
          >
            <Plus className="w-4 h-4" />
            <span>Create Manual Invoice</span>
          </SAButton>
        }
      />

      <SACard className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice number or client..."
              className="pl-8"
            />
          </div>
          <div className="inline-flex bg-zinc-100 p-0.5 rounded-md text-xs">
            {["All", "Paid", "Pending", "Overdue", "Refunded"].map((s) => (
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
            ))}
          </div>
        </div>
      </SACard>

      <SADataTable
        columns={columns}
        data={rows}
        pageSize={10}
        onRowClick={(r) => setPreviewInvoice(r)}
      />

      <InvoicePreviewModal
        invoice={previewInvoice}
        onClose={() => setPreviewInvoice(null)}
      />

      <SAModal
        isOpen={newOpen}
        onClose={() => setNewOpen(false)}
        title="Create Manual UK VAT Invoice"
        maxWidth="md"
      >
        <form
          className="space-y-3 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            createManualInvoice(newForm);
            setNewOpen(false);
          }}
        >
          <div>
            <label className="block font-medium mb-1">Client *</label>
            <SASelect
              value={newForm.clientId}
              onChange={(e) =>
                setNewForm({ ...newForm, clientId: e.target.value })
              }
            >
              {db.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName}
                </option>
              ))}
            </SASelect>
          </div>
          <div>
            <label className="block font-medium mb-1">Line Description *</label>
            <SAInput
              required
              value={newForm.description}
              onChange={(e) =>
                setNewForm({ ...newForm, description: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">
                Subtotal (£ excl. VAT) *
              </label>
              <SAInput
                type="number"
                min={1}
                step="0.01"
                value={newForm.subtotalGBP}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    subtotalGBP: Number(e.target.value) || 0,
                  })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Payment Terms (Days)</label>
              <SAInput
                type="number"
                min={1}
                value={newForm.dueDays}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    dueDays: Number(e.target.value) || 14,
                  })
                }
              />
            </div>
          </div>
          <p className="text-[11px] text-zinc-500 bg-zinc-50 border border-zinc-200 rounded p-2">
            Total incl. {db.settings.defaultVatRate}% UK VAT:{" "}
            <strong>
              {formatGBPExact(
                newForm.subtotalGBP * (1 + db.settings.defaultVatRate / 100)
              )}
            </strong>
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNewOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton type="submit" variant="primary" size="sm">
              Generate Invoice
            </SAButton>
          </div>
        </form>
      </SAModal>
    </div>
  );
}
