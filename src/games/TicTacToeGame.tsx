import React, { useCallback, useEffect, useState } from 'react';
import { Bot, Users } from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

type Cell = 'X' | 'O' | null;

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function findWinner(b: Cell[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return { winner: b[a], line };
    }
  }
  if (b.every((c) => c !== null)) return { winner: 'draw', line: null };
  return { winner: null, line: null };
}

function minimax(b: Cell[], isMax: boolean, depth: number): number {
  const { winner } = findWinner(b);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (winner === 'draw') return 0;

  let best = isMax ? -100 : 100;
  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue;
    b[i] = isMax ? 'O' : 'X';
    const val = minimax(b, !isMax, depth + 1);
    b[i] = null;
    best = isMax ? Math.max(best, val) : Math.min(best, val);
  }
  return best;
}

function bestMoveFor(b: Cell[], player: 'X' | 'O'): number {
  const isMax = player === 'O';
  let bestVal = isMax ? -100 : 100;
  let bestIdx = -1;
  const copy = [...b];
  for (let i = 0; i < 9; i++) {
    if (copy[i] !== null) continue;
    copy[i] = player;
    const val = minimax(copy, !isMax, 0);
    copy[i] = null;
    if ((isMax && val > bestVal) || (!isMax && val < bestVal)) {
      bestVal = val;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function pickAiMove(b: Cell[], d: Difficulty): number {
  const empty = b.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  if (empty.length === 0) return -1;
  const smartChance = d === 'easy' ? 0.2 : d === 'medium' ? 0.55 : d === 'hard' ? 0.85 : 1;
  if (Math.random() < smartChance) {
    return bestMoveFor(b, 'O');
  }
  return empty[Math.floor(Math.random() * empty.length)];
}

export const TicTacToeGame: React.FC<CommonGameProps> = ({
  difficulty,
  isPaused,
  hintSignal,
  restartSignal,
  onScoreChange,
  onMovesChange,
  onTimeLeftChange,
  onWin,
}) => {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [mode, setMode] = useState<'ai' | '2p'>('ai');
  const [tally, setTally] = useState({ x: 0, o: 0, d: 0 });
  const [winLine, setWinLine] = useState<number[] | null>(null);
  const [statusText, setStatusText] = useState('Your turn (X)');
  const [hintIdx, setHintIdx] = useState<number | null>(null);
  const [roundDone, setRoundDone] = useState(false);

  const resetBoard = useCallback(() => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setWinLine(null);
    setHintIdx(null);
    setRoundDone(false);
    setStatusText(mode === 'ai' ? 'Your turn (X)' : 'Player X turn');
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [mode, onMovesChange, onTimeLeftChange]);

  useEffect(() => {
    resetBoard();
  }, [difficulty, restartSignal, mode, resetBoard]);

  const finishRound = useCallback(
    (winner: 'X' | 'O' | 'draw', line: number[] | null, movesCount: number) => {
      setWinLine(line);
      setRoundDone(true);
      if (winner === 'X') {
        const newX = tally.x + 1;
        setTally((t) => ({ ...t, x: newX }));
        setStatusText(mode === 'ai' ? 'You win!' : 'Player X wins!');
        const score =
          newX * (difficulty === 'expert' ? 500 : difficulty === 'hard' ? 350 : difficulty === 'medium' ? 250 : 150);
        onScoreChange(score);
        onWin({
          score,
          stars: difficulty === 'expert' || difficulty === 'hard' ? 3 : 2,
          moves: movesCount,
          subtitle: mode === 'ai' ? `You beat the ${difficulty} bot!` : 'Player X wins the match!',
        });
      } else if (winner === 'O') {
        setTally((t) => ({ ...t, o: t.o + 1 }));
        setStatusText(mode === 'ai' ? 'Bot wins! Try again.' : 'Player O wins!');
        sound.gameOver();
        if (mode === '2p') {
          onWin({
            score: 200,
            stars: 2,
            moves: movesCount,
            subtitle: 'Player O wins the match!',
          });
        }
      } else {
        setTally((t) => ({ ...t, d: t.d + 1 }));
        setStatusText('It’s a draw!');
        sound.pop();
      }
    },
    [difficulty, mode, onScoreChange, onWin, tally.x]
  );

  // Bot turn
  useEffect(() => {
    if (isPaused || roundDone || mode !== 'ai' || turn !== 'O') return;
    setStatusText('Bot is thinking...');
    const timer = window.setTimeout(() => {
      const idx = pickAiMove(board, difficulty);
      if (idx === -1) return;
      const next = [...board];
      next[idx] = 'O';
      setBoard(next);
      sound.pop();
      const movesCount = next.filter(Boolean).length;
      onMovesChange?.(movesCount);
      const res = findWinner(next);
      if (res.winner) {
        finishRound(res.winner, res.line, movesCount);
      } else {
        setTurn('X');
        setStatusText('Your turn (X)');
      }
    }, 520);
    return () => window.clearTimeout(timer);
  }, [board, difficulty, finishRound, isPaused, mode, onMovesChange, roundDone, turn]);

  // Hint highlights best square for current player
  useEffect(() => {
    if (hintSignal === 0 || roundDone) return;
    if (mode === 'ai' && turn === 'O') return;
    const idx = bestMoveFor(board, turn);
    setHintIdx(idx >= 0 ? idx : null);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTap = (idx: number) => {
    if (isPaused || roundDone || board[idx] !== null) return;
    if (mode === 'ai' && turn !== 'X') return;
    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    setHintIdx(null);
    sound.pop();
    const movesCount = next.filter(Boolean).length;
    onMovesChange?.(movesCount);

    const res = findWinner(next);
    if (res.winner) {
      finishRound(res.winner, res.line, movesCount);
      return;
    }
    const nextTurn = turn === 'X' ? 'O' : 'X';
    setTurn(nextTurn);
    setStatusText(mode === '2p' ? `Player ${nextTurn} turn` : 'Bot is thinking...');
  };

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-4">
      {/* Mode Switch */}
      <div className="inline-flex items-center gap-1 p-1 bg-white rounded-2xl border-2 border-orange-200 shadow-sm">
        <button
          onClick={() => { sound.click(); setMode('ai'); }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-display font-bold text-sm cursor-pointer ${
            mode === 'ai' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-sky-50'
          }`}
        >
          <Bot className="w-4 h-4" />
          Vs Bot
        </button>
        <button
          onClick={() => { sound.click(); setMode('2p'); }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-display font-bold text-sm cursor-pointer ${
            mode === '2p' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:bg-purple-50'
          }`}
        >
          <Users className="w-4 h-4" />
          2 Players
        </button>
      </div>

      {/* Match Score */}
      <div className="w-full grid grid-cols-3 gap-2.5 text-center tabular-nums">
        <div className="bg-white rounded-2xl py-2.5 border-2 border-blue-200">
          <div className="text-xs font-bold text-slate-500">X Wins</div>
          <div className="font-display text-2xl font-bold text-blue-600">{tally.x}</div>
        </div>
        <div className="bg-white rounded-2xl py-2.5 border-2 border-amber-200">
          <div className="text-xs font-bold text-slate-500">Draws</div>
          <div className="font-display text-2xl font-bold text-amber-600">{tally.d}</div>
        </div>
        <div className="bg-white rounded-2xl py-2.5 border-2 border-purple-200">
          <div className="text-xs font-bold text-slate-500">{mode === 'ai' ? 'Bot Wins' : 'O Wins'}</div>
          <div className="font-display text-2xl font-bold text-purple-600">{tally.o}</div>
        </div>
      </div>

      {/* Status */}
      <div className="font-display text-xl font-bold text-slate-800">{statusText}</div>

      {/* 3x3 Grid */}
      <div className="w-full aspect-square max-w-[380px] bg-white rounded-[2rem] p-4 border-4 border-orange-200 shadow-[0_12px_0_rgba(234,88,12,0.18)]">
        <div className="grid grid-cols-3 grid-rows-3 gap-3 w-full h-full">
          {board.map((cell, idx) => {
            const isWin = winLine?.includes(idx);
            const isHint = idx === hintIdx && cell === null;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleTap(idx)}
                className={`btn-3d rounded-2xl flex items-center justify-center font-display text-5xl sm:text-6xl font-bold cursor-pointer transition-colors ${
                  isWin
                    ? 'bg-yellow-300 shadow-[0_5px_0_#D97706]'
                    : isHint
                      ? 'bg-yellow-100 ring-4 ring-yellow-400 shadow-[0_5px_0_#FDE047]'
                      : 'bg-sky-50 hover:bg-sky-100 shadow-[0_5px_0_#CBD5E1]'
                } ${cell === 'X' ? 'text-blue-600' : 'text-purple-600'}`}
              >
                <span className={cell ? 'animate-pop-in' : ''}>{cell || ''}</span>
              </button>
            );
          })}
        </div>
      </div>

      {roundDone && (
        <button
          onClick={() => {
            sound.click();
            resetBoard();
          }}
          className="btn-3d px-6 py-3 rounded-2xl bg-orange-500 text-white font-display font-bold text-base shadow-[0_4px_0_#C2410C] cursor-pointer"
        >
          Play Next Round
        </button>
      )}
    </div>
  );
};
