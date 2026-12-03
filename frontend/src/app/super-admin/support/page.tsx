"use client";

import React, { useMemo, useState } from "react";
import { Send, CheckCircle2, MessageSquare } from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { TicketPriority, TicketStatus } from "@/super-admin/types";
import { formatDateTime } from "@/super-admin/utils/formatters";
import {
  SABadge,
  SAButton,
  SACard,
  SAPageHeader,
  SASelect,
  SATextarea,
  statusBadgeVariant,
} from "@/components/super-admin/ui/Primitives";
import { cn } from "@/lib/utils";

export default function SupportTicketsPage() {
  const { db, replyToTicket, updateTicketMeta } = useSuperAdmin();
  const [statusFilter, setStatusFilter] = useState<"All" | TicketStatus>("All");
  const [selectedId, setSelectedId] = useState<string>(
    db.tickets[0]?.id ?? ""
  );
  const [replyText, setReplyText] = useState("");

  const filtered = useMemo(() => {
    return db.tickets.filter(
      (t) => statusFilter === "All" || t.status === statusFilter
    );
  }, [db.tickets, statusFilter]);

  const activeTicket =
    db.tickets.find((t) => t.id === selectedId) ?? filtered[0] ?? null;

  const activeClient = activeTicket
    ? db.clients.find((c) => c.id === activeTicket.clientId)
    : null;

  const counts = {
    All: db.tickets.length,
    Open: db.tickets.filter((t) => t.status === "Open").length,
    "In Progress": db.tickets.filter((t) => t.status === "In Progress").length,
    Resolved: db.tickets.filter((t) => t.status === "Resolved").length,
  };

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Support & Tickets"
        description="Manage hospitality tenant support requests, hardware plaque inquiries, and billing escalations."
        badge={
          <SABadge variant="amber">
            {counts.Open + counts["In Progress"]} Active Tickets
          </SABadge>
        }
      />

      {/* Filter Tabs */}
      <div className="inline-flex bg-zinc-100 p-0.5 rounded-md text-xs">
        {(["All", "Open", "In Progress", "Resolved"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1.5 rounded font-medium ${
              statusFilter === tab
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-600"
            }`}
          >
            {tab} ({counts[tab]})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Ticket List */}
        <SACard noPadding className="lg:col-span-5 divide-y divide-zinc-100 overflow-hidden">
          {filtered.map((t) => {
            const client = db.clients.find((c) => c.id === t.clientId);
            const agent = db.superAdminUsers.find(
              (u) => u.id === t.assignedAgentId
            );
            const selected = activeTicket?.id === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={cn(
                  "w-full text-left p-4 hover:bg-zinc-50 transition-colors space-y-1.5",
                  selected && "bg-emerald-50/40 border-l-2 border-l-[#064E3B]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-zinc-500">
                    {t.id} · {client?.businessName}
                  </span>
                  <SABadge variant={statusBadgeVariant(t.priority)}>
                    {t.priority}
                  </SABadge>
                </div>
                <p className="text-[13px] font-semibold text-zinc-950 line-clamp-1">
                  {t.subject}
                </p>
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Agent: {agent?.name ?? "Unassigned"}</span>
                  <SABadge variant={statusBadgeVariant(t.status)} dot>
                    {t.status}
                  </SABadge>
                </div>
              </button>
            );
          })}
        </SACard>

        {/* Ticket Conversation & Controls */}
        <SACard className="lg:col-span-7 flex flex-col justify-between space-y-4">
          {activeTicket ? (
            <>
              <div className="space-y-4">
                <div className="pb-3 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-zinc-500">
                        {activeTicket.id}
                      </span>
                      <SABadge variant="outline">{activeTicket.category}</SABadge>
                      <SABadge
                        variant={statusBadgeVariant(activeTicket.status)}
                        dot
                      >
                        {activeTicket.status}
                      </SABadge>
                    </div>
                    <h2 className="text-base font-semibold text-zinc-950 mt-1">
                      {activeTicket.subject}
                    </h2>
                    <p className="text-xs text-zinc-500">
                      Client: <strong>{activeClient?.businessName}</strong> ·
                      Created {formatDateTime(activeTicket.createdAt)}
                    </p>
                  </div>

                  {activeTicket.status !== "Resolved" && (
                    <SAButton
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        updateTicketMeta(activeTicket.id, {
                          status: "Resolved",
                        })
                      }
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve Ticket</span>
                    </SAButton>
                  )}
                </div>

                {/* Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Assigned Agent
                    </label>
                    <SASelect
                      value={activeTicket.assignedAgentId ?? ""}
                      onChange={(e) =>
                        updateTicketMeta(activeTicket.id, {
                          assignedAgentId: e.target.value || null,
                        })
                      }
                      className="h-8 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {db.superAdminUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </SASelect>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Priority
                    </label>
                    <SASelect
                      value={activeTicket.priority}
                      onChange={(e) =>
                        updateTicketMeta(activeTicket.id, {
                          priority: e.target.value as TicketPriority,
                        })
                      }
                      className="h-8 text-xs"
                    >
                      {["Low", "Medium", "High", "Urgent"].map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </SASelect>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Status
                    </label>
                    <SASelect
                      value={activeTicket.status}
                      onChange={(e) =>
                        updateTicketMeta(activeTicket.id, {
                          status: e.target.value as TicketStatus,
                        })
                      }
                      className="h-8 text-xs"
                    >
                      {["Open", "In Progress", "Resolved"].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </SASelect>
                  </div>
                </div>

                {/* Messages Thread */}
                <div className="space-y-3 max-h-80 overflow-y-auto py-2">
                  {activeTicket.messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "p-3.5 rounded-lg border text-xs",
                        m.senderType === "Agent"
                          ? "bg-emerald-50/40 border-emerald-200 ml-6"
                          : "bg-zinc-50 border-zinc-200 mr-6"
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-zinc-900">
                          {m.senderName}{" "}
                          <span className="text-[10px] font-normal text-zinc-500">
                            ({m.senderType === "Agent" ? "Hospitalia Ops" : m.senderType === "System" ? "System" : "Client"})
                          </span>
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {formatDateTime(m.timestamp)}
                        </span>
                      </div>
                      <p className="text-zinc-700 leading-relaxed">{m.body}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reply Box */}
              <form
                className="pt-3 border-t border-zinc-100 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!replyText.trim()) return;
                  replyToTicket(activeTicket.id, replyText.trim());
                  setReplyText("");
                }}
              >
                <SATextarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write an update or resolution response to the hospitality client..."
                />
                <div className="flex justify-end">
                  <SAButton type="submit" variant="primary" size="sm">
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Reply</span>
                  </SAButton>
                </div>
              </form>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-zinc-500">
              <MessageSquare className="w-6 h-6 mx-auto mb-2 text-zinc-300" />
              Select a ticket to view conversation.
            </div>
          )}
        </SACard>
      </div>
    </div>
  );
}
