import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Undo2 } from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const CAPACITY = 4;

const BALL_STYLES = [
  { id: 'blue', style: 'radial-gradient(circle at 32% 30%, #BAE6FD 0%, #2563EB 55%, #1E3A8A 100%)' },
  { id: 'purple', style: 'radial-gradient(circle at 32% 30%, #F5D0FE 0%, #9333EA 55%, #581C87 100%)' },
  { id: 'yellow', style: 'radial-gradient(circle at 32% 30%, #FEF9C3 0%, #FACC15 55%, #A16207 100%)' },
  { id: 'orange', style: 'radial-gradient(circle at 32% 30%, #FED7AA 0%, #F97316 55%, #9A3412 100%)' },
  { id: 'pink', style: 'radial-gradient(circle at 32% 30%, #FBCFE8 0%, #EC4899 55%, #9D174D 100%)' },
  { id: 'green', style: 'radial-gradient(circle at 32% 30%, #BBF7D0 0%, #22C55E 55%, #14532D 100%)' },
  { id: 'cyan', style: 'radial-gradient(circle at 32% 30%, #CFFAFE 0%, #06B6D4 55%, #155E75 100%)' },
];

type Tube = string[];

function isSolved(t: Tube): boolean {
  return t.length === 0 || (t.length === CAPACITY && t.every((b) => b === t[0]));
}

function makeTubes(d: Difficulty): { tubes: Tube[]; colorCount: number } {
  const colorCount = d === 'easy' ? 3 : d === 'medium' ? 4 : d === 'hard' ? 5 : 7;
  const palette = BALL_STYLES.slice(0, colorCount).map((b) => b.id);
  const all: string[] = [];
  palette.forEach((id) => {
    for (let i = 0; i < CAPACITY; i++) all.push(id);
  });
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const tubes: Tube[] = [];
  for (let i = 0; i < colorCount; i++) {
    tubes.push(all.slice(i * CAPACITY, (i + 1) * CAPACITY));
  }
  tubes.push([], []);
  return { tubes, colorCount };
}

export const ColorBallSortGame: React.FC<CommonGameProps> = ({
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
  const [tubes, setTubes] = useState<Tube[]>([]);
  const [colorCount, setColorCount] = useState(3);
  const [selected, setSelected] = useState<number | null>(null);
  const [history, setHistory] = useState<Tube[][]>([]);
  const [moves, setMoves] = useState(0);
  const [extraAdded, setExtraAdded] = useState(false);
  const [hintTarget, setHintTarget] = useState<number | null>(null);

  const reset = useCallback(() => {
    const res = makeTubes(difficulty);
    setTubes(res.tubes);
    setColorCount(res.colorCount);
    setSelected(null);
    setHistory([]);
    setMoves(0);
    setExtraAdded(false);
    setHintTarget(null);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [difficulty, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, level, restartSignal, reset]);

  useEffect(() => {
    if (hintSignal === 0 || tubes.length === 0) return;
    for (let i = 0; i < tubes.length; i++) {
      if (tubes[i].length === 0 || isSolved(tubes[i])) continue;
      const top = tubes[i][tubes[i].length - 1];
      for (let j = 0; j < tubes.length; j++) {
        if (i === j || tubes[j].length >= CAPACITY) continue;
        if (tubes[j].length > 0 && tubes[j][tubes[j].length - 1] === top) {
          setSelected(i);
          setHintTarget(j);
          return;
        }
      }
      const empty = tubes.findIndex((t, j) => j !== i && t.length === 0);
      if (empty >= 0 && !tubes[i].every((b) => b === top)) {
        setSelected(i);
        setHintTarget(empty);
        return;
      }
    }
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const tapTube = (idx: number) => {
    if (isPaused) return;
    setHintTarget(null);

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

    const from = tubes[selected];
    const to = tubes[idx];
    const ball = from[from.length - 1];
    const allowed = to.length < CAPACITY && (to.length === 0 || to[to.length - 1] === ball);
    if (!allowed) {
      if (to.length > 0) {
        sound.click();
        setSelected(idx);
      } else {
        sound.wrong();
      }
      return;
    }

    const next = tubes.map((t, i) => {
      if (i === selected) return t.slice(0, -1);
      if (i === idx) return [...t, ball];
      return t;
    });
    sound.pop();
    setHistory((h) => [...h.slice(-30), tubes]);
    setTubes(next);
    setSelected(null);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    onMovesChange?.(nextMoves);

    const solvedCount = next.filter((t) => t.length === CAPACITY && t.every((b) => b === t[0])).length;
    onScoreChange(solvedCount * 160);

    if (next.every(isSolved)) {
      const score = Math.max(250, colorCount * 240 + 400 - nextMoves * 5);
      const stars = nextMoves <= colorCount * 8 ? 3 : nextMoves <= colorCount * 12 ? 2 : 1;
      onScoreChange(score);
      onWin({
        score,
        stars,
        moves: nextMoves,
        levelCompleted: level,
        subtitle: `Sorted all ${colorCount} colors in ${nextMoves} moves!`,
      });
    }
  };

  return (
    <div className="w-full max-w-3xl flex flex-col items-center gap-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => {
            if (history.length === 0) return;
            setTubes(history[history.length - 1]);
            setHistory((h) => h.slice(0, -1));
            setSelected(null);
            sound.click();
          }}
          disabled={history.length === 0}
          className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white border-2 border-purple-200 text-purple-700 font-display font-bold text-sm shadow-[0_3px_0_#DDD6FE] disabled:opacity-45 cursor-pointer"
        >
          <Undo2 className="w-4 h-4" />
          Undo
        </button>
        <button
          onClick={() => {
            if (extraAdded) return;
            setTubes((prev) => [...prev, []]);
            setExtraAdded(true);
            sound.pop();
          }}
          disabled={extraAdded}
          className="btn-3d inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-fuchsia-600 text-white font-display font-bold text-sm shadow-[0_3px_0_#86198F] disabled:opacity-45 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {extraAdded ? 'Tube Added' : 'Extra Tube'}
        </button>
      </div>

      <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-6 px-5 pt-14 pb-6 bg-white/80 rounded-[2.5rem] border-4 border-purple-200 shadow-[0_12px_0_rgba(147,51,234,0.14)]">
        {tubes.map((tube, idx) => {
          const isSel = selected === idx;
          const isHintDest = hintTarget === idx;
          const complete = tube.length === CAPACITY && tube.every((b) => b === tube[0]);

          return (
            <button
              key={idx}
              type="button"
              onClick={() => tapTube(idx)}
              aria-label={`Ball tube ${idx + 1}`}
              className={`relative w-14 sm:w-16 h-48 sm:h-52 rounded-b-full rounded-t-xl border-4 p-1.5 flex flex-col-reverse items-center justify-start gap-1.5 transition-all cursor-pointer ${
                isHintDest
                  ? 'border-emerald-400 bg-emerald-50 ring-4 ring-emerald-200'
                  : complete
                    ? 'border-emerald-400 bg-emerald-50/70'
                    : isSel
                      ? 'border-yellow-400 bg-yellow-50/60'
                      : 'border-white bg-purple-50/65 shadow-[0_8px_0_rgba(148,163,184,0.3)] hover:bg-white'
              }`}
            >
              {tube.map((ballId, bi) => {
                const isTopSelected = isSel && bi === tube.length - 1;
                const ball = BALL_STYLES.find((b) => b.id === ballId) || BALL_STYLES[0];
                return (
                  <div
                    key={bi}
                    style={{
                      background: ball.style,
                      transform: isTopSelected ? 'translateY(-44px) scale(1.06)' : undefined,
                    }}
                    className="w-10 h-10 sm:w-11 sm:h-11 rounded-full shrink-0 transition-transform duration-200 shadow-md"
                  />
                );
              })}
            </button>
          );
        })}
      </div>
    </div>
  );
};
