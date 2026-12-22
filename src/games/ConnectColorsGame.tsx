import React, { useCallback, useEffect, useState } from 'react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

interface Point { r: number; c: number; }
interface FlowLevel {
  size: number;
  pairs: Array<{ id: string; color: string; start: Point; end: Point; solution: Point[] }>;
}

const FLOW_COLORS = ['#2563EB', '#F97316', '#9333EA', '#EAB308', '#EC4899', '#10B981'];

// Guaranteed-solvable handcrafted layouts that cover 100% of the grid cleanly
function makeLevel(difficulty: Difficulty, level: number): FlowLevel {
  const size = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 5 : difficulty === 'hard' ? 6 : 6;
  const variant = (level - 1) % 2;

  if (size === 4) {
    return buildRotated(
      size,
      variant === 0
        ? [
            [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }],
            [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 2, c: 1 }, { r: 2, c: 0 }],
            [{ r: 1, c: 2 }, { r: 1, c: 3 }, { r: 2, c: 3 }, { r: 2, c: 2 }],
            [{ r: 3, c: 0 }, { r: 3, c: 1 }, { r: 3, c: 2 }, { r: 3, c: 3 }],
          ]
        : [
            [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }],
            [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 2 }, { r: 1, c: 1 }],
            [{ r: 0, c: 3 }, { r: 1, c: 3 }, { r: 2, c: 3 }, { r: 3, c: 3 }],
            [{ r: 2, c: 1 }, { r: 2, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 1 }],
          ],
      level
    );
  }

  if (size === 5) {
    return buildRotated(
      size,
      variant === 0
        ? [
            [{ r: 0, c: 0 }, { r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 4, c: 0 }],
            [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 0, c: 4 }, { r: 1, c: 4 }],
            [{ r: 1, c: 1 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 2, c: 1 }, { r: 3, c: 1 }],
            [{ r: 1, c: 3 }, { r: 2, c: 3 }, { r: 2, c: 4 }, { r: 3, c: 4 }, { r: 4, c: 4 }],
            [{ r: 4, c: 1 }, { r: 4, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 4, c: 3 }],
          ]
        : [
            [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 2 }, { r: 1, c: 1 }],
            [{ r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 4, c: 0 }, { r: 4, c: 1 }],
            [{ r: 2, c: 1 }, { r: 3, c: 1 }, { r: 3, c: 2 }, { r: 2, c: 2 }],
            [{ r: 0, c: 3 }, { r: 0, c: 4 }, { r: 1, c: 4 }, { r: 1, c: 3 }, { r: 2, c: 3 }, { r: 2, c: 4 }],
            [{ r: 3, c: 3 }, { r: 3, c: 4 }, { r: 4, c: 4 }, { r: 4, c: 3 }, { r: 4, c: 2 }],
          ],
      level
    );
  }

  // 6x6 full-cover guaranteed solvable levels (all 36 cells covered cleanly)
  return buildRotated(
    size,
    [
      [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }, { r: 0, c: 4 }, { r: 0, c: 5 }],
      [{ r: 1, c: 0 }, { r: 2, c: 0 }, { r: 3, c: 0 }, { r: 4, c: 0 }, { r: 5, c: 0 }, { r: 5, c: 1 }],
      [{ r: 1, c: 1 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 2, c: 1 }, { r: 3, c: 1 }, { r: 4, c: 1 }],
      [{ r: 1, c: 3 }, { r: 1, c: 4 }, { r: 1, c: 5 }, { r: 2, c: 5 }, { r: 3, c: 5 }, { r: 4, c: 5 }, { r: 5, c: 5 }],
      [{ r: 2, c: 3 }, { r: 2, c: 4 }, { r: 3, c: 4 }, { r: 3, c: 3 }, { r: 3, c: 2 }, { r: 4, c: 2 }],
      [{ r: 4, c: 3 }, { r: 4, c: 4 }, { r: 5, c: 4 }, { r: 5, c: 3 }, { r: 5, c: 2 }],
    ],
    level
  );
}

function buildRotated(size: number, paths: Point[][], seed: number): FlowLevel {
  const rot = seed % 4;
  const transform = (p: Point): Point => {
    if (rot === 1) return { r: p.c, c: size - 1 - p.r };
    if (rot === 2) return { r: size - 1 - p.r, c: size - 1 - p.c };
    if (rot === 3) return { r: size - 1 - p.c, c: p.r };
    return p;
  };
  return {
    size,
    pairs: paths.map((sol, idx) => {
      const t = sol.map(transform);
      return {
        id: `c${idx}`,
        color: FLOW_COLORS[idx % FLOW_COLORS.length],
        start: t[0],
        end: t[t.length - 1],
        solution: t,
      };
    }),
  };
}

const samePt = (a: Point, b: Point) => a.r === b.r && a.c === b.c;
const isAdj = (a: Point, b: Point) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;

export const ConnectColorsGame: React.FC<CommonGameProps> = ({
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
  const [flowLevel, setFlowLevel] = useState<FlowLevel>(() => makeLevel(difficulty, level));
  const [paths, setPaths] = useState<Record<string, Point[]>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);

  const reset = useCallback(() => {
    setFlowLevel(makeLevel(difficulty, level));
    setPaths({});
    setActiveId(null);
    setMoves(0);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [difficulty, level, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, level, restartSignal, reset]);

  const checkSolved = useCallback(
    (nextPaths: Record<string, Point[]>, nextMoves: number) => {
      let connected = 0;
      for (const pair of flowLevel.pairs) {
        const p = nextPaths[pair.id];
        if (!p || p.length < 2) continue;
        const ok =
          (samePt(p[0], pair.start) && samePt(p[p.length - 1], pair.end)) ||
          (samePt(p[0], pair.end) && samePt(p[p.length - 1], pair.start));
        if (ok) connected++;
      }
      onScoreChange(connected * 150);
      if (connected === flowLevel.pairs.length) {
        const stars = nextMoves <= flowLevel.pairs.length * 3 ? 3 : nextMoves <= flowLevel.pairs.length * 6 ? 2 : 1;
        const score = flowLevel.pairs.length * 250 + Math.max(100, 600 - nextMoves * 10);
        onScoreChange(score);
        onWin({
          score,
          stars,
          moves: nextMoves,
          levelCompleted: level,
          subtitle: `Connected all ${flowLevel.pairs.length} color pairs!`,
        });
      }
    },
    [flowLevel.pairs, level, onScoreChange, onWin]
  );

  // Hint fills one unconnected pair using its guaranteed solution
  useEffect(() => {
    if (hintSignal === 0) return;
    const missing = flowLevel.pairs.find((pair) => {
      const p = paths[pair.id];
      if (!p || p.length < 2) return true;
      return !(
        (samePt(p[0], pair.start) && samePt(p[p.length - 1], pair.end)) ||
        (samePt(p[0], pair.end) && samePt(p[p.length - 1], pair.start))
      );
    });
    if (!missing) return;
    const nextPaths = { ...paths };
    // Clear any conflicting cells in other paths
    for (const key of Object.keys(nextPaths)) {
      if (key === missing.id) continue;
      nextPaths[key] = nextPaths[key].filter((pt) => !missing.solution.some((s) => samePt(s, pt)));
    }
    nextPaths[missing.id] = [...missing.solution];
    setPaths(nextPaths);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    onMovesChange?.(nextMoves);
    checkSolved(nextPaths, nextMoves);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const cellOwner = (pt: Point) => {
    for (const pair of flowLevel.pairs) {
      if (samePt(pair.start, pt) || samePt(pair.end, pt)) return { pair, isEndpoint: true };
    }
    for (const pair of flowLevel.pairs) {
      if (paths[pair.id]?.some((p) => samePt(p, pt))) return { pair, isEndpoint: false };
    }
    return null;
  };

  const startAt = (pt: Point) => {
    if (isPaused) return;
    const found = cellOwner(pt);
    if (!found) return;
    sound.click();
    setActiveId(found.pair.id);
    if (found.isEndpoint) {
      setPaths((prev) => ({ ...prev, [found.pair.id]: [pt] }));
    } else {
      setPaths((prev) => {
        const cur = prev[found.pair.id] || [];
        const cut = cur.findIndex((p) => samePt(p, pt));
        return { ...prev, [found.pair.id]: cut >= 0 ? cur.slice(0, cut + 1) : [pt] };
      });
    }
  };

  const extendTo = (pt: Point) => {
    if (isPaused || !activeId) return;
    const pair = flowLevel.pairs.find((p) => p.id === activeId);
    if (!pair) return;
    const cur = paths[activeId] || [];
    if (cur.length === 0) return;
    const last = cur[cur.length - 1];
    if (samePt(last, pt)) return;

    // Backtracking inside own path
    const selfIdx = cur.findIndex((p) => samePt(p, pt));
    if (selfIdx >= 0) {
      setPaths((prev) => ({ ...prev, [activeId]: cur.slice(0, selfIdx + 1) }));
      return;
    }

    if (!isAdj(last, pt)) return;

    // Prevent crossing another color's endpoint
    const hitEndpoint = flowLevel.pairs.find(
      (p) => p.id !== activeId && (samePt(p.start, pt) || samePt(p.end, pt))
    );
    if (hitEndpoint) return;

    const nextPaths: Record<string, Point[]> = { ...paths };
    // Erase overlapped segment of other paths
    for (const key of Object.keys(nextPaths)) {
      if (key === activeId) continue;
      const idx = nextPaths[key].findIndex((p) => samePt(p, pt));
      if (idx >= 0) nextPaths[key] = nextPaths[key].slice(0, idx);
    }
    const updated = [...cur, pt];
    nextPaths[activeId] = updated;
    setPaths(nextPaths);

    if (
      updated.length >= 2 &&
      ((samePt(updated[0], pair.start) && samePt(pt, pair.end)) ||
        (samePt(updated[0], pair.end) && samePt(pt, pair.start)))
    ) {
      sound.match();
      setActiveId(null);
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      onMovesChange?.(nextMoves);
      checkSolved(nextPaths, nextMoves);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeId) return;
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    if (!el) return;
    const cellAttr = el.closest('[data-cell]')?.getAttribute('data-cell');
    if (!cellAttr) return;
    const [r, c] = cellAttr.split('-').map(Number);
    extendTo({ r, c });
  };

  const connectedCount = flowLevel.pairs.filter((pair) => {
    const p = paths[pair.id];
    return (
      p &&
      p.length >= 2 &&
      ((samePt(p[0], pair.start) && samePt(p[p.length - 1], pair.end)) ||
        (samePt(p[0], pair.end) && samePt(p[p.length - 1], pair.start)))
    );
  }).length;

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between bg-white rounded-2xl px-4 py-2.5 border-2 border-indigo-200 text-sm font-bold tabular-nums">
        <span className="text-slate-500">Connected Pairs</span>
        <span className="font-display text-lg text-blue-700">
          {connectedCount} / {flowLevel.pairs.length}
        </span>
      </div>

      <div
        onPointerMove={handlePointerMove}
        onPointerUp={() => setActiveId(null)}
        onPointerLeave={() => setActiveId(null)}
        className="w-full aspect-square bg-slate-900 rounded-[2rem] p-3 border-4 border-indigo-300 shadow-[0_12px_0_rgba(37,99,235,0.22)] touch-none select-none"
      >
        <div
          className="relative grid gap-1.5 w-full h-full"
          style={{ gridTemplateColumns: `repeat(${flowLevel.size}, minmax(0, 1fr))` }}
        >
          {/* SVG pipes overlay */}
          <svg
            viewBox={`0 0 ${flowLevel.size * 100} ${flowLevel.size * 100}`}
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
          >
            {flowLevel.pairs.map((pair) => {
              const pts = paths[pair.id];
              if (!pts || pts.length < 2) return null;
              const d = pts
                .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.c * 100 + 50} ${p.r * 100 + 50}`)
                .join(' ');
              return (
                <path
                  key={pair.id}
                  d={d}
                  fill="none"
                  stroke={pair.color}
                  strokeWidth="36"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.92"
                />
              );
            })}
          </svg>

          {Array.from({ length: flowLevel.size * flowLevel.size }).map((_, idx) => {
            const r = Math.floor(idx / flowLevel.size);
            const c = idx % flowLevel.size;
            const ep = flowLevel.pairs.find((p) => samePt(p.start, { r, c }) || samePt(p.end, { r, c }));
            return (
              <div
                key={idx}
                data-cell={`${r}-${c}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startAt({ r, c });
                }}
                className="relative rounded-xl bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                {ep && (
                  <div
                    style={{ backgroundColor: ep.color }}
                    className="w-[62%] h-[62%] rounded-full border-4 border-white shadow-lg z-20 pointer-events-none"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs sm:text-sm font-bold text-slate-500 text-center">
        Drag from one colored dot to its matching pair without crossing lines!
      </p>
    </div>
  );
};
