import React, { useCallback, useEffect, useState } from 'react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const THEMES = [
  { name: 'Animals', words: ['LION', 'TIGER', 'PANDA', 'ZEBRA', 'OTTER', 'KOALA', 'WHALE', 'FROG', 'DUCK', 'BEAR'] },
  { name: 'Space', words: ['STAR', 'MOON', 'MARS', 'COMET', 'ORBIT', 'SOLAR', 'VENUS', 'EARTH', 'NOVA', 'RING'] },
  { name: 'Fruits', words: ['APPLE', 'MANGO', 'GRAPE', 'LEMON', 'PEACH', 'BERRY', 'PLUM', 'PEAR', 'KIWI', 'LIME'] },
  { name: 'Fun World', words: ['PLAY', 'SMILE', 'HAPPY', 'GAMES', 'PRIZE', 'MAGIC', 'CLOUD', 'DREAM', 'SPARK', 'JOY'] },
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

interface PlacedWord {
  word: string;
  cells: Array<[number, number]>;
  color: string;
}

const FOUND_COLORS = [
  'bg-yellow-300 text-slate-900',
  'bg-sky-300 text-slate-900',
  'bg-purple-300 text-slate-900',
  'bg-orange-300 text-slate-900',
  'bg-emerald-300 text-slate-900',
  'bg-pink-300 text-slate-900',
];

function configFor(d: Difficulty): { size: number; count: number; diag: boolean } {
  if (d === 'easy') return { size: 7, count: 4, diag: false };
  if (d === 'medium') return { size: 8, count: 6, diag: false };
  if (d === 'hard') return { size: 9, count: 7, diag: true };
  return { size: 10, count: 8, diag: true };
}

function buildGrid(size: number, words: string[], allowDiag: boolean): { grid: string[][]; placed: PlacedWord[] } {
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placed: PlacedWord[] = [];
  const dirs: Array<[number, number]> = allowDiag
    ? [[0, 1], [1, 0], [1, 1], [1, -1]]
    : [[0, 1], [1, 0]];

  for (let wi = 0; wi < words.length; wi++) {
    const word = words[wi].slice(0, size);
    let ok = false;
    for (let attempt = 0; attempt < 80 && !ok; attempt++) {
      const [dr, dc] = dirs[Math.floor(Math.random() * dirs.length)];
      const r0 = Math.floor(Math.random() * size);
      const c0 = Math.floor(Math.random() * size);
      const endR = r0 + dr * (word.length - 1);
      const endC = c0 + dc * (word.length - 1);
      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

      let fits = true;
      const cells: Array<[number, number]> = [];
      for (let i = 0; i < word.length; i++) {
        const r = r0 + dr * i;
        const c = c0 + dc * i;
        if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
          fits = false;
          break;
        }
        cells.push([r, c]);
      }
      if (!fits) continue;
      cells.forEach(([r, c], i) => {
        grid[r][c] = word[i];
      });
      placed.push({ word, cells, color: FOUND_COLORS[wi % FOUND_COLORS.length] });
      ok = true;
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === '') grid[r][c] = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
  }
  return { grid, placed };
}

function cellsBetween(a: [number, number], b: [number, number]): Array<[number, number]> | null {
  const dr = b[0] - a[0];
  const dc = b[1] - a[1];
  const absR = Math.abs(dr);
  const absC = Math.abs(dc);
  if (absR === 0 && absC === 0) return [a];
  if (absR !== 0 && absC !== 0 && absR !== absC) return null;
  const steps = Math.max(absR, absC);
  const sr = dr === 0 ? 0 : dr / absR;
  const sc = dc === 0 ? 0 : dc / absC;
  const out: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) out.push([a[0] + sr * i, a[1] + sc * i]);
  return out;
}

export const WordSearchGame: React.FC<CommonGameProps> = ({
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
  const cfg = configFor(difficulty);
  const theme = THEMES[(level - 1) % THEMES.length];
  const [grid, setGrid] = useState<string[][]>([]);
  const [placed, setPlaced] = useState<PlacedWord[]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [startCell, setStartCell] = useState<[number, number] | null>(null);
  const [previewCells, setPreviewCells] = useState<Array<[number, number]>>([]);
  const [hintCell, setHintCell] = useState<string | null>(null);
  const [hintMsg, setHintMsg] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);

  const reset = useCallback(() => {
    const words = theme.words.slice(0, cfg.count);
    const built = buildGrid(cfg.size, words, cfg.diag);
    setGrid(built.grid);
    setPlaced(built.placed);
    setFoundWords([]);
    setStartCell(null);
    setPreviewCells([]);
    setHintCell(null);
    setHintMsg(null);
    setMoves(0);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [cfg.count, cfg.diag, cfg.size, onMovesChange, onScoreChange, onTimeLeftChange, theme.words]);

  useEffect(() => {
    reset();
  }, [difficulty, level, restartSignal, reset]);

  // Progressive hint reveals first letter & direction of an unfound word
  useEffect(() => {
    if (hintSignal === 0) return;
    const target = placed.find((w) => !foundWords.includes(w.word));
    if (!target) return;
    const [r0, c0] = target.cells[0];
    const [r1, c1] = target.cells[1] || [r0, c0];
    const dirName = r0 === r1 ? 'Across' : c0 === c1 ? 'Down' : 'Diagonal';
    setHintCell(`${r0}-${c0}`);
    setHintMsg(`Look for "${target.word}" starting at row ${r0 + 1}, col ${c0 + 1} (${dirName})`);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const commitSelection = (cells: Array<[number, number]>) => {
    if (cells.length < 2) return;
    const str = cells.map(([r, c]) => grid[r][c]).join('');
    const rev = str.split('').reverse().join('');
    const match = placed.find((p) => !foundWords.includes(p.word) && (p.word === str || p.word === rev));
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    onMovesChange?.(nextMoves);

    if (match) {
      sound.match();
      const nextFound = [...foundWords, match.word];
      setFoundWords(nextFound);
      setHintCell(null);
      setHintMsg(null);
      onScoreChange(nextFound.length * 150);

      if (nextFound.length === placed.length) {
        const finalScore = placed.length * 200 + Math.max(100, 400 - nextMoves * 10);
        onScoreChange(finalScore);
        onWin({
          score: finalScore,
          stars: nextMoves <= placed.length + 3 ? 3 : 2,
          moves: nextMoves,
          levelCompleted: level,
          subtitle: `Found all ${placed.length} ${theme.name} words!`,
        });
      }
    } else {
      sound.wrong();
    }
  };

  const handleCellDown = (r: number, c: number) => {
    if (isPaused) return;
    if (startCell && !(startCell[0] === r && startCell[1] === c)) {
      const line = cellsBetween(startCell, [r, c]);
      if (line && line.length >= 2) {
        commitSelection(line);
        setStartCell(null);
        setPreviewCells([]);
        return;
      }
    }
    sound.click();
    setStartCell([r, c]);
    setPreviewCells([[r, c]]);
  };

  const handleCellEnter = (r: number, c: number) => {
    if (!startCell) return;
    const line = cellsBetween(startCell, [r, c]);
    if (line) setPreviewCells(line);
  };

  const handlePointerUp = () => {
    if (previewCells.length >= 2) {
      commitSelection(previewCells);
      setStartCell(null);
      setPreviewCells([]);
    }
  };

  const cellHighlight = (r: number, c: number): string => {
    if (previewCells.some(([pr, pc]) => pr === r && pc === c)) {
      return 'bg-yellow-400 text-slate-900 scale-105 shadow-sm';
    }
    for (const pw of placed) {
      if (foundWords.includes(pw.word) && pw.cells.some(([pr, pc]) => pr === r && pc === c)) {
        return pw.color;
      }
    }
    if (hintCell === `${r}-${c}`) {
      return 'bg-orange-300 text-slate-900 ring-4 ring-orange-500';
    }
    return 'bg-sky-50 text-slate-800 hover:bg-sky-100';
  };

  return (
    <div className="w-full max-w-4xl flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5">
      {/* Letter Grid */}
      <div
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          setStartCell(null);
          setPreviewCells([]);
        }}
        className="w-full max-w-[480px] bg-white rounded-[2rem] p-3 border-4 border-cyan-200 shadow-[0_10px_0_rgba(14,165,233,0.16)] select-none touch-none"
      >
        <div
          className="grid gap-1 sm:gap-1.5"
          style={{ gridTemplateColumns: `repeat(${cfg.size}, minmax(0, 1fr))` }}
        >
          {grid.map((row, r) =>
            row.map((letter, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                onPointerDown={() => handleCellDown(r, c)}
                onPointerEnter={() => handleCellEnter(r, c)}
                className={`aspect-square rounded-xl font-display font-bold text-base sm:text-xl flex items-center justify-center transition-all cursor-pointer ${cellHighlight(
                  r,
                  c
                )}`}
              >
                {letter}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Word List */}
      <div className="w-full max-w-[480px] lg:w-64 bg-white rounded-3xl p-5 border-4 border-sky-200 shadow-[0_8px_0_rgba(14,165,233,0.14)]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-xl font-bold text-cyan-700">{theme.name}</h3>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            {foundWords.length}/{placed.length}
          </span>
        </div>

        <ul className="grid grid-cols-2 lg:grid-cols-1 gap-2">
          {placed.map((p) => {
            const done = foundWords.includes(p.word);
            return (
              <li
                key={p.word}
                className={`px-3 py-2 rounded-xl font-display font-bold text-base tracking-wide transition-all ${
                  done
                    ? 'bg-emerald-100 text-emerald-700 line-through opacity-75'
                    : 'bg-sky-50 text-slate-800'
                }`}
              >
                {p.word}
              </li>
            );
          })}
        </ul>

        {hintMsg && (
          <p className="mt-4 text-xs font-bold text-orange-700 bg-orange-50 rounded-xl p-2.5 border border-orange-200">
            {hintMsg}
          </p>
        )}
      </div>
    </div>
  );
};
