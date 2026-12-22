import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Star } from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

interface MazeCell {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

function mazeSizeFor(d: Difficulty): { size: number; time: number } {
  if (d === 'easy') return { size: 7, time: 90 };
  if (d === 'medium') return { size: 10, time: 120 };
  if (d === 'hard') return { size: 13, time: 160 };
  return { size: 16, time: 200 };
}

function generateMaze(n: number): MazeCell[][] {
  const grid: MazeCell[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => ({ top: true, right: true, bottom: true, left: true }))
  );
  const visited = Array.from({ length: n }, () => Array(n).fill(false));

  const stack: Array<[number, number]> = [[0, 0]];
  visited[0][0] = true;

  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    const dirs: Array<{ nr: number; nc: number; wall: keyof MazeCell; opp: keyof MazeCell }> = [];
    if (r > 0 && !visited[r - 1][c]) dirs.push({ nr: r - 1, nc: c, wall: 'top', opp: 'bottom' });
    if (r < n - 1 && !visited[r + 1][c]) dirs.push({ nr: r + 1, nc: c, wall: 'bottom', opp: 'top' });
    if (c > 0 && !visited[r][c - 1]) dirs.push({ nr: r, nc: c - 1, wall: 'left', opp: 'right' });
    if (c < n - 1 && !visited[r][c + 1]) dirs.push({ nr: r, nc: c + 1, wall: 'right', opp: 'left' });

    if (dirs.length === 0) {
      stack.pop();
      continue;
    }
    const pick = dirs[Math.floor(Math.random() * dirs.length)];
    grid[r][c][pick.wall] = false;
    grid[pick.nr][pick.nc][pick.opp] = false;
    visited[pick.nr][pick.nc] = true;
    stack.push([pick.nr, pick.nc]);
  }
  return grid;
}

function findPath(grid: MazeCell[][], start: [number, number], goal: [number, number]): string[] {
  const n = grid.length;
  const q: Array<[number, number]> = [start];
  const parent = new Map<string, string | null>();
  const sKey = `${start[0]},${start[1]}`;
  parent.set(sKey, null);

  while (q.length > 0) {
    const [r, c] = q.shift()!;
    if (r === goal[0] && c === goal[1]) break;
    const cell = grid[r][c];
    const nexts: Array<[number, number]> = [];
    if (!cell.top && r > 0) nexts.push([r - 1, c]);
    if (!cell.bottom && r < n - 1) nexts.push([r + 1, c]);
    if (!cell.left && c > 0) nexts.push([r, c - 1]);
    if (!cell.right && c < n - 1) nexts.push([r, c + 1]);
    for (const [nr, nc] of nexts) {
      const k = `${nr},${nc}`;
      if (!parent.has(k)) {
        parent.set(k, `${r},${c}`);
        q.push([nr, nc]);
      }
    }
  }

  const out: string[] = [];
  let cur: string | null = `${goal[0]},${goal[1]}`;
  while (cur) {
    out.push(cur);
    cur = parent.get(cur) ?? null;
  }
  return out.reverse();
}

export const MazePuzzleGame: React.FC<CommonGameProps> = ({
  difficulty,
  level,
  isPaused,
  hintSignal,
  restartSignal,
  onScoreChange,
  onMovesChange,
  onTimeLeftChange,
  onWin,
  onGameOver,
}) => {
  const cfg = mazeSizeFor(difficulty);
  const [maze, setMaze] = useState<MazeCell[][]>([]);
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  const [moves, setMoves] = useState(0);
  const [timeLeft, setTimeLeft] = useState(cfg.time);
  const [hintPath, setHintPath] = useState<string[]>([]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const reset = useCallback(() => {
    setMaze(generateMaze(cfg.size));
    setPos([0, 0]);
    setMoves(0);
    setTimeLeft(cfg.time);
    setHintPath([]);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(cfg.time);
  }, [cfg.size, cfg.time, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, level, restartSignal, reset]);

  useEffect(() => {
    if (isPaused) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        onTimeLeftChange?.(next);
        if (next === 0) onGameOver({ score: 0, reason: 'Time ran out in the maze!' });
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPaused, onGameOver, onTimeLeftChange]);

  useEffect(() => {
    if (hintSignal === 0 || maze.length === 0) return;
    const path = findPath(maze, pos, [cfg.size - 1, cfg.size - 1]);
    setHintPath(path.slice(0, 7));
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = useCallback(
    (dir: 'up' | 'down' | 'left' | 'right') => {
      if (isPaused || maze.length === 0) return;
      const [r, c] = pos;
      const cell = maze[r][c];
      let nr = r;
      let nc = c;
      if (dir === 'up' && !cell.top) nr = r - 1;
      else if (dir === 'down' && !cell.bottom) nr = r + 1;
      else if (dir === 'left' && !cell.left) nc = c - 1;
      else if (dir === 'right' && !cell.right) nc = c + 1;
      if (nr === r && nc === c) {
        sound.wrong();
        return;
      }
      sound.slide();
      const nextMoves = moves + 1;
      setPos([nr, nc]);
      setMoves(nextMoves);
      setHintPath((prev) => prev.filter((k) => k !== `${r},${c}`));
      onMovesChange?.(nextMoves);
      const progress = Math.round(((nr + nc) / (2 * (cfg.size - 1))) * 300);
      onScoreChange(progress);

      if (nr === cfg.size - 1 && nc === cfg.size - 1) {
        const finalScore = Math.max(300, cfg.size * 60 + timeLeft * 8 - nextMoves * 2);
        const stars = nextMoves <= cfg.size * 3.5 ? 3 : nextMoves <= cfg.size * 5.5 ? 2 : 1;
        onScoreChange(finalScore);
        onWin({
          score: finalScore,
          stars,
          moves: nextMoves,
          levelCompleted: level,
          subtitle: `Reached the star in ${nextMoves} steps!`,
        });
      }
    },
    [cfg.size, isPaused, level, maze, moves, onMovesChange, onScoreChange, onWin, pos, timeLeft]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaused) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); step('up'); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); step('down'); }
      else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); step('left'); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); step('right'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPaused, step]);

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-4">
      <div
        onPointerDown={(e) => {
          touchStart.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (!touchStart.current) return;
          const dx = e.clientX - touchStart.current.x;
          const dy = e.clientY - touchStart.current.y;
          touchStart.current = null;
          if (Math.hypot(dx, dy) < 20) return;
          if (Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? 'right' : 'left');
          else step(dy > 0 ? 'down' : 'up');
        }}
        className="w-full max-w-[440px] aspect-square bg-white rounded-[2rem] p-3 border-4 border-indigo-200 shadow-[0_12px_0_rgba(79,70,229,0.16)] touch-none"
      >
        <div
          className="grid w-full h-full border-2 border-blue-700 rounded-xl overflow-hidden bg-sky-50"
          style={{ gridTemplateColumns: `repeat(${cfg.size}, minmax(0, 1fr))` }}
        >
          {maze.map((row, r) =>
            row.map((cell, c) => {
              const isPlayer = pos[0] === r && pos[1] === c;
              const isGoal = r === cfg.size - 1 && c === cfg.size - 1;
              const isHint = hintPath.includes(`${r},${c}`);
              return (
                <div
                  key={`${r}-${c}`}
                  className={`relative flex items-center justify-center ${
                    isHint ? 'bg-yellow-200/80' : ''
                  }`}
                  style={{
                    borderTop: cell.top ? '2.5px solid #2563EB' : '1px solid transparent',
                    borderRight: cell.right ? '2.5px solid #2563EB' : '1px solid transparent',
                    borderBottom: cell.bottom ? '2.5px solid #2563EB' : '1px solid transparent',
                    borderLeft: cell.left ? '2.5px solid #2563EB' : '1px solid transparent',
                  }}
                >
                  {isGoal && (
                    <Star className="w-[78%] h-[78%] text-amber-500 fill-yellow-300 drop-shadow-sm" />
                  )}
                  {isPlayer && (
                    <div className="w-[76%] h-[76%] rounded-full bg-orange-500 border-2 border-white shadow-md flex items-center justify-center">
                      <span className="w-[22%] h-[22%] rounded-full bg-slate-900 mr-[8%]" />
                      <span className="w-[22%] h-[22%] rounded-full bg-slate-900" />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Direction Pad */}
      <div className="grid grid-cols-3 gap-2">
        <div />
        <button onClick={() => step('up')} aria-label="Move Up" className="btn-3d p-3 rounded-2xl bg-indigo-500 text-white shadow-[0_4px_0_#3730A3] cursor-pointer">
          <ArrowUp className="w-6 h-6" />
        </button>
        <div />
        <button onClick={() => step('left')} aria-label="Move Left" className="btn-3d p-3 rounded-2xl bg-indigo-500 text-white shadow-[0_4px_0_#3730A3] cursor-pointer">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <button onClick={() => step('down')} aria-label="Move Down" className="btn-3d p-3 rounded-2xl bg-indigo-500 text-white shadow-[0_4px_0_#3730A3] cursor-pointer">
          <ArrowDown className="w-6 h-6" />
        </button>
        <button onClick={() => step('right')} aria-label="Move Right" className="btn-3d p-3 rounded-2xl bg-indigo-500 text-white shadow-[0_4px_0_#3730A3] cursor-pointer">
          <ArrowRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};
