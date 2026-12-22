import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Undo2 } from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

type Dir = 'left' | 'right' | 'up' | 'down';

const SIZE = 4;

function targetForDiff(d: Difficulty): number {
  if (d === 'easy') return 512;
  if (d === 'medium') return 1024;
  if (d === 'hard') return 2048;
  return 4096;
}

const TILE_STYLES: Record<number, string> = {
  2: 'bg-sky-100 text-blue-900 shadow-[0_4px_0_#BAE6FD]',
  4: 'bg-blue-200 text-blue-950 shadow-[0_4px_0_#93C5FD]',
  8: 'bg-amber-300 text-slate-900 shadow-[0_4px_0_#D97706]',
  16: 'bg-orange-400 text-white shadow-[0_4px_0_#C2410C]',
  32: 'bg-orange-500 text-white shadow-[0_4px_0_#9A3412]',
  64: 'bg-rose-500 text-white shadow-[0_4px_0_#BE123C]',
  128: 'bg-yellow-400 text-slate-900 shadow-[0_4px_0_#CA8A04]',
  256: 'bg-purple-500 text-white shadow-[0_4px_0_#6D28D9]',
  512: 'bg-violet-600 text-white shadow-[0_4px_0_#4C1D95]',
  1024: 'bg-blue-600 text-white shadow-[0_4px_0_#1E40AF]',
  2048: 'bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-slate-900 shadow-[0_4px_0_#B45309]',
  4096: 'bg-gradient-to-br from-fuchsia-500 to-purple-700 text-white shadow-[0_4px_0_#4C1D95]',
};

function spawnRandom(grid: number[]): number[] {
  const empty: number[] = [];
  grid.forEach((v, i) => {
    if (v === 0) empty.push(i);
  });
  if (empty.length === 0) return grid;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  const next = [...grid];
  next[pick] = Math.random() < 0.85 ? 2 : 4;
  return next;
}

function slideLine(line: number[]): { out: number[]; gained: number } {
  const nums = line.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i < nums.length - 1 && nums[i] === nums[i + 1]) {
      const merged = nums[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(nums[i]);
    }
  }
  while (out.length < SIZE) out.push(0);
  return { out, gained };
}

function simulateMove(grid: number[], dir: Dir): { grid: number[]; moved: boolean; gained: number } {
  const next = Array(SIZE * SIZE).fill(0);
  let gained = 0;
  let moved = false;

  for (let i = 0; i < SIZE; i++) {
    const line: number[] = [];
    for (let j = 0; j < SIZE; j++) {
      const idx =
        dir === 'left'
          ? i * SIZE + j
          : dir === 'right'
            ? i * SIZE + (SIZE - 1 - j)
            : dir === 'up'
              ? j * SIZE + i
              : (SIZE - 1 - j) * SIZE + i;
      line.push(grid[idx]);
    }
    const res = slideLine(line);
    gained += res.gained;
    for (let j = 0; j < SIZE; j++) {
      const idx =
        dir === 'left'
          ? i * SIZE + j
          : dir === 'right'
            ? i * SIZE + (SIZE - 1 - j)
            : dir === 'up'
              ? j * SIZE + i
              : (SIZE - 1 - j) * SIZE + i;
      next[idx] = res.out[j];
      if (next[idx] !== grid[idx]) moved = true;
    }
  }
  return { grid: next, moved, gained };
}

function hasAnyMove(grid: number[]): boolean {
  if (grid.includes(0)) return true;
  return (['left', 'right', 'up', 'down'] as Dir[]).some((d) => simulateMove(grid, d).moved);
}

export const Merge2048Game: React.FC<CommonGameProps> = ({
  difficulty,
  isPaused,
  hintSignal,
  restartSignal,
  onScoreChange,
  onMovesChange,
  onTimeLeftChange,
  onWin,
  onGameOver,
}) => {
  const target = targetForDiff(difficulty);
  const [grid, setGrid] = useState<number[]>(() => spawnRandom(spawnRandom(Array(16).fill(0))));
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [wonOnce, setWonOnce] = useState(false);
  const [history, setHistory] = useState<Array<{ grid: number[]; score: number; moves: number }>>([]);
  const [hintDir, setHintDir] = useState<Dir | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const reset = useCallback(() => {
    setGrid(spawnRandom(spawnRandom(Array(16).fill(0))));
    setScore(0);
    setMoves(0);
    setWonOnce(false);
    setHistory([]);
    setHintDir(null);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, restartSignal, reset]);

  const move = useCallback(
    (dir: Dir) => {
      if (isPaused) return;
      const res = simulateMove(grid, dir);
      if (!res.moved) return;

      setHistory((h) => [...h.slice(-15), { grid, score, moves }]);
      const spawned = spawnRandom(res.grid);
      const nextScore = score + res.gained;
      const nextMoves = moves + 1;
      setGrid(spawned);
      setScore(nextScore);
      setMoves(nextMoves);
      setHintDir(null);
      onScoreChange(nextScore);
      onMovesChange?.(nextMoves);

      if (res.gained > 0) sound.pop();
      else sound.slide();

      const maxTile = Math.max(...spawned);
      if (!wonOnce && maxTile >= target) {
        setWonOnce(true);
        const stars = nextMoves <= 220 ? 3 : nextMoves <= 400 ? 2 : 1;
        onWin({
          score: nextScore,
          stars,
          moves: nextMoves,
          subtitle: `You merged up to ${target}!`,
        });
        return;
      }

      if (!hasAnyMove(spawned)) {
        onGameOver({ score: nextScore, reason: 'No more moves left on the board.' });
      }
    },
    [grid, isPaused, moves, onGameOver, onMovesChange, onScoreChange, onWin, score, target, wonOnce]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaused) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); move('left'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move('right'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move('up'); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move('down'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPaused, move]);

  useEffect(() => {
    if (hintSignal === 0) return;
    let bestDir: Dir | null = null;
    let bestScore = -1;
    for (const d of ['left', 'down', 'right', 'up'] as Dir[]) {
      const sim = simulateMove(grid, d);
      if (!sim.moved) continue;
      const empties = sim.grid.filter((v) => v === 0).length;
      const heuristic = sim.gained * 2 + empties * 15;
      if (heuristic > bestScore) {
        bestScore = heuristic;
        bestDir = d;
      }
    }
    setHintDir(bestDir);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const undo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setGrid(prev.grid);
    setScore(prev.score);
    setMoves(prev.moves);
    onScoreChange(prev.score);
    onMovesChange?.(prev.moves);
    sound.click();
  };

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between bg-white rounded-2xl px-4 py-2.5 border-2 border-amber-200 shadow-sm">
        <div className="text-sm font-bold text-slate-600">
          Target Tile: <span className="font-display text-lg text-orange-600 tabular-nums">{target}</span>
        </div>
        <button
          onClick={undo}
          disabled={history.length === 0}
          className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 font-display font-bold text-sm shadow-[0_3px_0_#FDE68A] disabled:opacity-45 cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
          Undo
        </button>
      </div>

      {/* Board with swipe support */}
      <div
        onPointerDown={(e) => {
          touchStart.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (!touchStart.current) return;
          const dx = e.clientX - touchStart.current.x;
          const dy = e.clientY - touchStart.current.y;
          touchStart.current = null;
          if (Math.hypot(dx, dy) < 24) return;
          if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
          else move(dy > 0 ? 'down' : 'up');
        }}
        className="w-full aspect-square bg-amber-100 rounded-[2rem] p-3 border-4 border-amber-300 shadow-[0_10px_0_rgba(217,119,6,0.22)] touch-none"
      >
        <div className="grid grid-cols-4 grid-rows-4 gap-2.5 w-full h-full">
          {grid.map((val, idx) => (
            <div
              key={idx}
              className={`rounded-2xl flex items-center justify-center font-display font-bold tabular-nums transition-transform duration-150 ${
                val === 0
                  ? 'bg-amber-200/55'
                  : `${TILE_STYLES[val] || 'bg-slate-900 text-white shadow-[0_4px_0_#020617]'} animate-pop-in`
              } ${val >= 1024 ? 'text-xl sm:text-2xl' : val >= 128 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'}`}
            >
              {val !== 0 ? val : ''}
            </div>
          ))}
        </div>
      </div>

      {/* On-screen arrow buttons */}
      <div className="grid grid-cols-3 gap-2">
        <div />
        <button
          onClick={() => move('up')}
          aria-label="Slide Up"
          className={`btn-3d p-3 rounded-2xl bg-blue-500 text-white shadow-[0_4px_0_#1D4ED8] cursor-pointer ${
            hintDir === 'up' ? 'ring-4 ring-yellow-300 scale-105' : ''
          }`}
        >
          <ArrowUp className="w-6 h-6" />
        </button>
        <div />
        <button
          onClick={() => move('left')}
          aria-label="Slide Left"
          className={`btn-3d p-3 rounded-2xl bg-blue-500 text-white shadow-[0_4px_0_#1D4ED8] cursor-pointer ${
            hintDir === 'left' ? 'ring-4 ring-yellow-300 scale-105' : ''
          }`}
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <button
          onClick={() => move('down')}
          aria-label="Slide Down"
          className={`btn-3d p-3 rounded-2xl bg-blue-500 text-white shadow-[0_4px_0_#1D4ED8] cursor-pointer ${
            hintDir === 'down' ? 'ring-4 ring-yellow-300 scale-105' : ''
          }`}
        >
          <ArrowDown className="w-6 h-6" />
        </button>
        <button
          onClick={() => move('right')}
          aria-label="Slide Right"
          className={`btn-3d p-3 rounded-2xl bg-blue-500 text-white shadow-[0_4px_0_#1D4ED8] cursor-pointer ${
            hintDir === 'right' ? 'ring-4 ring-yellow-300 scale-105' : ''
          }`}
        >
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
