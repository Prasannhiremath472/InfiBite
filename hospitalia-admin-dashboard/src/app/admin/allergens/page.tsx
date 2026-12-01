"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ShieldCheck,
  FileSpreadsheet,
  Download,
  Printer,
  Search,
  Check,
  AlertTriangle,
  Info,
  ExternalLink,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { UK_ALLERGENS } from "@/data/allergens";
import { UKAllergen } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { AllergenMatrixModal } from "@/components/allergens/AllergenMatrixModal";

export default function AllergensPage() {
  const { activeVenue, activeVenueMenuItems } = useHospitalia();
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [crossContaminationWarning, setCrossContaminationWarning] = useState(
    "Please inform our team of any severe allergies prior to ordering. Although we adhere to strict separation standards, open artisan kitchen environments handle flour, dairy, and tree nuts."
  );
  const [savedWarning, setSavedWarning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredAllergens = UK_ALLERGENS.filter(
    (a) =>
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSaveWarning = () => {
    setSavedWarning(true);
    setTimeout(() => setSavedWarning(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              UK Regulated 14 Allergens & Food Safety
            </h1>
            <Badge variant="emerald">Natasha&apos;s Law Compliant</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Full compliance suite for the 14 declarable allergens under UK Food Information Regulations (FIR).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={() => setMatrixOpen(true)}>
            <FileSpreadsheet className="w-4 h-4 mr-1.5" />
            <span>Open Allergen Matrix Sheet</span>
          </Button>
        </div>
      </div>

      {/* Compliance Notice Banner */}
      <div className="bg-gradient-to-r from-emerald-900 to-[#064E3B] text-white p-5 rounded-2xl shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-300 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold tracking-tight text-white">
              Food Standards Agency (FSA) Mandate
            </h3>
            <p className="text-xs text-emerald-100/90 mt-1 max-w-2xl leading-relaxed">
              UK law requires hospitality providers to provide accurate written or verifiable digital allergen information for all food sold unpacked. Hospitalia automatically generates your real-time compliance ledger directly from registered recipes.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setMatrixOpen(true)}
          className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs shrink-0"
        >
          <Download className="w-3.5 h-3.5 mr-1" />
          <span>Export Matrix</span>
        </Button>
      </div>

      {/* Cross-Contamination Warning Configuration */}
      <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-900">
              Guest Cross-Contamination Disclaimer
            </h3>
            <p className="text-xs text-zinc-500">
              This statement is pinned prominently at the top of the guest mobile menu and allergen sheets.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSaveWarning}
            className="text-xs"
          >
            {savedWarning ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 mr-1" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save Disclaimer</span>
            )}
          </Button>
        </div>

        <textarea
          rows={3}
          value={crossContaminationWarning}
          onChange={(e) => setCrossContaminationWarning(e.target.value)}
          className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
        />
      </div>

      {/* 14 Official UK Allergens Directory */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-zinc-900">
            The 14 Regulated UK Allergens Reference
          </h3>
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter allergen list..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1 text-xs bg-white border border-zinc-200 rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredAllergens.map((alg, index) => {
            const affectedItems = activeVenueMenuItems.filter((item) =>
              item.allergens.includes(alg.id as UKAllergen)
            );
            const traceItems = activeVenueMenuItems.filter((item) =>
              item.mayContainAllergens?.includes(alg.id as UKAllergen)
            );

            return (
              <div
                key={alg.id}
                className="bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-card flex flex-col justify-between hover:border-zinc-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-md">
                      #{index + 1} {alg.code}
                    </span>
                    <Badge variant="outline">Regulated</Badge>
                  </div>

                  <h4 className="text-sm font-bold text-zinc-900 mt-2">
                    {alg.name}
                  </h4>
                  <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                    {alg.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between text-xs">
                  <span className="text-zinc-500">
                    <strong className="text-zinc-900">{affectedItems.length}</strong> items contain
                  </span>
                  {traceItems.length > 0 && (
                    <span className="text-amber-700 font-medium">
                      +{traceItems.length} traces
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Allergen Matrix Modal */}
      <AllergenMatrixModal
        isOpen={matrixOpen}
        onClose={() => setMatrixOpen(false)}
        venueName={activeVenue.name}
        items={activeVenueMenuItems}
      />
    </div>
  );
}
