"use client";

import React, { useState } from "react";
import {
  QrCode,
  Radio,
  Plus,
  Search,
  Filter,
  Download,
  Copy,
  Check,
  Eye,
  Trash2,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Plaque, PlaqueStyle, PlaqueType } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { PlaquePreview } from "@/components/plaques/PlaquePreview";
import { QRCodeDisplay } from "@/components/ui/QRCodeDisplay";

export default function PlaquesPage() {
  const {
    activeVenue,
    activeVenuePlaques,
    addPlaque,
    updatePlaque,
    deletePlaque,
  } = useHospitalia();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [previewPlaque, setPreviewPlaque] = useState<Plaque | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Plaque Form State
  const [formData, setFormData] = useState<{
    code: string;
    label: string;
    type: PlaqueType;
    style: PlaqueStyle;
    tableNumber: string;
  }>({
    code: `WIL-T${activeVenuePlaques.length + 1}`,
    label: `Table ${activeVenuePlaques.length + 1}`,
    type: "Table",
    style: "brass",
    tableNumber: `${activeVenuePlaques.length + 1}`,
  });

  const filteredPlaques = activeVenuePlaques.filter((p) => {
    const matchesSearch =
      p.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedType === "all" || p.type === selectedType;
    return matchesSearch && matchesType;
  });

  const handleCreate = () => {
    const payloadUrl = `https://hospitalia.app/v/${activeVenue.slug}?plaque=${formData.code}${
      formData.tableNumber ? `&table=${formData.tableNumber}` : ""
    }`;

    addPlaque({
      venueId: activeVenue.id,
      code: formData.code,
      label: formData.label,
      type: formData.type,
      style: formData.style,
      isActive: true,
      qrPayloadUrl: payloadUrl,
      tableNumber: formData.tableNumber,
    });

    setIsCreateModalOpen(false);
  };

  const handleCopyUrl = (url: string, id: string) => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              QR & NFC Smart Plaques
            </h1>
            <Badge variant="coffee">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Manage physical tabletop plaques, NFC microchips, and high-resolution print assets.
          </p>
        </div>

        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" />
          <span>Create Plaque</span>
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-zinc-200/80 shadow-card">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search plaques by label or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end text-xs">
          <div className="flex bg-zinc-100 p-1 rounded-xl">
            {["all", "Table", "Counter", "Entrance"].map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-2.5 py-1 rounded-lg font-medium capitalize transition-all ${
                  selectedType === t
                    ? "bg-white text-zinc-900 shadow-sm"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Plaques Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPlaques.map((plaque) => (
          <div
            key={plaque.id}
            className="bg-white rounded-2xl border border-zinc-200/80 shadow-card p-5 flex flex-col justify-between hover:shadow-elevated transition-all"
          >
            <div>
              {/* Card Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
                      {plaque.code}
                    </span>
                    <Badge
                      variant={
                        plaque.style === "brass"
                          ? "amber"
                          : plaque.style === "coffee"
                          ? "coffee"
                          : plaque.style === "obsidian"
                          ? "default"
                          : "outline"
                      }
                    >
                      {plaque.style.toUpperCase()}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-900 mt-2">
                    {plaque.label}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Type: {plaque.type} • Assigned to {activeVenue.name}
                  </p>
                </div>

                {/* Active Toggle Switch */}
                <button
                  onClick={() =>
                    updatePlaque(plaque.id, { isActive: !plaque.isActive })
                  }
                  className={`w-9 h-5 rounded-full transition-colors relative p-0.5 ${
                    plaque.isActive ? "bg-[#064E3B]" : "bg-zinc-300"
                  }`}
                  title={plaque.isActive ? "Active plaque" : "Inactive plaque"}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                      plaque.isActive ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Plaque Metrics */}
              <div className="mt-4 grid grid-cols-3 gap-2 bg-zinc-50 p-3 rounded-xl border border-zinc-100 text-center">
                <div>
                  <span className="text-[10px] text-zinc-400 block font-medium">
                    Total
                  </span>
                  <span className="text-xs font-bold text-zinc-800">
                    {plaque.totalScans}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block font-medium">
                    QR Scans
                  </span>
                  <span className="text-xs font-bold text-zinc-800">
                    {plaque.qrScans}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block font-medium">
                    NFC Taps
                  </span>
                  <span className="text-xs font-bold text-[#C5A059]">
                    {plaque.nfcTaps}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-5 pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewPlaque(plaque)}
                className="text-xs flex-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Physical Preview</span>
              </Button>

              <button
                onClick={() => handleCopyUrl(plaque.qrPayloadUrl, plaque.id)}
                className="p-2 rounded-xl text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 border border-zinc-200 transition-colors"
                title="Copy public URL"
              >
                {copiedId === plaque.id ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                onClick={() => deletePlaque(plaque.id)}
                className="p-2 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Delete plaque"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: Physical Plaque Visualizer */}
      {previewPlaque && (
        <Modal
          isOpen={!!previewPlaque}
          onClose={() => setPreviewPlaque(null)}
          title={`Print-Ready Physical Plaque Preview • ${previewPlaque.label}`}
          description={`Hardware render based on ${previewPlaque.style.toUpperCase()} finish with embedded NFC & laser-etched QR code.`}
          maxWidth="md"
        >
          <div className="space-y-6">
            <PlaquePreview plaque={previewPlaque} venue={activeVenue} />

            <div className="flex items-center justify-between pt-4 border-t border-zinc-100 text-xs">
              <span className="text-zinc-500 font-mono text-[11px]">
                {previewPlaque.code}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    window.print();
                  }}
                >
                  <Download className="w-3.5 h-3.5 mr-1" />
                  Print Production Sheet
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setPreviewPlaque(null)}
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Create New Plaque */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New QR & NFC Hardware Plaque"
        description="Generate a digital token assigned to a specific table or counter spot."
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Plaque Identifier Code *
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Display Label *
              </label>
              <input
                type="text"
                value={formData.label}
                onChange={(e) =>
                  setFormData({ ...formData, label: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Placement Type
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    type: e.target.value as PlaqueType,
                  })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                <option value="Table">Table Top</option>
                <option value="Counter">Counter / Till</option>
                <option value="Entrance">Entrance Host Stand</option>
                <option value="Room">Private Dining Room</option>
                <option value="Bar">Bar Stool</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-zinc-700 block mb-1">
                Table Number (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 14"
                value={formData.tableNumber}
                onChange={(e) =>
                  setFormData({ ...formData, tableNumber: e.target.value })
                }
                className="w-full px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>
          </div>

          {/* Template Material Style */}
          <div>
            <label className="font-semibold text-zinc-700 block mb-2">
              Physical Plaque Material & Finish
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: "brass", label: "Brushed Brass", color: "from-[#d4af37] to-[#aa820a]" },
                  { id: "obsidian", label: "Matte Obsidian", color: "from-[#27272a] to-[#09090b]" },
                  { id: "coffee", label: "Coffee Leather", color: "from-[#4E342E] to-[#1F130F]" },
                  { id: "ceramic", label: "Pure Ceramic", color: "from-white to-zinc-100 border border-zinc-300" },
                ] as const
              ).map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, style: style.id })}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    formData.style === style.id
                      ? "border-[#3E2723] ring-2 ring-[#3E2723]/20 shadow-sm"
                      : "border-zinc-200 hover:border-zinc-300"
                  }`}
                >
                  <div
                    className={`w-full h-8 rounded-lg bg-gradient-to-r ${style.color} mb-1.5 shadow-inner`}
                  />
                  <span className="text-[11px] font-bold text-zinc-800 block">
                    {style.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreate}>
              Generate & Save Plaque
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
