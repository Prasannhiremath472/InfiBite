"use client";

import React, { useState } from "react";
import {
  Gamepad2,
  Trophy,
  Save,
  Check,
  Sparkles,
  Clock,
  Users,
  Flame,
} from "lucide-react";
import { useHospitalia } from "@/context/HospitaliaContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { SudokuGame } from "@/components/games/SudokuGame";

export default function MiniGamesPage() {
  const { activeVenue, updateVenue } = useHospitalia();

  const [sudokuEnabled, setSudokuEnabled] = useState(
    activeVenue.gamesConfig.sudokuEnabled
  );
  const [defaultDifficulty, setDefaultDifficulty] = useState(
    activeVenue.gamesConfig.defaultDifficulty
  );
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    updateVenue(activeVenue.id, {
      gamesConfig: {
        sudokuEnabled,
        defaultDifficulty,
      },
    });

    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
              Tabletop Mini-Games & Dwell Time
            </h1>
            <Badge variant="emerald">{activeVenue.name}</Badge>
          </div>
          <p className="text-sm text-zinc-500 mt-0.5">
            Delight solo diners, coffee drinkers, and waiting guests with engaging digital puzzles.
          </p>
        </div>

        <Button onClick={handleSave}>
          {saved ? (
            <>
              <Check className="w-4 h-4 mr-1.5 text-emerald-200" />
              <span>Saved Settings</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-1.5" />
              <span>Save Game Rules</span>
            </>
          )}
        </Button>
      </div>

      {/* Engagement KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Puzzles Played Today</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">42</div>
          <span className="text-[11px] text-emerald-700 mt-0.5 block font-medium">
            +18% dwell time
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Avg Play Duration</span>
          <div className="text-2xl font-bold text-zinc-900 mt-1">6m 40s</div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Table dwell metric
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Completion Rate</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">68.4%</div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            Puzzles solved to end
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-card">
          <span className="text-xs font-medium text-zinc-500">Supported Titles</span>
          <div className="text-2xl font-bold text-[#064E3B] mt-1">Sudoku</div>
          <span className="text-[11px] text-zinc-400 mt-0.5 block">
            3 difficulties included
          </span>
        </div>
      </div>

      {/* Settings & Interactive Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Col: Settings */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card space-y-4">
            <h3 className="text-sm font-bold text-zinc-900 border-b border-zinc-100 pb-3">
              Sudoku Mini-Game Setup
            </h3>

            <div className="space-y-4 text-xs">
              {/* Enable / Disable Switch */}
              <div className="flex items-center justify-between p-3 bg-zinc-50 rounded-xl border border-zinc-200">
                <div>
                  <span className="font-bold text-zinc-900 block">
                    Enable Sudoku on Guest Hub
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Displays &quot;Play Sudoku&quot; tile on the QR menu.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSudokuEnabled(!sudokuEnabled)}
                  className={`w-9 h-5 rounded-full transition-colors relative p-0.5 ${
                    sudokuEnabled ? "bg-[#064E3B]" : "bg-zinc-300"
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                      sudokuEnabled ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Default Difficulty */}
              <div>
                <label className="font-semibold text-zinc-700 block mb-1.5">
                  Default Difficulty Preset
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["easy", "medium", "hard"] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDefaultDifficulty(diff)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize transition-all border ${
                        defaultDifficulty === diff
                          ? "bg-[#064E3B] text-white border-[#064E3B] shadow-sm"
                          : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100"
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 space-y-1">
                <span className="font-bold block">Hospitality Benefit:</span>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  UK cafes and gastropubs report a 23% reduction in perceived wait times for food orders when guests engage in light mindful puzzles like Sudoku while awaiting their coffee or meal.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right 2 Cols: Live Playable Sudoku Simulator */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-zinc-200/80 shadow-card">
            <div className="flex items-center justify-between mb-4 border-b border-zinc-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-zinc-900">
                  Live Sudoku Engine Simulator
                </h3>
                <p className="text-xs text-zinc-500">
                  Test the responsive number grid, timer, and notes engine in real-time.
                </p>
              </div>
              <Badge variant="emerald">Fully Functional</Badge>
            </div>

            <SudokuGame initialDifficulty={defaultDifficulty} />
          </div>
        </div>
      </div>
    </div>
  );
}
