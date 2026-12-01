"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BellRing, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock, Receipt, RotateCcw, Search, Utensils, Volume2, VolumeX, X,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import * as admin from "@/services/adminService";
import { ApiRequestError } from "@/services/apiClient";
import type { AdminOrder, OrderStatus, Pagination, StaffCall, StaffCallReason } from "@/types/api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/utils";
import { useOrderAlerts } from "@/lib/useOrderAlerts";

const POLL_MS = 10_000;
const HISTORY_PAGE_SIZE = 20;

const STATUS_LABEL: Record<OrderStatus, string> = {
  received: "New",
  preparing: "Preparing",
  ready: "Ready",
  served: "Served",
  cancelled: "Cancelled",
};

const STATUS_BADGE: Record<OrderStatus, "amber" | "blue" | "success" | "outline" | "destructive"> = {
  received: "amber",
  preparing: "blue",
  ready: "success",
  served: "outline",
  cancelled: "destructive",
};

/** Next step for staff; cancel is offered separately while an order is still active. */
const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  received: { status: "preparing", label: "Start preparing" },
  preparing: { status: "ready", label: "Mark ready" },
  ready: { status: "served", label: "Mark served" },
};

const REASON_LABEL: Record<StaffCallReason, string> = {
  general: "Waiter needed",
  water: "Drinking water",
  bill: "Bring the bill",
  cutlery: "Cutlery & napkins",
  clean: "Clean the table",
};

const isActive = (s: OrderStatus) => s === "received" || s === "preparing" || s === "ready";

function timeAgo(iso: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.floor(hours / 24)} d ago`;
}

function errorText(err: unknown) {
  return err instanceof ApiRequestError && err.status === 403
    ? "You do not have permission to view orders for this venue."
    : "Unable to load orders. Please try again.";
}

/** YYYY-MM-DD in the browser's local calendar, `daysAgo` days back. */
function localDate(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return new Intl.DateTimeFormat("en-CA").format(d);
}

export default function OrdersPage() {
  const { activeVenue } = useHospitalia();
  const venueId = activeVenue.id;

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [calls, setCalls] = useState<StaffCall[]>([]);
  const [tab, setTab] = useState<"active" | "history">("active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const requestSeq = useRef(0);

  // ---- sound alerts ----
  const alerts = useOrderAlerts();
  const soundEnabledRef = useRef(false);
  const playRef = useRef(alerts.play);
  soundEnabledRef.current = alerts.enabled;
  playRef.current = alerts.play;
  // Ids seen so far; null until the first load so existing orders don't beep on page open.
  const knownOrders = useRef<Set<string> | null>(null);
  const knownCalls = useRef<Set<string> | null>(null);

  const load = useCallback(
    async (silent = false) => {
      const seq = ++requestSeq.current;
      if (!silent) setLoading(true);
      try {
        const [o, c] = await Promise.all([admin.listOrders(venueId, { active: true }), admin.listStaffCalls(venueId)]);
        if (seq !== requestSeq.current) return; // a newer request (e.g. venue switch) superseded this one

        if (knownOrders.current === null || knownCalls.current === null) {
          knownOrders.current = new Set(o.map((x) => x.id));
          knownCalls.current = new Set(c.map((x) => x.id));
        } else {
          const freshOrders = o.filter((x) => x.status === "received" && !knownOrders.current!.has(x.id));
          const freshCalls = c.filter((x) => x.status === "open" && !knownCalls.current!.has(x.id));
          o.forEach((x) => knownOrders.current!.add(x.id));
          c.forEach((x) => knownCalls.current!.add(x.id));
          if (soundEnabledRef.current) {
            if (freshOrders.length) void playRef.current("order");
            else if (freshCalls.length) void playRef.current("call");
          }
        }

        setOrders(o);
        setCalls(c);
        setError(null);
        setLastUpdated(new Date());
      } catch (err) {
        if (seq !== requestSeq.current) return;
        setError(errorText(err));
      } finally {
        if (seq === requestSeq.current) {
          setLoading(false);
          setNow(Date.now());
        }
      }
    },
    [venueId]
  );

  // Initial load + refresh every 10s. Polling continues in background tabs (browsers throttle it
  // to roughly once a minute there) so staff still hear new orders while using another tab.
  useEffect(() => {
    knownOrders.current = null;
    knownCalls.current = null;
    void load();
    const timer = setInterval(() => void load(true), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void load(true);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const activeOrders = useMemo(
    () => orders.filter((o) => isActive(o.status)).sort((a, b) => +new Date(a.placedAt) - +new Date(b.placedAt)),
    [orders]
  );

  // Browser tab title shows how many things need attention
  const pending = activeOrders.filter((o) => o.status === "received").length + calls.filter((c) => c.status === "open").length;
  useEffect(() => {
    const original = document.title;
    document.title = pending > 0 ? `(${pending}) Orders & Calls` : "Orders & Calls";
    return () => {
      document.title = original;
    };
  }, [pending]);

  const changeStatus = async (order: AdminOrder, status: OrderStatus) => {
    if (status === "cancelled" && !window.confirm(`Cancel order ${order.orderId} for table ${order.tableNumber}?`)) return;
    setBusyId(order.id);
    setActionError(null);
    try {
      const saved = await admin.updateOrderStatus(venueId, order.id, status);
      setOrders((prev) => prev.map((o) => (o.id === saved.id ? saved : o)));
    } catch (err) {
      setActionError(err instanceof ApiRequestError ? err.message : "Could not update the order. Please try again.");
      void load(true);
    } finally {
      setBusyId(null);
    }
  };

  const changeCall = async (call: StaffCall, status: "acknowledged" | "resolved") => {
    setBusyId(call.id);
    setActionError(null);
    try {
      const saved = await admin.updateStaffCall(venueId, call.id, status);
      setCalls((prev) => (saved.status === "resolved" ? prev.filter((c) => c.id !== saved.id) : prev.map((c) => (c.id === saved.id ? saved : c))));
    } catch (err) {
      setActionError(err instanceof ApiRequestError ? err.message : "Could not update the request. Please try again.");
      void load(true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Orders &amp; Service Calls</h1>
            <Badge variant="success">Live</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Food ordered from the table app at {activeVenue.name}. This page refreshes every 10 seconds.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {lastUpdated && (
            <span className="text-[11px] text-zinc-400">
              Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}
          <Button
            variant={alerts.enabled ? "primary" : "outline"}
            size="sm"
            onClick={() => void alerts.toggle()}
            aria-pressed={alerts.enabled}
            aria-label={alerts.enabled ? "Turn sound alerts off" : "Turn sound alerts on"}
          >
            {alerts.enabled ? <Volume2 className="w-3.5 h-3.5 mr-1" /> : <VolumeX className="w-3.5 h-3.5 mr-1" />}
            <span>Sound {alerts.enabled ? "on" : "off"}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => void load()} aria-label="Refresh orders">
            <RotateCcw className="w-3.5 h-3.5 mr-1" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {alerts.enabled && !alerts.unlocked && (
        <p role="status" className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
          Sound alerts are on, but your browser needs one click anywhere on this page to allow audio. Keep this tab open to hear new orders.
        </p>
      )}

      {(error || actionError) && (
        <div role="alert" className="flex items-start justify-between gap-3 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl px-4 py-3">
          <span>{actionError ?? error}</span>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              void load();
            }}
            className="shrink-0 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {/* Waiter / service calls */}
      <section aria-labelledby="calls-heading" className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-zinc-100">
          <h2 id="calls-heading" className="flex items-center gap-2 text-sm font-bold text-zinc-900">
            <BellRing className="w-4 h-4 text-[#C85A2A]" />
            Service calls
            {calls.length > 0 && <Badge variant="coffee">{calls.length}</Badge>}
          </h2>
        </div>
        {calls.length === 0 ? (
          <p className="px-5 py-6 text-sm text-zinc-500">No open service calls. Guests can call a waiter from the table app.</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {calls.map((call) => (
              <li key={call.id} className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-zinc-900">Table {call.tableNumber}</span>
                    <Badge variant={call.status === "open" ? "amber" : "blue"}>{call.status === "open" ? "Waiting" : "On the way"}</Badge>
                    <span className="text-[11px] text-zinc-400">{timeAgo(call.createdAt, now)}</span>
                  </div>
                  <p className="text-sm text-zinc-700 mt-0.5">{REASON_LABEL[call.reason]}</p>
                  {call.note && <p className="text-xs text-zinc-500 mt-0.5">&ldquo;{call.note}&rdquo;</p>}
                </div>
                <div className="flex gap-2 shrink-0">
                  {call.status === "open" && (
                    <Button size="sm" variant="outline" disabled={busyId === call.id} onClick={() => changeCall(call, "acknowledged")}>
                      On my way
                    </Button>
                  )}
                  <Button size="sm" disabled={busyId === call.id} onClick={() => changeCall(call, "resolved")}>
                    <Check className="w-3.5 h-3.5 mr-1" />
                    Done
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Orders */}
      <section aria-labelledby="orders-heading" className="space-y-3">
        <h2 id="orders-heading" className="sr-only">
          Orders
        </h2>
        <div className="flex bg-zinc-100 p-1 rounded-xl text-xs w-fit" role="tablist" aria-label="Order view">
          {([
            ["active", `Active (${activeOrders.length})`],
            ["history", "History"],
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

        {tab === "history" ? (
          <OrderHistory venueId={venueId} now={now} />
        ) : loading && orders.length === 0 ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading orders">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 rounded-2xl bg-zinc-100 animate-pulse" />
            ))}
          </div>
        ) : activeOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center">
            <Receipt className="w-8 h-8 text-zinc-300 mx-auto" />
            <h3 className="mt-3 text-sm font-bold text-zinc-900">No active orders</h3>
            <p className="mt-1 text-sm text-zinc-500">New orders from guests appear here automatically.</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeOrders.map((order) => {
              const next = NEXT_STEP[order.status];
              const isNew = order.status === "received";
              return (
                <article
                  key={order.id}
                  className={`bg-white rounded-2xl border shadow-card p-4 flex flex-col gap-3 ${
                    isNew ? "border-amber-300 ring-1 ring-amber-200" : "border-zinc-200/80"
                  }`}
                >
                  <header className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">#{order.orderId}</span>
                        <Badge variant={STATUS_BADGE[order.status]}>{STATUS_LABEL[order.status]}</Badge>
                      </div>
                      <p className="mt-2 text-lg font-bold text-zinc-900 leading-none">Table {order.tableNumber}</p>
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
                      <Clock className="w-3 h-3" />
                      {timeAgo(order.placedAt, now)}
                    </span>
                  </header>

                  <ul className="space-y-1 text-sm text-zinc-800">
                    {order.items.map((item, idx) => (
                      <li key={`${item.itemId ?? item.name}-${idx}`} className="flex justify-between gap-3">
                        <span className="flex items-start gap-1.5 min-w-0">
                          <Utensils className="w-3.5 h-3.5 text-zinc-400 mt-0.5 shrink-0" />
                          <span className="truncate">
                            <span className="font-bold">{item.quantity} ×</span> {item.name}
                            {item.nameMr && item.nameMr !== item.name && <span className="text-zinc-400"> · {item.nameMr}</span>}
                          </span>
                        </span>
                        <span className="text-zinc-500 shrink-0">{formatCurrency(item.unitPrice * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>

                  {order.cookingNote && (
                    <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      <span className="font-bold">Note:</span> {order.cookingNote}
                    </p>
                  )}

                  <footer className="mt-auto pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-zinc-900">{formatCurrency(order.totalAmount)}</span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === order.id}
                        onClick={() => changeStatus(order, "cancelled")}
                        aria-label={`Cancel order ${order.orderId}`}
                      >
                        <X className="w-3.5 h-3.5 mr-1" />
                        Cancel
                      </Button>
                      {next && (
                        <Button size="sm" disabled={busyId === order.id} isLoading={busyId === order.id} onClick={() => changeStatus(order, next.status)}>
                          {order.status === "ready" && <CheckCircle2 className="w-3.5 h-3.5 mr-1" />}
                          {next.label}
                        </Button>
                      )}
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Order history: server-side search + date range + status filter + paging
// ---------------------------------------------------------------------------------------------

function OrderHistory({ venueId, now }: { venueId: string; now: number }) {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const seq = useRef(0);

  // Debounce typing so we don't query on every keystroke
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
      .searchOrders(venueId, { search: search || undefined, from: from || undefined, to: to || undefined, status: status || undefined, page, limit: HISTORY_PAGE_SIZE })
      .then((res) => {
        if (id !== seq.current) return;
        setItems(res.items);
        setPagination(res.pagination);
        setError(null);
      })
      .catch((err) => {
        if (id !== seq.current) return;
        setError(
          err instanceof ApiRequestError && err.status === 422
            ? err.details?.[0]?.message ?? "Check the filters and try again."
            : "Unable to load order history. Please try again."
        );
      })
      .finally(() => {
        if (id === seq.current) setLoading(false);
      });
  }, [venueId, search, from, to, status, page, retry]);

  const hasFilters = Boolean(searchInput || from || to || status);
  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setFrom("");
    setTo("");
    setStatus("");
    setPage(1);
  };
  const setRange = (daysBack: number) => {
    setFrom(localDate(daysBack));
    setTo(localDate(0));
    setPage(1);
  };

  const first = pagination && pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const last = pagination ? Math.min(pagination.page * pagination.limit, pagination.total) : 0;

  const field = "h-10 px-3 text-sm bg-white border border-zinc-300 rounded-xl text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#064E3B]/25 focus:border-[#064E3B]";

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-zinc-200/80 shadow-card space-y-3">
        <div className="relative">
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="order-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by order no., table or dish name…"
            className={`${field} w-full pl-9`}
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="order-from" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              From
            </label>
            <input id="order-from" type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={`${field} w-full`} />
          </div>
          <div>
            <label htmlFor="order-to" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              To
            </label>
            <input id="order-to" type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className={`${field} w-full`} />
          </div>
          <div className="col-span-2 lg:col-span-1">
            <label htmlFor="order-status" className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Status
            </label>
            <select
              id="order-status"
              value={status}
              onChange={(e) => { setStatus(e.target.value as "" | OrderStatus); setPage(1); }}
              className={`${field} w-full`}
            >
              <option value="">All statuses</option>
              {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 lg:col-span-1 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setRange(0)}>
              Today
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRange(6)}>
              7 days
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRange(29)}>
              30 days
            </Button>
            {hasFilters && (
              <Button size="sm" variant="ghost" onClick={clearFilters}>
                <X className="w-3.5 h-3.5 mr-1" />
                Clear
              </Button>
            )}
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

      {/* Results */}
      {loading && items.length === 0 ? (
        <div className="space-y-2" aria-busy="true" aria-label="Loading order history">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-2xl bg-zinc-100 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 && !error ? (
        <div className="bg-white rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center">
          <Receipt className="w-8 h-8 text-zinc-300 mx-auto" />
          <h3 className="mt-3 text-sm font-bold text-zinc-900">{hasFilters ? "No orders match your filters" : "No orders yet"}</h3>
          <p className="mt-1 text-sm text-zinc-500">
            {hasFilters ? "Try a different search or widen the date range." : "Orders placed from the table app will be listed here."}
          </p>
          {hasFilters && (
            <Button className="mt-4" size="sm" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <ul className={`space-y-2 transition-opacity ${loading ? "opacity-60" : ""}`} aria-live="polite">
          {items.map((order) => {
            const shown = order.items.slice(0, 3);
            const more = order.items.length - shown.length;
            const placed = new Date(order.placedAt);
            return (
              <li key={order.id} className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                <div className="sm:w-44 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded">#{order.orderId}</span>
                    <Badge variant={STATUS_BADGE[order.status]}>{STATUS_LABEL[order.status]}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-zinc-900">Table {order.tableNumber}</p>
                  <p className="text-[11px] text-zinc-400" title={placed.toLocaleString()}>
                    {placed.toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" })},{" "}
                    {placed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {timeAgo(order.placedAt, now)}
                  </p>
                </div>
                <p className="flex-1 min-w-0 text-sm text-zinc-700">
                  {shown.map((i) => `${i.quantity} × ${i.name}`).join(", ")}
                  {more > 0 && <span className="text-zinc-400"> +{more} more</span>}
                  {order.cookingNote && <span className="block text-xs text-amber-800 mt-0.5">Note: {order.cookingNote}</span>}
                </p>
                <p className="text-sm font-bold text-zinc-900 sm:text-right shrink-0">{formatCurrency(order.totalAmount)}</p>
              </li>
            );
          })}
        </ul>
      )}

      {/* Pagination */}
      {pagination && pagination.total > 0 && (
        <nav aria-label="Order history pages" className="flex items-center justify-between gap-3 pt-1">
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
