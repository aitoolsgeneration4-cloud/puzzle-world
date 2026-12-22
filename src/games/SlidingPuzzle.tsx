import React, { useCallback, useEffect, useState } from 'react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const TILE_COLORS = [
  'from-blue-400 to-blue-600 shadow-[0_5px_0_#1D4ED8] text-white',
  'from-purple-400 to-purple-600 shadow-[0_5px_0_#6D28D9] text-white',
  'from-yellow-300 to-amber-400 shadow-[0_5px_0_#B45309] text-slate-900',
  'from-orange-400 to-orange-600 shadow-[0_5px_0_#C2410C] text-white',
  'from-sky-400 to-cyan-500 shadow-[0_5px_0_#0E7490] text-white',
  'from-pink-400 to-rose-500 shadow-[0_5px_0_#BE123C] text-white',
];

function sizeForDifficulty(d: Difficulty): number {
  if (d === 'easy') return 3;
  if (d === 'medium') return 4;
  if (d === 'hard') return 4;
  return 5;
}

function createSolved(n: number): number[] {
  const arr = Array.from({ length: n * n }, (_, i) => i + 1);
  arr[n * n - 1] = 0;
  return arr;
}

function getNeighbors(idx: number, n: number): number[] {
  const r = Math.floor(idx / n);
  const c = idx % n;
  const out: number[] = [];
  if (r > 0) out.push(idx - n);
  if (r < n - 1) out.push(idx + n);
  if (c > 0) out.push(idx - 1);
  if (c < n - 1) out.push(idx + 1);
  return out;
}

function shuffleSolvable(n: number, steps: number): number[] {
  const board = createSolved(n);
  let empty = n * n - 1;
  let prev = -1;
  for (let i = 0; i < steps; i++) {
    const nbrs = getNeighbors(empty, n).filter((x) => x !== prev);
    const pick = nbrs[Math.floor(Math.random() * nbrs.length)];
    board[empty] = board[pick];
    board[pick] = 0;
    prev = empty;
    empty = pick;
  }
  // Ensure not already solved
  if (board.every((v, i) => v === (i === n * n - 1 ? 0 : i + 1))) {
    return shuffleSolvable(n, steps + 10);
  }
  return board;
}

function isSolved(board: number[]): boolean {
  for (let i = 0; i < board.length - 1; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[board.length - 1] === 0;
}

function manhattanTile(val: number, idx: number, n: number): number {
  if (val === 0) return 0;
  const tr = Math.floor((val - 1) / n);
  const tc = (val - 1) % n;
  const r = Math.floor(idx / n);
  const c = idx % n;
  return Math.abs(tr - r) + Math.abs(tc - c);
}

export const SlidingPuzzle: React.FC<CommonGameProps> = ({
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
  const [size, setSize] = useState<number>(() => sizeForDifficulty(difficulty));
  const [board, setBoard] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [hintIdx, setHintIdx] = useState<number | null>(null);
  const [timerLeft, setTimerLeft] = useState<number | null>(null);

  const initBoard = useCallback((gridSize: number) => {
    const shuffleSteps =
      difficulty === 'easy'
        ? 26 + level * 6
        : difficulty === 'medium'
          ? 65 + level * 12
          : difficulty === 'hard'
            ? 140 + level * 18
            : 220 + level * 20;
    setBoard(shuffleSolvable(gridSize, shuffleSteps));
    setMoves(0);
    setHintIdx(null);
    onMovesChange?.(0);
    onScoreChange(0);
    const maxTime = gridSize === 3 ? 180 : gridSize === 4 ? 300 : 480;
    setTimerLeft(maxTime);
    onTimeLeftChange?.(maxTime);
  }, [difficulty, level, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    const nextSize = sizeForDifficulty(difficulty);
    setSize(nextSize);
    initBoard(nextSize);
  }, [difficulty, level, restartSignal, initBoard]);

  // Countdown timer
  useEffect(() => {
    if (isPaused || timerLeft === null || timerLeft <= 0) return;
    const t = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev === null || prev <= 0) return prev;
        const next = prev - 1;
        onTimeLeftChange?.(next);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPaused, timerLeft, onTimeLeftChange]);

  const moveTile = useCallback(
    (idx: number) => {
      if (isPaused) return;
      const empty = board.indexOf(0);
      if (!getNeighbors(empty, size).includes(idx)) return;
      const next = [...board];
      next[empty] = next[idx];
      next[idx] = 0;
      const nextMoves = moves + 1;
      setBoard(next);
      setMoves(nextMoves);
      setHintIdx(null);
      onMovesChange?.(nextMoves);
      sound.slide();

      const correctlyPlaced = next.filter((v, i) => v !== 0 && v === i + 1).length;
      const progressScore = correctlyPlaced * 25;
      onScoreChange(progressScore);

      if (isSolved(next)) {
        const par = size === 3 ? 35 : size === 4 ? 110 : 220;
        const bonus = Math.max(100, 1200 + (timerLeft ?? 0) * 3 - Math.max(0, nextMoves - par) * 8);
        const stars = nextMoves <= par ? 3 : nextMoves <= par * 1.7 ? 2 : 1;
        onScoreChange(bonus);
        onWin({
          score: bonus,
          stars,
          moves: nextMoves,
          levelCompleted: level,
          subtitle: `Solved the ${size}×${size} puzzle in ${nextMoves} moves!`,
        });
      }
    },
    [board, isPaused, level, moves, onMovesChange, onScoreChange, onWin, size, timerLeft]
  );

  // Keyboard arrow controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaused || board.length === 0) return;
      const empty = board.indexOf(0);
      const r = Math.floor(empty / size);
      const c = empty % size;
      let target = -1;
      if (e.key === 'ArrowUp' && r < size - 1) target = empty + size;
      else if (e.key === 'ArrowDown' && r > 0) target = empty - size;
      else if (e.key === 'ArrowLeft' && c < size - 1) target = empty + 1;
      else if (e.key === 'ArrowRight' && c > 0) target = empty - 1;
      if (target !== -1) {
        e.preventDefault();
        moveTile(target);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board, isPaused, moveTile, size]);

  // Real Hint: highlight the neighbor move that reduces Manhattan distance most (or moves lowest misplaced tile closer)
  useEffect(() => {
    if (hintSignal === 0 || board.length === 0) return;
    const empty = board.indexOf(0);
    const nbrs = getNeighbors(empty, size);
    let bestIdx = nbrs[0];
    let bestGain = -999;
    for (const ni of nbrs) {
      const val = board[ni];
      const before = manhattanTile(val, ni, size);
      const after = manhattanTile(val, empty, size);
      const gain = before - after;
      if (gain > bestGain) {
        bestGain = gain;
        bestIdx = ni;
      }
    }
    setHintIdx(bestIdx);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const cellSizeClass =
    size === 3
      ? 'h-24 sm:h-28 text-3xl sm:text-4xl'
      : size === 4
        ? 'h-18 sm:h-22 text-2xl sm:text-3xl'
        : 'h-14 sm:h-17 text-xl sm:text-2xl';

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-4">
      {/* Board size switcher (3x3, 4x4, 5x5) */}
      <div className="inline-flex items-center gap-2 bg-white/90 p-1.5 rounded-2xl border-2 border-purple-200 shadow-sm">
        {[3, 4, 5].map((s) => (
          <button
            key={s}
            onClick={() => {
              sound.click();
              setSize(s);
              initBoard(s);
            }}
            className={`px-4 py-1.5 rounded-xl font-display font-bold text-sm cursor-pointer transition-colors ${
              size === s ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:bg-purple-50'
            }`}
          >
            {s}×{s}
          </button>
        ))}
      </div>

      {/* Puzzle Grid */}
      <div
        className="w-full max-w-[460px] bg-white rounded-[2rem] p-3.5 sm:p-5 border-4 border-purple-200 shadow-[0_12px_0_rgba(124,58,237,0.18)]"
      >
        <div
          className="grid gap-2.5 sm:gap-3"
          style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
        >
          {board.map((val, idx) => {
            if (val === 0) {
              return (
                <div
                  key={`empty-${idx}`}
                  className={`${cellSizeClass} rounded-2xl bg-purple-50/90 border-2 border-dashed border-purple-200`}
                  aria-label="Empty slot"
                />
              );
            }
            const isCorrect = val === idx + 1;
            const isHint = idx === hintIdx;
            const colorClass = isCorrect
              ? 'from-emerald-400 to-green-600 shadow-[0_5px_0_#15803D] text-white'
              : TILE_COLORS[(val - 1) % TILE_COLORS.length];

            return (
              <button
                key={val}
                type="button"
                onClick={() => moveTile(idx)}
                className={`btn-3d relative ${cellSizeClass} rounded-2xl bg-gradient-to-b ${colorClass} font-display font-bold tabular-nums flex items-center justify-center cursor-pointer select-none ${
                  isHint ? 'ring-4 ring-yellow-300 ring-offset-2 scale-105' : ''
                }`}
              >
                <span className="absolute top-1.5 left-2.5 right-2.5 h-2 rounded-full bg-white/30 pointer-events-none" />
                {val}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs sm:text-sm font-bold text-slate-500 text-center">
        Green tiles are in the right spot! Use mouse, touch, or arrow keys.
      </p>
    </div>
  );
};
