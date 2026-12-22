import React, { useCallback, useEffect, useState } from 'react';
import { Eraser, Pencil, Undo2 } from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

// Generate a valid complete 9x9 Sudoku by permuting a canonical solution
const BASE_SOLUTION = [
  [1, 2, 3, 4, 5, 6, 7, 8, 9],
  [4, 5, 6, 7, 8, 9, 1, 2, 3],
  [7, 8, 9, 1, 2, 3, 4, 5, 6],
  [2, 3, 4, 5, 6, 7, 8, 9, 1],
  [5, 6, 7, 8, 9, 1, 2, 3, 4],
  [8, 9, 1, 2, 3, 4, 5, 6, 7],
  [3, 4, 5, 6, 7, 8, 9, 1, 2],
  [6, 7, 8, 9, 1, 2, 3, 4, 5],
  [9, 1, 2, 3, 4, 5, 6, 7, 8],
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateSudoku(difficulty: Difficulty): { puzzle: number[]; solution: number[] } {
  const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const bandOrder = shuffle([0, 1, 2]);
  const stackOrder = shuffle([0, 1, 2]);

  const rows: number[] = [];
  for (const b of bandOrder) {
    for (const r of shuffle([0, 1, 2])) rows.push(b * 3 + r);
  }
  const cols: number[] = [];
  for (const s of stackOrder) {
    for (const c of shuffle([0, 1, 2])) cols.push(s * 3 + c);
  }

  const solution: number[] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      solution.push(digits[BASE_SOLUTION[rows[r]][cols[c]] - 1]);
    }
  }

  const blanks =
    difficulty === 'easy' ? 28 : difficulty === 'medium' ? 40 : difficulty === 'hard' ? 49 : 56;
  const puzzle = [...solution];
  const indices = shuffle(Array.from({ length: 81 }, (_, i) => i));
  for (let i = 0; i < blanks; i++) {
    puzzle[indices[i]] = 0;
  }
  return { puzzle, solution };
}

export const SudokuGame: React.FC<CommonGameProps> = ({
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
  const [solution, setSolution] = useState<number[]>([]);
  const [given, setGiven] = useState<boolean[]>([]);
  const [board, setBoard] = useState<number[]>([]);
  const [notes, setNotes] = useState<number[][]>(() => Array.from({ length: 81 }, () => []));
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [history, setHistory] = useState<Array<{ board: number[]; notes: number[][] }>>([]);
  const [mistakes, setMistakes] = useState(0);
  const [moves, setMoves] = useState(0);

  const startNew = useCallback(() => {
    const { puzzle, solution: sol } = generateSudoku(difficulty);
    setSolution(sol);
    setBoard(puzzle);
    setGiven(puzzle.map((v) => v !== 0));
    setNotes(Array.from({ length: 81 }, () => []));
    setSelected(puzzle.findIndex((v) => v === 0));
    setHistory([]);
    setMistakes(0);
    setMoves(0);
    onMovesChange?.(0);
    onScoreChange(0);
    onTimeLeftChange?.(null);
  }, [difficulty, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    startNew();
  }, [difficulty, level, restartSignal, startNew]);

  const checkWin = useCallback(
    (nextBoard: number[], nextMoves: number, nextMistakes: number) => {
      if (nextBoard.every((v, i) => v === solution[i])) {
        const stars = nextMistakes === 0 ? 3 : nextMistakes <= 3 ? 2 : 1;
        const score = Math.max(200, 1500 - nextMistakes * 80 - nextMoves * 3);
        onScoreChange(score);
        onWin({
          score,
          stars,
          moves: nextMoves,
          levelCompleted: level,
          subtitle: `Solved Sudoku with ${nextMistakes} mistake${nextMistakes === 1 ? '' : 's'}!`,
        });
      }
    },
    [level, onScoreChange, onWin, solution]
  );

  const applyDigit = useCallback(
    (digit: number) => {
      if (isPaused || selected === null || given[selected]) return;
      if (notesMode && digit !== 0) {
        const nextNotes = notes.map((n, i) => {
          if (i !== selected) return n;
          return n.includes(digit) ? n.filter((x) => x !== digit) : [...n, digit].sort();
        });
        setHistory((h) => [...h.slice(-25), { board: [...board], notes: notes.map((n) => [...n]) }]);
        setNotes(nextNotes);
        sound.click();
        return;
      }

      setHistory((h) => [...h.slice(-25), { board: [...board], notes: notes.map((n) => [...n]) }]);
      const nextBoard = [...board];
      nextBoard[selected] = digit;
      const nextNotes = notes.map((n, i) => (i === selected ? [] : n));
      const nextMoves = moves + 1;
      setBoard(nextBoard);
      setNotes(nextNotes);
      setMoves(nextMoves);
      onMovesChange?.(nextMoves);

      if (digit === 0) {
        sound.click();
        return;
      }

      if (digit === solution[selected]) {
        sound.pop();
        const correctCount = nextBoard.filter((v, i) => !given[i] && v === solution[i]).length;
        onScoreChange(correctCount * 20);
        checkWin(nextBoard, nextMoves, mistakes);
      } else {
        sound.wrong();
        setMistakes((m) => m + 1);
      }
    },
    [board, checkWin, given, isPaused, mistakes, moves, notes, notesMode, onMovesChange, onScoreChange, selected, solution]
  );

  // Keyboard numbers + arrows
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPaused || selected === null) return;
      if (e.key >= '1' && e.key <= '9') {
        applyDigit(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        applyDigit(0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + 72) % 81));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + 9) % 81));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + 80) % 81));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelected((s) => (s === null ? 0 : (s + 1) % 81));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [applyDigit, isPaused, selected]);

  // Hint reveals selected empty cell or first empty/wrong cell
  useEffect(() => {
    if (hintSignal === 0 || solution.length === 0) return;
    let target = selected !== null && board[selected] !== solution[selected] ? selected : -1;
    if (target === -1) {
      target = board.findIndex((v, i) => v !== solution[i]);
    }
    if (target === -1) return;
    const nextBoard = [...board];
    nextBoard[target] = solution[target];
    setSelected(target);
    setBoard(nextBoard);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    onMovesChange?.(nextMoves);
    checkWin(nextBoard, nextMoves, mistakes);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(last.board);
    setNotes(last.notes);
    sound.click();
  };

  const selR = selected !== null ? Math.floor(selected / 9) : -1;
  const selC = selected !== null ? selected % 9 : -1;
  const selVal = selected !== null ? board[selected] : 0;

  return (
    <div className="w-full max-w-4xl flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5">
      {/* 9x9 Grid */}
      <div className="w-full max-w-[468px] bg-white rounded-3xl p-2.5 sm:p-3.5 border-4 border-blue-200 shadow-[0_10px_0_rgba(37,99,235,0.16)]">
        <div className="grid grid-cols-9 border-2 border-blue-700 rounded-xl overflow-hidden">
          {board.map((val, idx) => {
            const r = Math.floor(idx / 9);
            const c = idx % 9;
            const isSelected = idx === selected;
            const isPeer =
              selected !== null &&
              (r === selR ||
                c === selC ||
                (Math.floor(r / 3) === Math.floor(selR / 3) &&
                  Math.floor(c / 3) === Math.floor(selC / 3)));
            const isSameVal = selVal !== 0 && val === selVal;
            const isWrong = val !== 0 && val !== solution[idx];
            const isBoxRight = c === 2 || c === 5;
            const isBoxBottom = r === 2 || r === 5;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelected(idx);
                  sound.click();
                }}
                className={`relative aspect-square flex items-center justify-center font-display text-lg sm:text-2xl tabular-nums transition-colors cursor-pointer border-r border-b border-blue-100 ${
                  isBoxRight ? 'border-r-2 border-r-blue-700' : ''
                } ${isBoxBottom ? 'border-b-2 border-b-blue-700' : ''} ${
                  isSelected
                    ? 'bg-yellow-300 text-slate-900'
                    : isWrong
                      ? 'bg-rose-100 text-rose-600'
                      : isSameVal
                        ? 'bg-purple-200 text-purple-900'
                        : isPeer
                          ? 'bg-sky-50'
                          : 'bg-white'
                } ${given[idx] ? 'font-bold text-slate-900' : isWrong ? 'font-bold text-rose-600' : 'font-semibold text-blue-700'}`}
              >
                {val !== 0 ? (
                  val
                ) : notes[idx].length > 0 ? (
                  <div className="grid grid-cols-3 w-full h-full p-0.5 text-[8px] sm:text-[9px] leading-none font-bold text-purple-600 items-center justify-items-center">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <span key={n}>{notes[idx].includes(n) ? n : ''}</span>
                    ))}
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls & Number Pad */}
      <div className="w-full max-w-[468px] lg:w-64 flex flex-col gap-3">
        <div className="flex items-center justify-between bg-white rounded-2xl px-4 py-2.5 border-2 border-sky-200 text-sm font-bold tabular-nums">
          <span className="text-slate-500">Mistakes</span>
          <span className={mistakes > 0 ? 'text-rose-600' : 'text-emerald-600'}>{mistakes}</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="btn-3d py-2.5 rounded-2xl bg-white border-2 border-sky-200 text-slate-700 font-display font-bold text-sm flex items-center justify-center gap-1.5 shadow-[0_3px_0_#BAE6FD] disabled:opacity-45 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
            Undo
          </button>
          <button
            onClick={() => applyDigit(0)}
            className="btn-3d py-2.5 rounded-2xl bg-white border-2 border-sky-200 text-slate-700 font-display font-bold text-sm flex items-center justify-center gap-1.5 shadow-[0_3px_0_#BAE6FD] cursor-pointer"
          >
            <Eraser className="w-4 h-4" />
            Erase
          </button>
          <button
            onClick={() => {
              sound.click();
              setNotesMode((n) => !n);
            }}
            className={`btn-3d py-2.5 rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer ${
              notesMode
                ? 'bg-purple-600 text-white shadow-[0_3px_0_#5B21B6]'
                : 'bg-white border-2 border-sky-200 text-slate-700 shadow-[0_3px_0_#BAE6FD]'
            }`}
          >
            <Pencil className="w-4 h-4" />
            Notes
          </button>
        </div>

        <div className="grid grid-cols-9 lg:grid-cols-3 gap-1.5 sm:gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const done = board.filter((v, i) => v === n && solution[i] === n).length >= 9;
            return (
              <button
                key={n}
                type="button"
                onClick={() => applyDigit(n)}
                disabled={done}
                className={`btn-3d aspect-square rounded-2xl font-display font-bold text-xl sm:text-2xl flex items-center justify-center cursor-pointer transition-opacity ${
                  done
                    ? 'bg-slate-100 text-slate-300 cursor-default'
                    : 'bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-[0_4px_0_#1D4ED8]'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
