"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import {
  Plus,
  Search,
  Eye,
  Edit3,
  Power,
  BarChart2,
  ArrowRightLeft,
} from "lucide-react";
import { useSuperAdmin } from "@/super-admin/context/SuperAdminContext";
import { ClientBusinessType, VenueRecord } from "@/super-admin/types";
import { formatUKDate, slugify } from "@/super-admin/utils/formatters";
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

interface VenueRow extends VenueRecord {
  clientName: string;
  planName: string;
}

export default function VenuesPage() {
  const searchParams = useSearchParams();
  const { db, createVenue, updateVenue, toggleVenueStatus } = useSuperAdmin();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [clientFilter, setClientFilter] = useState("All");

  const [addModalOpen, setAddModalOpen] = useState(
    searchParams.get("action") === "new"
  );
  const [selectedVenue, setSelectedVenue] = useState<VenueRow | null>(null);
  const [editingVenue, setEditingVenue] = useState<VenueRecord | null>(null);

  const [newForm, setNewForm] = useState({
    clientId: db.clients[0]?.id ?? "",
    name: "",
    venueType: "Restaurant" as ClientBusinessType,
    slug: "",
    address: "",
    city: "London",
    postcode: "",
    phone: "+44 20 7946 0000",
    email: "",
  });

  const rows = useMemo<VenueRow[]>(() => {
    return db.venues
      .map((v) => {
        const client = db.clients.find((c) => c.id === v.clientId);
        const sub = db.subscriptions.find((s) => s.clientId === v.clientId);
        return {
          ...v,
          clientName: client?.businessName ?? v.clientId,
          planName: sub?.planNameSnapshot ?? "Unassigned",
        };
      })
      .filter((r) => {
        const q = search.trim().toLowerCase();
        if (q) {
          const hit =
            r.name.toLowerCase().includes(q) ||
            r.clientName.toLowerCase().includes(q) ||
            r.city.toLowerCase().includes(q) ||
            r.postcode.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (statusFilter !== "All" && r.status !== statusFilter) return false;
        if (clientFilter !== "All" && r.clientId !== clientFilter) return false;
        return true;
      });
  }, [clientFilter, db.clients, db.subscriptions, db.venues, search, statusFilter]);

  const columns: ColumnDef<VenueRow, unknown>[] = [
    {
      accessorKey: "name",
      header: "Venue Name",
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-zinc-950">{row.original.name}</p>
          <p className="text-[11px] font-mono text-zinc-500">
            /{row.original.slug}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "clientName",
      header: "Client / Business",
      cell: ({ row }) => (
        <Link
          href={`/super-admin/clients/${row.original.clientId}`}
          className="text-zinc-800 hover:text-[#064E3B] font-medium"
          onClick={(e) => e.stopPropagation()}
        >
          {row.original.clientName}
        </Link>
      ),
    },
    {
      accessorKey: "venueType",
      header: "Type",
      cell: ({ row }) => (
        <SABadge variant="outline">{row.original.venueType}</SABadge>
      ),
    },
    {
      accessorKey: "city",
      header: "Location",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-600">
          {row.original.city} · {row.original.postcode}
        </span>
      ),
    },
    {
      accessorKey: "plaqueCount",
      header: "QR Plaques",
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">
          {row.original.plaqueCount}
        </span>
      ),
    },
    {
      accessorKey: "planName",
      header: "Subscription",
      cell: ({ row }) => (
        <SABadge variant="neutral">{row.original.planName}</SABadge>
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
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => (
        <span className="text-xs text-zinc-500 tabular-nums">
          {formatUKDate(row.original.createdAt)}
        </span>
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
          <button
            title="View Venue & Guest Engagement"
            onClick={() => setSelectedVenue(row.original)}
            className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            title="Edit / Reassign Venue"
            onClick={() => setEditingVenue(row.original)}
            className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            title="Activate / Deactivate"
            onClick={() => toggleVenueStatus(row.original.id)}
            className="p-1.5 rounded hover:bg-zinc-100 text-zinc-600"
          >
            <Power className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <SAPageHeader
        title="Venues"
        description="Global directory of hospitality venues across all UK client tenants."
        badge={<SABadge variant="neutral">{db.venues.length} Venues</SABadge>}
        actions={
          <SAButton
            variant="primary"
            size="md"
            onClick={() => setAddModalOpen(true)}
          >
            <Plus className="w-4 h-4" />
            <span>Add Venue for Client</span>
          </SAButton>
        }
      />

      <SACard className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <SAInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search venues, cities, postcodes, or businesses..."
              className="pl-8"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SASelect
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-52 h-8 text-xs"
            >
              <option value="All">All Clients</option>
              {db.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName}
                </option>
              ))}
            </SASelect>

            <div className="inline-flex bg-zinc-100 p-0.5 rounded-md text-xs">
              {["All", "Active", "Inactive", "Draft"].map((s) => (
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
        </div>
      </SACard>

      <SADataTable
        columns={columns}
        data={rows}
        pageSize={10}
        onRowClick={(r) => setSelectedVenue(r)}
      />

      {/* Add Venue Modal */}
      <SAModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Venue for Existing Client"
        description="A tenant may own and manage multiple venues."
      >
        <form
          className="space-y-3 text-xs"
          onSubmit={(e) => {
            e.preventDefault();
            createVenue({
              clientId: newForm.clientId,
              name: newForm.name,
              venueType: newForm.venueType,
              slug: newForm.slug || slugify(newForm.name),
              address: newForm.address,
              city: newForm.city,
              postcode: newForm.postcode.toUpperCase(),
              phone: newForm.phone,
              email: newForm.email,
              status: "Active",
            });
            setAddModalOpen(false);
          }}
        >
          <div>
            <label className="block font-medium mb-1">Assign to Client *</label>
            <SASelect
              value={newForm.clientId}
              onChange={(e) =>
                setNewForm({ ...newForm, clientId: e.target.value })
              }
            >
              {db.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName} ({c.id})
                </option>
              ))}
            </SASelect>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Venue Name *</label>
              <SAInput
                required
                value={newForm.name}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    name: e.target.value,
                    slug: slugify(e.target.value),
                  })
                }
                placeholder="e.g. Fitzrovia Courtyard"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Venue Type</label>
              <SASelect
                value={newForm.venueType}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    venueType: e.target.value as ClientBusinessType,
                  })
                }
              >
                {["Restaurant", "Cafe", "Pub", "Hotel", "Bar", "Other"].map(
                  (t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  )
                )}
              </SASelect>
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Street Address *</label>
            <SAInput
              required
              value={newForm.address}
              onChange={(e) =>
                setNewForm({ ...newForm, address: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">City *</label>
              <SAInput
                required
                value={newForm.city}
                onChange={(e) =>
                  setNewForm({ ...newForm, city: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Postcode *</label>
              <SAInput
                required
                value={newForm.postcode}
                onChange={(e) =>
                  setNewForm({ ...newForm, postcode: e.target.value })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Phone</label>
              <SAInput
                value={newForm.phone}
                onChange={(e) =>
                  setNewForm({ ...newForm, phone: e.target.value })
                }
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Email</label>
              <SAInput
                type="email"
                value={newForm.email}
                onChange={(e) =>
                  setNewForm({ ...newForm, email: e.target.value })
                }
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SAButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAddModalOpen(false)}
            >
              Cancel
            </SAButton>
            <SAButton type="submit" variant="primary" size="sm">
              Create Venue
            </SAButton>
          </div>
        </form>
      </SAModal>

      {/* Edit & Reassign Modal */}
      <SAModal
        isOpen={Boolean(editingVenue)}
        onClose={() => setEditingVenue(null)}
        title={`Edit Venue — ${editingVenue?.name ?? ""}`}
      >
        {editingVenue && (
          <form
            className="space-y-3 text-xs"
            onSubmit={(e) => {
              e.preventDefault();
              updateVenue(editingVenue.id, editingVenue);
              setEditingVenue(null);
            }}
          >
            <div>
              <label className="block font-medium mb-1 flex items-center gap-1">
                <ArrowRightLeft className="w-3 h-3" /> Assigned Client
              </label>
              <SASelect
                value={editingVenue.clientId}
                onChange={(e) =>
                  setEditingVenue({ ...editingVenue, clientId: e.target.value })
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
              <label className="block font-medium mb-1">Venue Name</label>
              <SAInput
                value={editingVenue.name}
                onChange={(e) =>
                  setEditingVenue({ ...editingVenue, name: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">City</label>
                <SAInput
                  value={editingVenue.city}
                  onChange={(e) =>
                    setEditingVenue({ ...editingVenue, city: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Postcode</label>
                <SAInput
                  value={editingVenue.postcode}
                  onChange={(e) =>
                    setEditingVenue({
                      ...editingVenue,
                      postcode: e.target.value,
                    })
                  }
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <SAButton
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingVenue(null)}
              >
                Cancel
              </SAButton>
              <SAButton type="submit" variant="primary" size="sm">
                Save Venue
              </SAButton>
            </div>
          </form>
        )}
      </SAModal>

      {/* Venue Engagement & Configuration Modal */}
      <SAModal
        isOpen={Boolean(selectedVenue)}
        onClose={() => setSelectedVenue(null)}
        title={selectedVenue?.name ?? "Venue Details"}
        description={`${selectedVenue?.clientName ?? ""} · ${selectedVenue?.address ?? ""}`}
        maxWidth="lg"
      >
        {selectedVenue && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200">
                <p className="text-zinc-500">QR Scans</p>
                <p className="text-base font-semibold text-zinc-950 tabular-nums mt-0.5">
                  {selectedVenue.qrScans.toLocaleString("en-GB")}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200">
                <p className="text-zinc-500">NFC Taps</p>
                <p className="text-base font-semibold text-zinc-950 tabular-nums mt-0.5">
                  {selectedVenue.nfcTaps.toLocaleString("en-GB")}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200">
                <p className="text-zinc-500">Guest Sessions</p>
                <p className="text-base font-semibold text-zinc-950 tabular-nums mt-0.5">
                  {selectedVenue.guestSessions.toLocaleString("en-GB")}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200">
                <p className="text-zinc-500">Loyalty Signups</p>
                <p className="text-base font-semibold text-zinc-950 tabular-nums mt-0.5">
                  {selectedVenue.loyaltySignups.toLocaleString("en-GB")}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-zinc-200 space-y-1.5">
              <p className="font-semibold text-zinc-900 flex items-center gap-1.5">
                <BarChart2 className="w-3.5 h-3.5 text-[#064E3B]" />
                Configuration Snapshot
              </p>
              <p className="text-zinc-600">
                Guest Hub URL: <span className="font-mono">/v/{selectedVenue.slug}</span>
              </p>
              <p className="text-zinc-600">
                Smart Plaques Assigned: <strong>{selectedVenue.plaqueCount}</strong>
              </p>
              <p className="text-zinc-600">
                Feedback Submissions: <strong>{selectedVenue.feedbackCount}</strong>
              </p>
            </div>

            <div className="flex justify-between items-center pt-2">
              <Link href={`/super-admin/clients/${selectedVenue.clientId}`}>
                <SAButton variant="outline" size="sm">
                  View Parent Client
                </SAButton>
              </Link>
              <SAButton
                variant="primary"
                size="sm"
                onClick={() => setSelectedVenue(null)}
              >
                Close
              </SAButton>
            </div>
          </div>
        )}
      </SAModal>
    </div>
  );
}
