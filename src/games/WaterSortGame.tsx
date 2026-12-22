import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Undo2 } from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const CAPACITY = 4;

const LIQUID_COLORS = [
  { id: 'blue', fill: 'bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600', label: 'Blue' },
  { id: 'purple', fill: 'bg-gradient-to-r from-purple-400 via-purple-500 to-violet-600', label: 'Purple' },
  { id: 'yellow', fill: 'bg-gradient-to-r from-yellow-300 via-yellow-400 to-amber-400', label: 'Yellow' },
  { id: 'orange', fill: 'bg-gradient-to-r from-orange-400 via-orange-500 to-amber-600', label: 'Orange' },
  { id: 'pink', fill: 'bg-gradient-to-r from-pink-400 via-rose-400 to-rose-500', label: 'Pink' },
  { id: 'green', fill: 'bg-gradient-to-r from-emerald-400 via-green-500 to-teal-500', label: 'Green' },
  { id: 'cyan', fill: 'bg-gradient-to-r from-cyan-300 via-cyan-400 to-sky-500', label: 'Cyan' },
];

type Tube = string[];

function tubeCountFor(d: Difficulty): { colors: number; empty: number } {
  if (d === 'easy') return { colors: 3, empty: 2 };
  if (d === 'medium') return { colors: 4, empty: 2 };
  if (d === 'hard') return { colors: 6, empty: 2 };
  return { colors: 7, empty: 2 };
}

function isTubeSolved(t: Tube): boolean {
  return t.length === 0 || (t.length === CAPACITY && t.every((c) => c === t[0]));
}

function generateSolvable(colorCount: number, emptyCount: number): Tube[] {
  const palette = LIQUID_COLORS.slice(0, colorCount).map((c) => c.id);
  const pools: string[] = [];
  palette.forEach((id) => {
    for (let i = 0; i < CAPACITY; i++) pools.push(id);
  });
  // Shuffle pools evenly into colorCount tubes so every state is solvable with 2 empty buffer tubes
  for (let attempt = 0; attempt < 25; attempt++) {
    const arr = [...pools];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const tubes: Tube[] = [];
    for (let i = 0; i < colorCount; i++) {
      tubes.push(arr.slice(i * CAPACITY, (i + 1) * CAPACITY));
    }
    for (let i = 0; i < emptyCount; i++) tubes.push([]);
    if (!tubes.every(isTubeSolved)) return tubes;
  }
  return [...palette.map((id) => [id, id, id, id]), [], []];
}

function canPour(from: Tube, to: Tube): boolean {
  if (from.length === 0 || to.length >= CAPACITY) return false;
  if (to.length === 0) return true;
  return from[from.length - 1] === to[to.length - 1];
}

function pourTubes(tubes: Tube[], fromIdx: number, toIdx: number): Tube[] | null {
  if (fromIdx === toIdx) return null;
  const from = [...tubes[fromIdx]];
  const to = [...tubes[toIdx]];
  if (!canPour(from, to)) return null;
  const color = from[from.length - 1];
  while (from.length > 0 && from[from.length - 1] === color && to.length < CAPACITY) {
    to.push(from.pop()!);
  }
  const next = tubes.map((t, i) => (i === fromIdx ? from : i === toIdx ? to : t));
  return next;
}

export const WaterSortGame: React.FC<CommonGameProps> = ({
  difficulty,
  level,
  isPaused,
  hintSignal,
  restartSignal,
  onScoreChange,
  onMovesChange,
  onTimeLeftChange,
  onWin,
}) => {
  const cfg = tubeCountFor(difficulty);
  const [tubes, setTubes] = useState<Tube[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [history, setHistory] = useState<Tube[][]>([]);
  const [moves, setMoves] = useState(0);
  const [extraUsed, setExtraUsed] = useState(false);
  const [hintPair, setHintPair] = useState<[number, number] | null>(null);

  const reset = useCallback(() => {
    setTubes(generateSolvable(cfg.colors, cfg.empty));
    setSelected(null);
    setHistory([]);
    setMoves(0);
    setExtraUsed(false);
    setHintPair(null);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [cfg.colors, cfg.empty, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, level, restartSignal, reset]);

  // Real hint finds the best productive pour
  useEffect(() => {
    if (hintSignal === 0 || tubes.length === 0) return;
    let best: [number, number] | null = null;
    for (let i = 0; i < tubes.length; i++) {
      if (tubes[i].length === 0 || isTubeSolved(tubes[i])) continue;
      for (let j = 0; j < tubes.length; j++) {
        if (i === j || !canPour(tubes[i], tubes[j])) continue;
        // Prefer pouring onto same color rather than empty tube
        const fromAllSame = tubes[i].every((c) => c === tubes[i][0]);
        if (tubes[j].length === 0 && fromAllSame) continue;
        if (tubes[j].length > 0) {
          best = [i, j];
          break;
        }
        if (!best) best = [i, j];
      }
      if (best && tubes[best[1]].length > 0) break;
    }
    setHintPair(best);
    if (best) setSelected(best[0]);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTubeClick = (idx: number) => {
    if (isPaused) return;
    setHintPair(null);

    if (selected === null) {
      if (tubes[idx].length === 0) return;
      sound.click();
      setSelected(idx);
      return;
    }

    if (selected === idx) {
      setSelected(null);
      return;
    }

    const next = pourTubes(tubes, selected, idx);
    if (!next) {
      if (tubes[idx].length > 0) {
        sound.click();
        setSelected(idx);
      } else {
        sound.wrong();
        setSelected(null);
      }
      return;
    }

    sound.pour();
    setHistory((h) => [...h.slice(-30), tubes]);
    setTubes(next);
    setSelected(null);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    onMovesChange?.(nextMoves);

    const completedTubes = next.filter((t) => t.length === CAPACITY && t.every((c) => c === t[0])).length;
    onScoreChange(completedTubes * 180);

    if (next.every(isTubeSolved)) {
      const score = Math.max(300, cfg.colors * 250 + 400 - nextMoves * 6);
      const stars = nextMoves <= cfg.colors * 4 ? 3 : nextMoves <= cfg.colors * 6 ? 2 : 1;
      onScoreChange(score);
      onWin({
        score,
        stars,
        moves: nextMoves,
        levelCompleted: level,
        subtitle: `Sorted all ${cfg.colors} liquids in ${nextMoves} pours!`,
      });
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    setTubes(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setSelected(null);
    sound.click();
  };

  const handleAddTube = () => {
    if (extraUsed) return;
    setTubes((prev) => [...prev, []]);
    setExtraUsed(true);
    sound.pop();
  };

  return (
    <div className="w-full max-w-3xl flex flex-col items-center gap-6">
      <div className="flex items-center gap-3">
        <button
          onClick={handleUndo}
          disabled={history.length === 0}
          className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white border-2 border-blue-200 text-blue-700 font-display font-bold text-sm shadow-[0_3px_0_#BAE6FD] disabled:opacity-45 cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
          Undo
        </button>
        <button
          onClick={handleAddTube}
          disabled={extraUsed}
          className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-purple-600 text-white font-display font-bold text-sm shadow-[0_3px_0_#5B21B6] disabled:opacity-45 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {extraUsed ? 'Tube Added' : 'Extra Tube'}
        </button>
      </div>

      {/* Rack of Glass Tubes */}
      <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-6 px-4 pt-8 pb-6 bg-white/75 rounded-[2.5rem] border-4 border-sky-200 shadow-[0_12px_0_rgba(37,99,235,0.12)] min-h-[260px]">
        {tubes.map((tube, idx) => {
          const isSelected = selected === idx;
          const isHintFrom = hintPair?.[0] === idx;
          const isHintTo = hintPair?.[1] === idx;
          const solved = tube.length === CAPACITY && tube.every((c) => c === tube[0]);

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTubeClick(idx)}
              aria-label={`Tube ${idx + 1} with ${tube.length} layers`}
              className={`relative flex flex-col-reverse items-stretch justify-start w-14 sm:w-16 h-44 sm:h-48 rounded-b-[2rem] rounded-t-xl border-4 p-1 bg-sky-50/70 transition-all duration-200 cursor-pointer overflow-hidden ${
                isSelected
                  ? '-translate-y-6 border-yellow-400 shadow-[0_14px_24px_rgba(234,179,8,0.35)]'
                  : isHintTo
                    ? 'border-emerald-400 ring-4 ring-emerald-200'
                    : isHintFrom
                      ? 'border-yellow-400 ring-4 ring-yellow-200'
                      : solved
                        ? 'border-emerald-400 shadow-[0_6px_0_rgba(16,185,129,0.28)]'
                        : 'border-white shadow-[0_8px_0_rgba(148,163,184,0.35)] hover:-translate-y-1.5'
              }`}
            >
              {tube.map((colorId, li) => {
                const c = LIQUID_COLORS.find((x) => x.id === colorId) || LIQUID_COLORS[0];
                const isBottom = li === 0;
                return (
                  <div
                    key={li}
                    className={`w-full h-1/4 ${c.fill} ${isBottom ? 'rounded-b-[1.4rem]' : ''} border-t border-white/25 transition-all duration-200`}
                  />
                );
              })}
              {/* Glass highlight */}
              <div className="pointer-events-none absolute top-2 bottom-4 left-1.5 w-1.5 rounded-full bg-white/55" />
            </button>
          );
        })}
      </div>

      <p className="text-xs sm:text-sm font-bold text-slate-500 text-center">
        Fill each tube with one matching color. You can pour onto matching top colors or empty tubes!
      </p>
    </div>
  );
};
