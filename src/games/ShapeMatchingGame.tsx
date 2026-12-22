import React, { useCallback, useEffect, useState } from 'react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

interface ShapeDef {
  id: string;
  name: string;
  color: string;
  draw: (fill: string, stroke: string) => React.ReactNode;
}

const SHAPES: ShapeDef[] = [
  { id: 'circle', name: 'Circle', color: '#3B82F6', draw: (f, s) => <circle cx="50" cy="50" r="36" fill={f} stroke={s} strokeWidth="6" /> },
  { id: 'triangle', name: 'Triangle', color: '#A855F7', draw: (f, s) => <polygon points="50,12 88,82 12,82" fill={f} stroke={s} strokeWidth="6" strokeLinejoin="round" /> },
  { id: 'square', name: 'Square', color: '#FACC15', draw: (f, s) => <rect x="16" y="16" width="68" height="68" rx="10" fill={f} stroke={s} strokeWidth="6" /> },
  { id: 'star', name: 'Star', color: '#F97316', draw: (f, s) => <polygon points="50,10 61,35 88,38 68,57 74,84 50,70 26,84 32,57 12,38 39,35" fill={f} stroke={s} strokeWidth="5" strokeLinejoin="round" /> },
  { id: 'heart', name: 'Heart', color: '#EC4899', draw: (f, s) => <path d="M50 84 C14 58 10 26 32 18 C43 14 50 24 50 28 C50 24 57 14 68 18 C90 26 86 58 50 84 Z" fill={f} stroke={s} strokeWidth="5" strokeLinejoin="round" /> },
  { id: 'diamond', name: 'Diamond', color: '#06B6D4', draw: (f, s) => <polygon points="50,10 86,50 50,90 14,50" fill={f} stroke={s} strokeWidth="6" strokeLinejoin="round" /> },
  { id: 'hexagon', name: 'Hexagon', color: '#22C55E', draw: (f, s) => <polygon points="50,10 85,30 85,70 50,90 15,70 15,30" fill={f} stroke={s} strokeWidth="6" strokeLinejoin="round" /> },
  { id: 'cross', name: 'Plus', color: '#EF4444', draw: (f, s) => <path d="M36 14 H64 V36 H86 V64 H64 V86 H36 V64 H14 V36 H36 Z" fill={f} stroke={s} strokeWidth="5" strokeLinejoin="round" /> },
  { id: 'pentagon', name: 'Pentagon', color: '#8B5CF6', draw: (f, s) => <polygon points="50,10 88,38 74,84 26,84 12,38" fill={f} stroke={s} strokeWidth="6" strokeLinejoin="round" /> },
  { id: 'arrow', name: 'Arrow', color: '#0EA5E9', draw: (f, s) => <path d="M14 38 H54 V18 L88 50 L54 82 V62 H14 Z" fill={f} stroke={s} strokeWidth="5" strokeLinejoin="round" /> },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function countFor(d: Difficulty): { count: number; time: number } {
  if (d === 'easy') return { count: 4, time: 60 };
  if (d === 'medium') return { count: 6, time: 75 };
  if (d === 'hard') return { count: 8, time: 90 };
  return { count: 10, time: 100 };
}

export const ShapeMatchingGame: React.FC<CommonGameProps> = ({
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
  const cfg = countFor(difficulty);
  const [targets, setTargets] = useState<ShapeDef[]>([]);
  const [tray, setTray] = useState<ShapeDef[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [hintId, setHintId] = useState<string | null>(null);
  const [moves, setMoves] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeft, setTimeLeft] = useState(cfg.time);

  const reset = useCallback(() => {
    const chosen = shuffle(SHAPES).slice(0, cfg.count);
    setTargets(chosen);
    setTray(shuffle(chosen));
    setMatched([]);
    setSelectedId(null);
    setShakeId(null);
    setHintId(null);
    setMoves(0);
    setMistakes(0);
    setTimeLeft(cfg.time);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(cfg.time);
  }, [cfg.count, cfg.time, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, level, restartSignal, reset]);

  const matchedCountRef = React.useRef(0);
  useEffect(() => {
    matchedCountRef.current = matched.length;
  }, [matched.length]);

  useEffect(() => {
    if (isPaused) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) return 0;
        const next = Math.max(0, prev - 1);
        onTimeLeftChange?.(next);
        if (next === 0) {
          onGameOver({ score: matchedCountRef.current * 100, reason: 'Time ran out! Try matching faster.' });
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPaused, onGameOver, onTimeLeftChange]);

  useEffect(() => {
    if (hintSignal === 0) return;
    const nextUnmatched = targets.find((s) => !matched.includes(s.id));
    if (!nextUnmatched) return;
    setSelectedId(nextUnmatched.id);
    setHintId(nextUnmatched.id);
    window.setTimeout(() => setHintId(null), 1600);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const attemptMatch = (targetId: string) => {
    if (isPaused || !selectedId || matched.includes(targetId)) return;
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    onMovesChange?.(nextMoves);

    if (selectedId === targetId) {
      sound.match();
      const nextMatched = [...matched, targetId];
      setMatched(nextMatched);
      setSelectedId(null);
      setHintId(null);
      onScoreChange(nextMatched.length * 120);

      if (nextMatched.length === targets.length) {
        const score = Math.max(200, targets.length * 150 + timeLeft * 10 - mistakes * 40);
        const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
        onScoreChange(score);
        onWin({
          score,
          stars,
          moves: nextMoves,
          levelCompleted: level,
          subtitle: `Matched all ${targets.length} cartoon shapes!`,
        });
      }
    } else {
      sound.wrong();
      setMistakes((m) => m + 1);
      setShakeId(targetId);
      window.setTimeout(() => setShakeId(null), 350);
    }
  };

  return (
    <div className="w-full max-w-3xl flex flex-col items-center gap-6">
      {/* Silhouette Targets */}
      <div className="w-full bg-white rounded-[2rem] p-5 border-4 border-pink-200 shadow-[0_10px_0_rgba(236,72,153,0.14)]">
        <div className="text-center font-display text-lg font-bold text-slate-700 mb-4">
          Match to the shadows ({matched.length}/{targets.length})
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {targets.map((shape) => {
            const isDone = matched.includes(shape.id);
            const isHint = hintId === shape.id;
            const isShake = shakeId === shape.id;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => attemptMatch(shape.id)}
                className={`aspect-square rounded-2xl p-3 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer border-4 border-dashed ${
                  isDone
                    ? 'bg-emerald-50 border-emerald-300'
                    : isHint
                      ? 'bg-yellow-50 border-yellow-400 scale-105'
                      : 'bg-sky-50 border-sky-200 hover:border-purple-300'
                } ${isShake ? 'animate-shake border-rose-400 bg-rose-50' : ''}`}
              >
                <svg viewBox="0 0 100 100" className="w-16 h-16 sm:w-20 sm:h-20">
                  {isDone ? shape.draw(shape.color, '#FFFFFF') : shape.draw('#CBD5E1', '#94A3B8')}
                </svg>
                <span className={`text-xs font-bold ${isDone ? 'text-emerald-700' : 'text-slate-400'}`}>
                  {shape.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Colorful Shape Tray */}
      <div className="w-full flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        {tray
          .filter((s) => !matched.includes(s.id))
          .map((shape) => {
            const isSel = selectedId === shape.id;
            return (
              <button
                key={`tray-${shape.id}`}
                type="button"
                onClick={() => {
                  sound.click();
                  setSelectedId(shape.id);
                }}
                className={`btn-3d w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-white p-2.5 flex items-center justify-center border-4 cursor-pointer ${
                  isSel
                    ? 'border-yellow-400 shadow-[0_8px_0_rgba(234,179,8,0.38)] -translate-y-2'
                    : 'border-sky-100 shadow-[0_6px_0_rgba(148,163,184,0.28)]'
                }`}
              >
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {shape.draw(shape.color, '#FFFFFF')}
                </svg>
              </button>
            );
          })}
      </div>

      <p className="text-xs sm:text-sm font-bold text-slate-500 text-center">
        Tap a bright shape below, then tap its matching shadow above!
      </p>
    </div>
  );
};
