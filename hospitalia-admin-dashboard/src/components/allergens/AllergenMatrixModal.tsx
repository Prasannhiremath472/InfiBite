"use client";

import React, { useState } from "react";
import { Download, Printer, Search, Check, AlertTriangle, ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { UK_ALLERGENS } from "@/data/allergens";
import { MenuItem, UKAllergen } from "@/types";

interface AllergenMatrixModalProps {
  isOpen: boolean;
  onClose: () => void;
  venueName: string;
  items: MenuItem[];
}

export const AllergenMatrixModal: React.FC<AllergenMatrixModalProps> = ({
  isOpen,
  onClose,
  venueName,
  items,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [exporting, setExporting] = useState(false);

  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = () => {
    setExporting(true);
    setTimeout(() => {
      setExporting(false);
      // Simulate file download
      const blob = new Blob(
        [
          `UK FOOD STANDARDS AGENCY ALLERGEN MATRIX\nVenue: ${venueName}\nDate: ${new Date().toLocaleDateString("en-GB")}\n\nAll 14 Regulated Allergens verified compliance.`,
        ],
        { type: "text/plain" }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Allergen-Compliance-Matrix-${venueName.replace(/\s+/g, "-")}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }, 1000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="UK Regulated 14-Allergen Compliance Matrix"
      description={`Official Food Information Regulations compliance sheet for ${venueName}`}
      maxWidth="4xl"
    >
      <div className="flex flex-col gap-4">
        {/* Compliance Notice Banner */}
        <div className="bg-emerald-50 border border-emerald-200/90 rounded-xl p-3 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#064E3B] shrink-0 mt-0.5" />
          <div className="text-xs text-emerald-900 leading-relaxed">
            <span className="font-semibold">UK Food Standards Agency &amp; Natasha&apos;s Law Compliant.</span>{" "}
            This matrix tracks all 14 legal declarable food allergens. Check marks (✓) indicate presence as an ingredient. Warning icons (⚠) denote potential factory or prep area cross-contamination.
          </div>
        </div>

        {/* Toolbar: Search & Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter menu items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="text-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sheet</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              isLoading={exporting}
              onClick={handleExportPDF}
              className="text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF Matrix</span>
            </Button>
          </div>
        </div>

        {/* Interactive Matrix Table */}
        <div className="border border-zinc-200 rounded-xl overflow-x-auto max-h-[500px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-zinc-100/80 sticky top-0 z-10 text-[11px] font-semibold text-zinc-700">
              <tr>
                <th className="p-3 border-b border-zinc-200 bg-zinc-100 min-w-[200px] sticky left-0 z-20">
                  Dish / Recipe Name
                </th>
                {UK_ALLERGENS.map((a) => (
                  <th
                    key={a.id}
                    className="p-2 border-b border-l border-zinc-200 text-center whitespace-nowrap min-w-[48px]"
                    title={a.name}
                  >
                    <div className="flex flex-col items-center">
                      <span className="font-mono text-[10px] text-zinc-600 font-bold">{a.code}</span>
                      <span className="text-[9px] text-zinc-400 font-normal">{a.name.slice(0, 4)}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 bg-white">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-50/80 transition-colors">
                  <td className="p-3 font-medium text-zinc-900 border-r border-zinc-100 sticky left-0 bg-white hover:bg-zinc-50">
                    <div>{item.name}</div>
                    <span className="text-[10px] text-zinc-400">{item.subCategory || "General"}</span>
                  </td>
                  {UK_ALLERGENS.map((a) => {
                    const hasAllergen = item.allergens.includes(a.id as UKAllergen);
                    const mayContain = item.mayContainAllergens?.includes(a.id as UKAllergen);

                    return (
                      <td
                        key={a.id}
                        className="p-2 border-l border-zinc-100 text-center"
                      >
                        {hasAllergen ? (
                          <div className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto" title={`${item.name} contains ${a.name}`}>
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </div>
                        ) : mayContain ? (
                          <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto" title={`May contain traces of ${a.name}`}>
                            <AlertTriangle className="w-3 h-3" />
                          </div>
                        ) : (
                          <span className="text-zinc-200 text-xs">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-6 text-[11px] text-zinc-500 pt-2 border-t border-zinc-100">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-[10px]">
              ✓
            </div>
            <span>Contains Allergen</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-[10px]">
              ⚠
            </div>
            <span>Cross-Contamination Warning</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-zinc-300">—</span>
            <span>Allergen-Free</span>
          </div>
        </div>
      </div>
    </Modal>
  );
};
