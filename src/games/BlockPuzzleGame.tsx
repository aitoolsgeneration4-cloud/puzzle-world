import React, { useCallback, useEffect, useState } from 'react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const BOARD_SIZE = 8;

type ShapeDef = { cells: Array<[number, number]>; color: string };

const SHAPE_POOL: ShapeDef[] = [
  { cells: [[0, 0]], color: 'bg-blue-500 shadow-[0_3px_0_#1D4ED8]' },
  { cells: [[0, 0], [0, 1]], color: 'bg-sky-400 shadow-[0_3px_0_#0284C7]' },
  { cells: [[0, 0], [1, 0]], color: 'bg-sky-400 shadow-[0_3px_0_#0284C7]' },
  { cells: [[0, 0], [0, 1], [0, 2]], color: 'bg-purple-500 shadow-[0_3px_0_#6D28D9]' },
  { cells: [[0, 0], [1, 0], [2, 0]], color: 'bg-purple-500 shadow-[0_3px_0_#6D28D9]' },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: 'bg-yellow-400 shadow-[0_3px_0_#CA8A04]' },
  { cells: [[0, 0], [1, 0], [1, 1]], color: 'bg-orange-500 shadow-[0_3px_0_#C2410C]' },
  { cells: [[0, 0], [0, 1], [1, 0]], color: 'bg-orange-500 shadow-[0_3px_0_#C2410C]' },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], color: 'bg-cyan-500 shadow-[0_3px_0_#0E7490]' },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: 'bg-cyan-500 shadow-[0_3px_0_#0E7490]' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], color: 'bg-pink-500 shadow-[0_3px_0_#BE185D]' },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], color: 'bg-amber-500 shadow-[0_3px_0_#B45309]' },
  { cells: [[0, 0], [0, 1], [1, 1], [1, 2]], color: 'bg-emerald-500 shadow-[0_3px_0_#047857]' },
];

function drawTray(difficulty: Difficulty): Array<ShapeDef | null> {
  const maxPool = difficulty === 'easy' ? 7 : difficulty === 'medium' ? 10 : SHAPE_POOL.length;
  return [0, 1, 2].map(() => SHAPE_POOL[Math.floor(Math.random() * maxPool)]);
}

function canPlace(board: Array<Array<string | null>>, shape: ShapeDef, r0: number, c0: number): boolean {
  return shape.cells.every(([dr, dc]) => {
    const r = r0 + dr;
    const c = c0 + dc;
    return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === null;
  });
}

function hasValidSpot(board: Array<Array<string | null>>, tray: Array<ShapeDef | null>): boolean {
  for (const s of tray) {
    if (!s) continue;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (canPlace(board, s, r, c)) return true;
      }
    }
  }
  return false;
}

export const BlockPuzzleGame: React.FC<CommonGameProps> = ({
  difficulty,
  isPaused,
  hintSignal,
  restartSignal,
  onScoreChange,
  onMovesChange,
  onTimeLeftChange,
  onGameOver,
}) => {
  const [board, setBoard] = useState<Array<Array<string | null>>>(() =>
    Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null))
  );
  const [tray, setTray] = useState<Array<ShapeDef | null>>(() => drawTray(difficulty));
  const [selectedTray, setSelectedTray] = useState<number>(0);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [hintCell, setHintCell] = useState<[number, number] | null>(null);

  const reset = useCallback(() => {
    setBoard(Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null)));
    setTray(drawTray(difficulty));
    setSelectedTray(0);
    setHoverCell(null);
    setHintCell(null);
    setScore(0);
    setMoves(0);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [difficulty, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, restartSignal, reset]);

  // Hint highlights a valid cell for the currently selected tray shape
  useEffect(() => {
    if (hintSignal === 0) return;
    const shape = tray[selectedTray] || tray.find(Boolean);
    if (!shape) return;
    const idx = tray.indexOf(shape);
    if (idx !== -1) setSelectedTray(idx);
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (canPlace(board, shape, r, c)) {
          setHintCell([r, c]);
          return;
        }
      }
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const placeAt = (r0: number, c0: number) => {
    if (isPaused) return;
    const shape = tray[selectedTray];
    if (!shape) return;
    if (!canPlace(board, shape, r0, c0)) {
      sound.wrong();
      return;
    }

    const next = board.map((row) => [...row]);
    shape.cells.forEach(([dr, dc]) => {
      next[r0 + dr][c0 + dc] = shape.color;
    });

    // Clear full rows and columns
    const fullRows: number[] = [];
    const fullCols: number[] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (next[r].every((c) => c !== null)) fullRows.push(r);
    }
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (next.every((row) => row[c] !== null)) fullCols.push(c);
    }
    fullRows.forEach((r) => next[r].fill(null));
    fullCols.forEach((c) => next.forEach((row) => { row[c] = null; }));

    const cleared = fullRows.length + fullCols.length;
    const gained = shape.cells.length * 10 + (cleared > 0 ? cleared * cleared * 100 : 0);
    const nextScore = score + gained;
    const nextMoves = moves + 1;

    if (cleared > 0) sound.lineClear();
    else sound.pop();

    let nextTray = tray.map((t, i) => (i === selectedTray ? null : t));
    if (nextTray.every((t) => t === null)) {
      nextTray = drawTray(difficulty);
    }

    setBoard(next);
    setTray(nextTray);
    setScore(nextScore);
    setMoves(nextMoves);
    setHintCell(null);
    onScoreChange(nextScore);
    onMovesChange?.(nextMoves);

    const nextValidIdx = nextTray.findIndex((t) => t !== null);
    setSelectedTray(nextValidIdx >= 0 ? nextValidIdx : 0);

    if (!hasValidSpot(next, nextTray)) {
      onGameOver({ score: nextScore, reason: 'No room left for the remaining shapes!' });
    }
  };

  const activeShape = tray[selectedTray];
  const previewOk =
    activeShape && hoverCell ? canPlace(board, activeShape, hoverCell[0], hoverCell[1]) : false;

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-5">
      {/* 8x8 Grid */}
      <div
        onMouseLeave={() => setHoverCell(null)}
        className="w-full max-w-[420px] aspect-square bg-white rounded-[2rem] p-3 border-4 border-amber-200 shadow-[0_12px_0_rgba(234,88,12,0.16)]"
      >
        <div className="grid grid-cols-8 grid-rows-8 gap-1.5 w-full h-full">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const inHover =
                activeShape &&
                hoverCell &&
                activeShape.cells.some(([dr, dc]) => r === hoverCell[0] + dr && c === hoverCell[1] + dc);
              const inHint =
                activeShape &&
                hintCell &&
                activeShape.cells.some(([dr, dc]) => r === hintCell[0] + dr && c === hintCell[1] + dc);

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onMouseEnter={() => setHoverCell([r, c])}
                  onClick={() => placeAt(r, c)}
                  aria-label={`Grid cell ${r + 1}, ${c + 1}`}
                  className={`rounded-lg transition-transform cursor-pointer ${
                    cell
                      ? cell
                      : inHover
                        ? previewOk
                          ? 'bg-emerald-300 scale-95'
                          : 'bg-rose-300 scale-95'
                        : inHint
                          ? 'bg-yellow-300 ring-2 ring-amber-500'
                          : 'bg-sky-50 hover:bg-sky-100 border border-sky-100'
                  }`}
                />
              );
            })
          )}
        </div>
      </div>

      {/* 3-Shape Tray */}
      <div className="w-full max-w-[460px] grid grid-cols-3 gap-3">
        {tray.map((shape, idx) => {
          const isSel = selectedTray === idx && shape !== null;
          if (!shape) {
            return (
              <div
                key={idx}
                className="h-24 rounded-2xl bg-sky-50/70 border-2 border-dashed border-sky-200 flex items-center justify-center text-xs font-bold text-slate-300"
              >
                Placed
              </div>
            );
          }
          const maxR = Math.max(...shape.cells.map(([r]) => r)) + 1;
          const maxC = Math.max(...shape.cells.map(([, c]) => c)) + 1;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                sound.click();
                setSelectedTray(idx);
                setHintCell(null);
              }}
              className={`h-24 rounded-2xl bg-white border-4 flex items-center justify-center p-2 cursor-pointer transition-all ${
                isSel
                  ? 'border-yellow-400 shadow-[0_6px_0_rgba(234,179,8,0.3)] -translate-y-1'
                  : 'border-sky-100 shadow-[0_4px_0_rgba(148,163,184,0.2)] hover:border-sky-300'
              }`}
            >
              <div
                className="grid gap-1"
                style={{
                  gridTemplateRows: `repeat(${maxR}, 18px)`,
                  gridTemplateColumns: `repeat(${maxC}, 18px)`,
                }}
              >
                {Array.from({ length: maxR * maxC }).map((_, i) => {
                  const r = Math.floor(i / maxC);
                  const c = i % maxC;
                  const on = shape.cells.some(([sr, sc]) => sr === r && sc === c);
                  return (
                    <div
                      key={i}
                      className={`rounded-sm ${on ? shape.color : 'bg-transparent'}`}
                    />
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-xs sm:text-sm font-bold text-slate-500 text-center">
        Pick a shape below and tap the board to place it. Fill full rows or columns to blast them!
      </p>
    </div>
  );
};
