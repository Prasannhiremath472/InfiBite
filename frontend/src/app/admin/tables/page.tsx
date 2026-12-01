"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote, ChevronLeft, ChevronRight, Clock, CreditCard, IndianRupee, Printer, Receipt, RotateCcw, Search, Smartphone, Utensils, X,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import * as admin from "@/services/adminService";
import { ApiRequestError } from "@/services/apiClient";
import type { AdminOrder, Bill, BillStatus, Pagination, PaymentMethod, TableSummary } from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { BillSheet } from "@/components/billing/BillSheet";
import { formatDate, formatMoney, formatTime } from "@/lib/utils";

const POLL_MS = 10_000;
const PAGE_SIZE = 20;

const METHODS: { id: PaymentMethod; label: string; icon: React.ElementType }[] = [
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "other", label: "Other", icon: IndianRupee },
];

const STATUS_BADGE: Record<BillStatus, "amber" | "success" | "destructive"> = { pending: "amber", paid: "success", void: "destructive" };
const STATUS_LABEL: Record<BillStatus, string> = { pending: "Awaiting payment", paid: "Paid", void: "Void" };

function timeAgo(iso: string, now: number): string {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
}

function messageOf(err: unknown, fallback: string) {
  return err instanceof ApiRequestError && err.status !== 0 ? err.message : fallback;
}

/** Same dish/price ordered more than once on a table is shown as one line. */
function aggregateItems(orders: AdminOrder[]) {
  const map = new Map<string, { name: string; quantity: number; amount: number }>();
  for (const o of orders) {
    for (const i of o.items) {
      const key = `${i.name}|${i.unitPrice}`;
      const line = map.get(key) ?? { name: i.name, quantity: 0, amount: 0 };
      line.quantity += i.quantity;
      line.amount += i.unitPrice * i.quantity;
      map.set(key, line);
    }
  }
  return Array.from(map.values());
}

const field =
  "h-10 px-3 text-sm bg-white border border-zinc-300 rounded-xl text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]";

export default function TablesPage() {
  const { activeVenue } = useHospitalia();
  const venueId = activeVenue.id;

  const [tab, setTab] = useState<"tables" | "bills">("tables");
  const [tables, setTables] = useState<TableSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [generateFor, setGenerateFor] = useState<TableSummary | null>(null);
  const [openBill, setOpenBill] = useState<{ bill: Bill; paying: boolean } | null>(null);
  const seq = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      const id = ++seq.current;
      if (!silent) setLoading(true);
      try {
        const data = await admin.listTables(venueId);
        if (id !== seq.current) return;
        setTables(data);
        setError(null);
        setLastUpdated(new Date());
      } catch (err) {
        if (id !== seq.current) return;
        setError(err instanceof ApiRequestError && err.status === 403 ? "You do not have permission to view tables." : "Unable to load tables. Please try again.");
      } finally {
        if (id === seq.current) {
          setLoading(false);
          setNow(Date.now());
        }
      }
    },
    [venueId]
  );

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(true), POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const awaitingPayment = tables.filter((t) => t.pendingBill).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Tables &amp; Billing</h1>
            <Badge variant="success">Live</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Generate a GST bill for a table, confirm payment, and the table is cleared for the next guests.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[11px] text-zinc-400">
              Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => void load()} aria-label="Refresh tables">
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      <div className="flex bg-zinc-100 p-1 rounded-xl text-xs w-fit" role="tablist" aria-label="Billing view">
        {([
          ["tables", `Open tables (${tables.length})${awaitingPayment ? ` · ${awaitingPayment} to pay` : ""}`],
          ["bills", "Bills"],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-3 py-2 min-h-[36px] rounded-lg font-semibold transition-all ${
              tab === key ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "bills" ? (
        <BillsHistory venueId={venueId} onOpen={(bill) => setOpenBill({ bill, paying: false })} />
      ) : (
        <>
          {error && (
            <div role="alert" className="flex items-start justify-between gap-3 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl px-4 py-3">
              <span>{error}</span>
              <button type="button" onClick={() => void load()} className="shrink-0 font-semibold underline underline-offset-2">
                Try again
              </button>
            </div>
          )}

          {loading && tables.length === 0 ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading tables">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-48 rounded-2xl bg-zinc-100 animate-pulse" />
              ))}
            </div>
          ) : tables.length === 0 && !error ? (
            <div className="bg-white rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center">
              <Receipt className="w-8 h-8 text-zinc-300 mx-auto" />
              <h3 className="mt-3 text-sm font-bold text-zinc-900">No open tables</h3>
              <p className="mt-1 text-sm text-zinc-500">
                Tables with orders to bill appear here. When a bill is paid, its table disappears from this list.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {tables.map((t) => (
                <TableCard
                  key={t.tableNumber}
                  table={t}
                  now={now}
                  onGenerate={() => setGenerateFor(t)}
                  onOpenBill={(paying) => t.pendingBill && setOpenBill({ bill: t.pendingBill, paying })}
                />
              ))}
            </div>
          )}
        </>
      )}

      {generateFor && (
        <GenerateBillModal
          table={generateFor}
          venueId={venueId}
          onClose={() => setGenerateFor(null)}
          onCreated={(bill) => {
            setGenerateFor(null);
            setOpenBill({ bill, paying: false });
            void load(true);
          }}
          onStale={() => {
            setGenerateFor(null);
            void load(true);
          }}
        />
      )}

      {openBill && (
        <BillModal
          key={openBill.bill.id}
          bill={openBill.bill}
          startPaying={openBill.paying}
          venueId={venueId}
          onClose={() => setOpenBill(null)}
          onChanged={(bill) => {
            setOpenBill((cur) => (cur ? { ...cur, bill } : cur));
            void load(true);
          }}
        />
      )}

      {/* Print-only copy of the open bill (see the @media print rules in globals.css) */}
      {openBill && (
        <div id="print-bill" className="hidden print:block">
          <BillSheet bill={openBill.bill} venue={activeVenue} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

function TableCard({ table, now, onGenerate, onOpenBill }: { table: TableSummary; now: number; onGenerate: () => void; onOpenBill: (paying: boolean) => void }) {
  const lines = useMemo(() => aggregateItems(table.orders), [table.orders]);
  const pending = table.pendingBill;
  const total = pending ? pending.total : table.subtotal;

  return (
    <article className={`bg-white rounded-2xl border shadow-card p-4 flex flex-col gap-3 ${pending ? "border-amber-300 ring-1 ring-amber-200" : "border-zinc-200/80"}`}>
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xl font-bold text-zinc-900 leading-none">Table {table.tableNumber}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {pending ? (
              <Badge variant="amber">Bill {pending.billNumber} · awaiting payment</Badge>
            ) : table.notServed > 0 ? (
              <Badge variant="blue">{table.notServed} not served yet</Badge>
            ) : (
              <Badge variant="success">All served</Badge>
            )}
            <span className="text-[11px] text-zinc-400">
              {table.orders.length} order{table.orders.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>
        {table.oldestAt && (
          <span className="flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
            <Clock className="w-3 h-3" />
            {timeAgo(table.oldestAt, now)}
          </span>
        )}
      </header>

      {lines.length > 0 ? (
        <ul className="space-y-1 text-sm text-zinc-800">
          {lines.map((l) => (
            <li key={l.name} className="flex justify-between gap-3">
              <span className="flex items-start gap-1.5 min-w-0">
                <Utensils className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                <span className="truncate">
                  <span className="font-bold">{l.quantity} ×</span> {l.name}
                </span>
              </span>
              <span className="text-zinc-500 shrink-0">{formatMoney(l.amount)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500">All orders are on the bill below.</p>
      )}

      <footer className="mt-auto pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] text-zinc-400">{pending ? "Bill total" : "Running total (incl. GST)"}</p>
          <p className="text-base font-bold text-zinc-900">{formatMoney(total)}</p>
        </div>
        <div className="flex gap-2">
          {pending ? (
            <>
              <Button size="sm" variant="outline" onClick={() => onOpenBill(false)}>
                View bill
              </Button>
              <Button size="sm" onClick={() => onOpenBill(true)}>
                Confirm payment
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={onGenerate} disabled={table.orders.length === 0}>
              <Receipt className="w-3.5 h-3.5 mr-1" />
              Generate bill
            </Button>
          )}
        </div>
      </footer>
    </article>
  );
}

// ---------------------------------------------------------------------------------------------

function GenerateBillModal({
  table, venueId, onClose, onCreated, onStale,
}: {
  table: TableSummary;
  venueId: string;
  onClose: () => void;
  onCreated: (bill: Bill) => void;
  onStale: () => void;
}) {
  const [discount, setDiscount] = useState("");
  const [notes, setNotes] = useState("");
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lines = useMemo(() => aggregateItems(table.orders), [table.orders]);

  const discountNum = discount === "" ? 0 : Number(discount);
  const invalidDiscount = Number.isNaN(discountNum) || discountNum < 0 || discountNum > table.subtotal;
  const net = Math.max(0, table.subtotal - (invalidDiscount ? 0 : discountNum));
  const payable = Math.round(net);
  const needsForce = table.notServed > 0;
  const canSubmit = !busy && !invalidDiscount && (!needsForce || force);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const bill = await admin.generateBill(venueId, table.tableNumber, {
        discount: Math.round(discountNum * 100) / 100,
        notes: notes.trim(),
        force: needsForce ? force : false,
      });
      onCreated(bill);
    } catch (err) {
      setError(messageOf(err, "Could not generate the bill. Please try again."));
      if (err instanceof ApiRequestError && (err.errorCode === "BILL_ALREADY_PENDING" || err.errorCode === "NO_OPEN_ORDERS")) onStale();
      setBusy(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={`Generate bill · Table ${table.tableNumber}`} description="Review the items, add a discount if needed, then generate the bill." maxWidth="md">
      <div className="space-y-4 text-sm">
        <ul className="divide-y divide-zinc-100 border border-zinc-200 rounded-xl">
          {lines.map((l) => (
            <li key={l.name} className="flex justify-between gap-3 px-3 py-2">
              <span>
                <span className="font-bold">{l.quantity} ×</span> {l.name}
              </span>
              <span className="text-zinc-600">{formatMoney(l.amount)}</span>
            </li>
          ))}
          <li className="flex justify-between px-3 py-2 font-semibold bg-zinc-50 rounded-b-xl">
            <span>Sub total (incl. GST)</span>
            <span>{formatMoney(table.subtotal)}</span>
          </li>
        </ul>

        {needsForce && (
          <label className="flex items-start gap-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2.5 text-xs cursor-pointer">
            <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} className="mt-0.5 h-4 w-4" />
            <span>
              <b>{table.notServed} order{table.notServed === 1 ? " is" : "s are"} not marked served yet.</b> Tick to bill anyway.
            </span>
          </label>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="bill-discount" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Discount (₹)
            </label>
            <input
              id="bill-discount"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              placeholder="0"
              className={`${field} w-full`}
              aria-invalid={invalidDiscount}
            />
            {invalidDiscount && <p className="mt-1 text-[11px] text-rose-700">Enter an amount up to {formatMoney(table.subtotal)}.</p>}
          </div>
          <div>
            <label htmlFor="bill-notes" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Note (optional)
            </label>
            <input id="bill-notes" type="text" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${field} w-full`} />
          </div>
        </div>

        <div className="flex justify-between items-baseline bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5">
          <span className="text-zinc-600">Amount to collect (rounded to the rupee)</span>
          <span className="text-lg font-bold text-zinc-900">{formatMoney(payable)}</span>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!canSubmit} isLoading={busy}>
            Generate bill
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------------------------

function BillModal({
  bill, startPaying, venueId, onClose, onChanged,
}: {
  bill: Bill;
  startPaying: boolean;
  venueId: string;
  onClose: () => void;
  onChanged: (bill: Bill) => void;
}) {
  const { activeVenue } = useHospitalia();
  const [paying, setPaying] = useState(startPaying && bill.status === "pending");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justPaid, setJustPaid] = useState(false);

  const confirmPayment = async () => {
    setBusy(true);
    setError(null);
    try {
      onChanged(await admin.payBill(venueId, bill.id, { paymentMethod: method, reference: reference.trim() || undefined }));
      setPaying(false);
      setJustPaid(true);
    } catch (err) {
      setError(messageOf(err, "Could not confirm the payment. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const voidIt = async () => {
    if (!window.confirm(`Void bill ${bill.billNumber}? The orders go back to Table ${bill.tableNumber} so you can bill again.`)) return;
    setBusy(true);
    setError(null);
    try {
      onChanged(await admin.voidBill(venueId, bill.id));
    } catch (err) {
      setError(messageOf(err, "Could not void the bill. Only managers can void a bill."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={`Bill ${bill.billNumber}`} description={`Table ${bill.tableNumber}`} maxWidth="md">
      <div className="space-y-4">
        {justPaid && (
          <p role="status" className="text-sm font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
            Payment confirmed. Table {bill.tableNumber} is cleared — the guests&apos; order list has been reset.
          </p>
        )}

        <div className="rounded-xl border border-zinc-200 bg-white p-4 overflow-x-auto">
          <BillSheet bill={bill} venue={activeVenue} />
        </div>

        {paying && bill.status === "pending" && (
          <div className="space-y-3 border border-zinc-200 rounded-xl p-3 bg-zinc-50">
            <p className="text-sm font-semibold text-zinc-900">How did the guest pay?</p>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Payment method">
              {METHODS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={method === id}
                  onClick={() => setMethod(id)}
                  className={`flex flex-col items-center gap-1 py-2.5 min-h-[56px] rounded-xl border text-xs font-semibold transition-all ${
                    method === id ? "border-[#064E3B] bg-white text-[#064E3B] ring-2 ring-[#064E3B]/20" : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="pay-ref" className="block text-[11px] font-semibold text-zinc-600 mb-1">
                Reference (UPI transaction id / card last 4) — optional
              </label>
              <input id="pay-ref" type="text" maxLength={60} value={reference} onChange={(e) => setReference(e.target.value)} className={`${field} w-full`} />
            </div>
            <Button className="w-full h-11" onClick={confirmPayment} isLoading={busy} disabled={busy}>
              Confirm {formatMoney(bill.total)} received · clear Table {bill.tableNumber}
            </Button>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {bill.status === "pending" && !paying && (
            <>
              <Button variant="ghost" onClick={voidIt} disabled={busy}>
                Void bill
              </Button>
              <Button onClick={() => setPaying(true)}>Confirm payment</Button>
            </>
          )}
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-1.5" />
            Print
          </Button>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------------------------

function BillsHistory({ venueId, onOpen }: { venueId: string; onOpen: (bill: Bill) => void }) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<"" | BillStatus>("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Bill[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [exporting, setExporting] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const id = ++seq.current;
    setLoading(true);
    admin
      .searchBills(venueId, { search: search || undefined, from: from || undefined, to: to || undefined, status: status || undefined, page, limit: PAGE_SIZE })
      .then((res) => {
        if (id !== seq.current) return;
        setItems(res.items);
        setPagination(res.pagination);
        setError(null);
      })
      .catch((err) => {
        if (id !== seq.current) return;
        setError(messageOf(err, "Unable to load bills. Please try again."));
      })
      .finally(() => {
        if (id === seq.current) setLoading(false);
      });
  }, [venueId, search, from, to, status, page, retry]);

  const hasFilters = Boolean(searchInput || from || to || status);
  const clear = () => {
    setSearchInput("");
    setSearch("");
    setFrom("");
    setTo("");
    setStatus("");
    setPage(1);
  };
  const first = pagination && pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const last = pagination ? Math.min(pagination.page * pagination.limit, pagination.total) : 0;

  const exportCsv = async () => {
    setExporting(true);
    try {
      await admin.downloadReport(venueId, "bills");
    } catch (err) {
      setError(messageOf(err, "Could not export bills. Only managers can export."));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-zinc-200/80 shadow-card space-y-3">
        <div className="relative">
          <label htmlFor="bill-search" className="sr-only">
            Search bills
          </label>
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="bill-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by bill number or table…"
            className={`${field} w-full pl-9`}
          />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="bill-from" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              From
            </label>
            <input id="bill-from" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={`${field} w-full`} />
          </div>
          <div>
            <label htmlFor="bill-to" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              To
            </label>
            <input id="bill-to" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className={`${field} w-full`} />
          </div>
          <div className="col-span-2 lg:col-span-1">
            <label htmlFor="bill-status" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Status
            </label>
            <select id="bill-status" value={status} onChange={(e) => { setStatus(e.target.value as "" | BillStatus); setPage(1); }} className={`${field} w-full`}>
              <option value="">All bills</option>
              <option value="paid">Paid</option>
              <option value="pending">Awaiting payment</option>
              <option value="void">Void</option>
            </select>
          </div>
          <div className="col-span-2 lg:col-span-1 flex flex-wrap gap-2">
            {hasFilters && (
              <Button size="sm" variant="ghost" onClick={clear}>
                <X className="w-3.5 h-3.5 mr-1" />
                Clear
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={exportCsv} isLoading={exporting}>
              Export CSV
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start justify-between gap-3 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl px-4 py-3">
          <span>{error}</span>
          <button type="button" onClick={() => setRetry((n) => n + 1)} className="shrink-0 font-semibold underline underline-offset-2">
            Try again
          </button>
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading bills">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-2xl bg-zinc-100 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 && !error ? (
        <div className="bg-white rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center">
          <Receipt className="w-8 h-8 text-zinc-300 mx-auto" />
          <h3 className="mt-3 text-sm font-bold text-zinc-900">{hasFilters ? "No bills match your filters" : "No bills yet"}</h3>
          <p className="mt-1 text-sm text-zinc-500">{hasFilters ? "Try a different search or widen the date range." : "Bills you generate for tables will be listed here."}</p>
        </div>
      ) : (
        <ul className={`space-y-2 transition-opacity ${loading ? "opacity-60" : ""}`} aria-live="polite">
          {items.map((b) => {
            const d = new Date(b.createdAt);
            return (
              <li key={b.id} className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                <div className="sm:w-52 shrink-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">{b.billNumber}</span>
                    <Badge variant={STATUS_BADGE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-zinc-900">Table {b.tableNumber}</p>
                  <p className="text-[11px] text-zinc-400">
                    {formatDate(d)}, {formatTime(d)}
                  </p>
                </div>
                <p className="flex-1 min-w-0 text-sm text-zinc-700">
                  {b.items.slice(0, 3).map((i) => `${i.quantity} × ${i.name}`).join(", ")}
                  {b.items.length > 3 && <span className="text-zinc-400"> +{b.items.length - 3} more</span>}
                  {b.paymentMethod && <span className="block text-xs text-zinc-500 mt-0.5">Paid by {b.paymentMethod.toUpperCase()}</span>}
                </p>
                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <p className="text-sm font-bold text-zinc-900">{formatMoney(b.total)}</p>
                  <Button size="sm" variant="outline" onClick={() => onOpen(b)}>
                    View / print
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pagination && pagination.total > 0 && (
        <nav aria-label="Bill pages" className="flex items-center justify-between gap-3 pt-1">
          <p className="text-xs text-zinc-500">
            Showing {first}–{last} of {pagination.total}
          </p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-xs text-zinc-600 tabular-nums">
              {pagination.page} / {pagination.totalPages}
            </span>
            <Button size="sm" variant="outline" disabled={page >= pagination.totalPages || loading} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
