"use client";

import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import { Play, RotateCcw, Edit3, CheckCircle2, Trophy, Clock } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Difficulty = "easy" | "medium" | "hard";

// Believable curated Sudoku puzzles for guaranteed validity
const PUZZLES: Record<
  Difficulty,
  { initial: (number | null)[][]; solution: number[][] }
> = {
  easy: {
    initial: [
      [5, 3, null, null, 7, null, null, null, null],
      [6, null, null, 1, 9, 5, null, null, null],
      [null, 9, 8, null, null, null, null, 6, null],
      [8, null, null, null, 6, null, null, null, 3],
      [4, null, null, 8, null, 3, null, null, 1],
      [7, null, null, null, 2, null, null, null, 6],
      [null, 6, null, null, null, null, 2, 8, null],
      [null, null, null, 4, 1, 9, null, null, 5],
      [null, null, null, null, 8, null, null, 7, 9],
    ],
    solution: [
      [5, 3, 4, 6, 7, 8, 9, 1, 2],
      [6, 7, 2, 1, 9, 5, 3, 4, 8],
      [1, 9, 8, 3, 4, 2, 5, 6, 7],
      [8, 5, 9, 7, 6, 1, 4, 2, 3],
      [4, 2, 6, 8, 5, 3, 7, 9, 1],
      [7, 1, 3, 9, 2, 4, 8, 5, 6],
      [9, 6, 1, 5, 3, 7, 2, 8, 4],
      [2, 8, 7, 4, 1, 9, 6, 3, 5],
      [3, 4, 5, 2, 8, 6, 1, 7, 9],
    ],
  },
  medium: {
    initial: [
      [null, 2, null, 6, null, 8, null, null, null],
      [5, 8, null, null, null, 9, 7, null, null],
      [null, null, null, null, 4, null, null, null, null],
      [3, 7, null, null, null, null, 5, null, null],
      [6, null, null, null, null, null, null, null, 4],
      [null, null, 8, null, null, null, null, 1, 3],
      [null, null, null, null, 2, null, null, null, null],
      [null, null, 9, 8, null, null, null, 3, 6],
      [null, null, null, 3, null, 6, null, 9, null],
    ],
    solution: [
      [1, 2, 3, 6, 7, 8, 9, 4, 5],
      [5, 8, 4, 2, 3, 9, 7, 6, 1],
      [9, 6, 7, 1, 4, 5, 3, 2, 8],
      [3, 7, 2, 4, 6, 1, 5, 8, 9],
      [6, 9, 1, 5, 8, 3, 2, 7, 4],
      [4, 5, 8, 7, 9, 2, 6, 1, 3],
      [8, 3, 6, 9, 2, 4, 1, 5, 7],
      [2, 1, 9, 8, 5, 7, 4, 3, 6],
      [7, 4, 5, 3, 1, 6, 8, 9, 2],
    ],
  },
  hard: {
    initial: [
      [null, null, null, 6, null, null, 4, null, null],
      [7, null, null, null, null, 3, 6, null, null],
      [null, null, null, null, 9, 1, null, 8, null],
      [null, null, null, null, null, null, null, null, null],
      [null, 5, null, 1, 8, null, null, null, 3],
      [null, null, null, 3, null, 6, null, 4, 5],
      [null, 4, null, 2, null, null, null, 6, null],
      [9, null, 3, null, null, null, null, null, null],
      [null, 2, null, null, null, null, 1, null, null],
    ],
    solution: [
      [5, 8, 1, 6, 7, 2, 4, 3, 9],
      [7, 9, 2, 8, 4, 3, 6, 5, 1],
      [3, 6, 4, 5, 9, 1, 7, 8, 2],
      [4, 3, 8, 9, 5, 7, 2, 1, 6],
      [2, 5, 6, 1, 8, 4, 9, 7, 3],
      [1, 7, 9, 3, 2, 6, 8, 4, 5],
      [8, 4, 5, 2, 1, 9, 3, 6, 7],
      [9, 1, 3, 7, 6, 8, 5, 2, 4],
      [6, 2, 7, 4, 3, 5, 1, 9, 8],
    ],
  },
};

export const SudokuGame: React.FC<{
  initialDifficulty?: Difficulty;
  language?: "en" | "mr";
}> = ({
  initialDifficulty = "easy",
  language = "en",
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const [grid, setGrid] = useState<(number | null)[][]>([]);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [notesMode, setNotesMode] = useState<boolean>(false);
  const [notes, setNotes] = useState<Record<string, number[]>>({});
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [mistakes, setMistakes] = useState<number>(0);

  // Initialize game
  const startNewGame = (diff: Difficulty = difficulty) => {
    const puzzle = PUZZLES[diff];
    setGrid(puzzle.initial.map((row) => [...row]));
    setSelectedCell(null);
    setNotes({});
    setTimerSeconds(0);
    setIsCompleted(false);
    setMistakes(0);
    setDifficulty(diff);
  };

  useEffect(() => {
    startNewGame(difficulty);
  }, []);

  // Timer interval
  useEffect(() => {
    if (isCompleted) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCompleted]);

  // Handle number input
  const handleNumberInput = (num: number) => {
    if (!selectedCell || isCompleted) return;
    const [row, col] = selectedCell;

    // Fixed original cells cannot be changed
    if (PUZZLES[difficulty].initial[row][col] !== null) return;

    if (notesMode) {
      const key = `${row}-${col}`;
      setNotes((prev) => {
        const current = prev[key] || [];
        const next = current.includes(num)
          ? current.filter((n) => n !== num)
          : [...current, num].sort();
        return { ...prev, [key]: next };
      });
      return;
    }

    const sol = PUZZLES[difficulty].solution[row][col];
    const newGrid = grid.map((r, ri) =>
      r.map((c, ci) => (ri === row && ci === col ? num : c))
    );
    setGrid(newGrid);

    if (num !== sol) {
      setMistakes((prev) => prev + 1);
    } else {
      // Check if complete
      let allFilled = true;
      let allCorrect = true;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (newGrid[r][c] === null) allFilled = false;
          if (newGrid[r][c] !== PUZZLES[difficulty].solution[r][c]) allCorrect = false;
        }
      }
      if (allFilled && allCorrect) {
        setIsCompleted(true);
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {}
      }
    }
  };

  const handleErase = () => {
    if (!selectedCell || isCompleted) return;
    const [row, col] = selectedCell;
    if (PUZZLES[difficulty].initial[row][col] !== null) return;

    const newGrid = grid.map((r, ri) =>
      r.map((c, ci) => (ri === row && ci === col ? null : c))
    );
    setGrid(newGrid);

    const key = `${row}-${col}`;
    setNotes((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const isInitialCell = (r: number, c: number) => {
    return PUZZLES[difficulty].initial[r][c] !== null;
  };

  const isSelected = (r: number, c: number) => {
    return selectedCell && selectedCell[0] === r && selectedCell[1] === c;
  };

  const isRelated = (r: number, c: number) => {
    if (!selectedCell) return false;
    const [sr, sc] = selectedCell;
    const sameRow = sr === r;
    const sameCol = sc === c;
    const sameBox = Math.floor(sr / 3) === Math.floor(r / 3) && Math.floor(sc / 3) === Math.floor(c / 3);
    return sameRow || sameCol || sameBox;
  };

  return (
    <div className="w-full max-w-md mx-auto flex flex-col items-center">
      {/* Top Controls: Difficulty and Stats */}
      <div className="w-full flex items-center justify-between mb-4">
        {/* Difficulty Pill Selector */}
        <div className="flex bg-[#FAF0E8] p-1 rounded-xl border border-[#EAD8CA]">
          {(["easy", "medium", "hard"] as Difficulty[]).map((d) => {
            const labels: Record<Difficulty, { mr: string; en: string }> = {
              easy: { mr: "सोपे", en: "Easy" },
              medium: { mr: "मध्यम", en: "Medium" },
              hard: { mr: "कठीण", en: "Hard" },
            };
            return (
              <button
                key={d}
                onClick={() => startNewGame(d)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  difficulty === d
                    ? "bg-[#C85A2A] text-white shadow-sm"
                    : "text-[#8C4F35] hover:text-[#5B2E1D]"
                }`}
              >
                {language === "mr" ? labels[d].mr : labels[d].en}
              </button>
            );
          })}
        </div>

        {/* Timer & Mistakes */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-zinc-700 bg-white px-2.5 py-1 rounded-lg border border-[#EAD8CA] shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-[#C85A2A]" />
            <span className="font-mono font-bold">{formatTimer(timerSeconds)}</span>
          </div>

          <div className="text-xs text-zinc-600">
            {language === "mr" ? "चुका:" : "Mistakes:"}{" "}
            <span className="font-bold text-[#C85A2A]">{mistakes}</span>
          </div>
        </div>
      </div>

      {/* 9x9 Sudoku Board */}
      <div className="relative bg-zinc-950 p-2.5 rounded-2xl shadow-xl border-4 border-zinc-900 select-none">
        <div className="grid grid-cols-9 border-t border-l border-zinc-900 rounded-lg overflow-hidden bg-zinc-200">
          {grid.map((row, r) =>
            row.map((val, c) => {
              const initial = isInitialCell(r, c);
              const selected = isSelected(r, c);
              const related = isRelated(r, c);
              const cellNotes = notes[`${r}-${c}`] || [];

              // Thicker borders between 3x3 blocks, clean borders for individual cells
              const borderBottom = (r + 1) % 3 === 0 && r !== 8 ? "border-b-2 border-b-zinc-900" : "border-b border-b-zinc-300";
              const borderRight = (c + 1) % 3 === 0 && c !== 8 ? "border-r-2 border-r-zinc-900" : "border-r border-r-zinc-300";

              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => setSelectedCell([r, c])}
                  className={`w-9 h-9 sm:w-11 sm:h-11 flex items-center justify-center transition-colors text-base font-semibold ${borderBottom} ${borderRight} ${
                    selected
                      ? "bg-[#FAF0E8] text-[#C85A2A] ring-2 ring-inset ring-[#C85A2A]"
                      : related
                      ? "bg-[#FAF7F2] text-zinc-900"
                      : "bg-white text-zinc-900"
                  } ${initial ? "font-bold text-zinc-950" : "text-[#C85A2A] font-semibold"}`}
                >
                  {val ? (
                    val
                  ) : cellNotes.length > 0 ? (
                    <div className="grid grid-cols-3 gap-0.5 text-[8px] text-zinc-400 leading-none">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <span key={n} className="w-2.5 h-2.5 text-center">
                          {cellNotes.includes(n) ? n : ""}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Completed Banner */}
      {isCompleted && (
        <div className="mt-4 p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center gap-3 text-emerald-900 w-full animate-in zoom-in-95 shadow-sm">
          <Trophy className="w-6 h-6 text-amber-500 shrink-0" />
          <div className="text-xs">
            <span className="font-bold block text-sm">
              {language === "mr"
                ? `अभिनंदन! आपण ${formatTimer(timerSeconds)} वेळेत कोडे पूर्ण केले!`
                : `Brilliant work! Puzzle completed in ${formatTimer(timerSeconds)}.`}
            </span>
            <p className="text-emerald-700 mt-0.5">
              {language === "mr"
                ? "आपले ताजे रुचकर जेवण तयार होत आहे, कॅन्टीनचा आनंद घ्या!"
                : "Your fresh food is being prepared. Enjoy dining with us!"}
            </p>
          </div>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="w-full flex items-center justify-between mt-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setNotesMode(!notesMode)}
          className={`text-xs h-9 ${notesMode ? "bg-amber-50 border-amber-300 text-amber-800" : ""}`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>
            {language === "mr"
              ? `टिपा ${notesMode ? "चालू" : "बंद"}`
              : `Notes ${notesMode ? "ON" : "OFF"}`}
          </span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleErase}
          className="text-xs h-9"
        >
          {language === "mr" ? "खोडा" : "Erase"}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => startNewGame()}
          className="text-xs h-9"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{language === "mr" ? "नवीन कोडे" : "New Game"}</span>
        </Button>
      </div>

      {/* 1-9 Number Keypad */}
      <div className="w-full grid grid-cols-9 gap-1.5 mt-3">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
          <button
            key={num}
            onClick={() => handleNumberInput(num)}
            className="h-11 rounded-xl bg-white border border-[#EAD8CA] shadow-2xs text-base font-bold text-zinc-900 hover:bg-[#FAF0E8] active:bg-[#C85A2A] active:text-white transition-all flex items-center justify-center select-none"
          >
            {num}
          </button>
        ))}
      </div>
    </div>
  );
};
