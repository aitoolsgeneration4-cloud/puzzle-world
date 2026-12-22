import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Apple,
  Bird,
  Cake,
  Cherry,
  CloudSun,
  Crown,
  Diamond,
  Fish,
  Flower2,
  Heart,
  IceCream2,
  Music,
  Rocket,
  Smile,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const CARD_ICONS = [
  { id: 'star', Icon: Star, bg: 'from-yellow-300 to-amber-500', fg: 'text-amber-900' },
  { id: 'heart', Icon: Heart, bg: 'from-rose-400 to-pink-600', fg: 'text-white' },
  { id: 'rocket', Icon: Rocket, bg: 'from-blue-400 to-indigo-600', fg: 'text-white' },
  { id: 'crown', Icon: Crown, bg: 'from-amber-400 to-orange-500', fg: 'text-white' },
  { id: 'flower', Icon: Flower2, bg: 'from-fuchsia-400 to-purple-600', fg: 'text-white' },
  { id: 'fish', Icon: Fish, bg: 'from-sky-400 to-cyan-600', fg: 'text-white' },
  { id: 'cherry', Icon: Cherry, bg: 'from-red-400 to-rose-600', fg: 'text-white' },
  { id: 'sun', Icon: Sun, bg: 'from-yellow-300 to-orange-400', fg: 'text-amber-900' },
  { id: 'music', Icon: Music, bg: 'from-violet-400 to-purple-600', fg: 'text-white' },
  { id: 'cake', Icon: Cake, bg: 'from-pink-400 to-rose-500', fg: 'text-white' },
  { id: 'bird', Icon: Bird, bg: 'from-cyan-400 to-blue-500', fg: 'text-white' },
  { id: 'diamond', Icon: Diamond, bg: 'from-indigo-400 to-blue-600', fg: 'text-white' },
  { id: 'apple', Icon: Apple, bg: 'from-emerald-400 to-green-600', fg: 'text-white' },
  { id: 'ice', Icon: IceCream2, bg: 'from-orange-300 to-pink-500', fg: 'text-white' },
  { id: 'cloud', Icon: CloudSun, bg: 'from-sky-300 to-blue-500', fg: 'text-white' },
  { id: 'smile', Icon: Smile, bg: 'from-yellow-300 to-amber-400', fg: 'text-slate-900' },
  { id: 'anchor', Icon: Anchor, bg: 'from-blue-500 to-slate-700', fg: 'text-white' },
  { id: 'spark', Icon: Sparkles, bg: 'from-purple-400 to-pink-500', fg: 'text-white' },
];

interface CardItem {
  uid: number;
  iconId: string;
  flipped: boolean;
  matched: boolean;
}

function pairCountFor(d: Difficulty): { pairs: number; cols: number; time: number } {
  if (d === 'easy') return { pairs: 6, cols: 4, time: 90 };
  if (d === 'medium') return { pairs: 8, cols: 4, time: 110 };
  if (d === 'hard') return { pairs: 10, cols: 5, time: 120 };
  return { pairs: 12, cols: 6, time: 135 };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const MemoryMatchGame: React.FC<CommonGameProps> = ({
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
  const cfg = pairCountFor(difficulty);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(cfg.time);
  const [hintIds, setHintIds] = useState<number[]>([]);
  const lockTimer = useRef<number | null>(null);

  const reset = useCallback(() => {
    if (lockTimer.current) window.clearTimeout(lockTimer.current);
    const chosen = shuffle(CARD_ICONS).slice(0, cfg.pairs);
    const deck = shuffle(
      chosen.flatMap((c, idx) => [
        { uid: idx * 2, iconId: c.id, flipped: false, matched: false },
        { uid: idx * 2 + 1, iconId: c.id, flipped: false, matched: false },
      ])
    );
    setCards(deck);
    setPicked([]);
    setLocked(false);
    setMoves(0);
    setScore(0);
    setStreak(0);
    setHintIds([]);
    setTimeLeft(cfg.time);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(cfg.time);
  }, [cfg.pairs, cfg.time, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
    return () => {
      if (lockTimer.current) window.clearTimeout(lockTimer.current);
    };
  }, [difficulty, level, restartSignal, reset]);

  const scoreRef = useRef(0);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    if (isPaused) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) return 0;
        const next = Math.max(0, prev - 1);
        onTimeLeftChange?.(next);
        if (next === 0) {
          onGameOver({ score: scoreRef.current, reason: 'Time ran out! Try matching a little faster.' });
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPaused, onGameOver, onTimeLeftChange]);

  // Hint briefly highlights an unmatched pair
  useEffect(() => {
    if (hintSignal === 0) return;
    const unmatched = cards.filter((c) => !c.matched);
    if (unmatched.length < 2) return;
    const first = unmatched[0];
    const mate = unmatched.find((c) => c.iconId === first.iconId && c.uid !== first.uid);
    if (!mate) return;
    setHintIds([first.uid, mate.uid]);
    window.setTimeout(() => setHintIds([]), 1200);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFlip = (idx: number) => {
    if (isPaused || locked) return;
    const card = cards[idx];
    if (!card || card.flipped || card.matched || picked.includes(idx)) return;

    sound.flip();
    const nextCards = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextPicked = [...picked, idx];
    setCards(nextCards);
    setPicked(nextPicked);
    setHintIds([]);

    if (nextPicked.length === 2) {
      setLocked(true);
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      onMovesChange?.(nextMoves);
      const [a, b] = nextPicked;

      if (nextCards[a].iconId === nextCards[b].iconId) {
        sound.match();
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        const gained = 100 + (nextStreak - 1) * 40;
        const nextScore = score + gained;
        setScore(nextScore);
        onScoreChange(nextScore);

        lockTimer.current = window.setTimeout(() => {
          const matchedCards = nextCards.map((c, i) =>
            i === a || i === b ? { ...c, matched: true, flipped: true } : c
          );
          setCards(matchedCards);
          setPicked([]);
          setLocked(false);

          if (matchedCards.every((c) => c.matched)) {
            const finalScore = nextScore + timeLeft * 10;
            const stars =
              nextMoves <= cfg.pairs * 1.5 ? 3 : nextMoves <= cfg.pairs * 2.2 ? 2 : 1;
            onScoreChange(finalScore);
            onWin({
              score: finalScore,
              stars,
              moves: nextMoves,
              levelCompleted: level,
              subtitle: `Matched all ${cfg.pairs} pairs in ${nextMoves} moves!`,
            });
          }
        }, 320);
      } else {
        setStreak(0);
        lockTimer.current = window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c))
          );
          setPicked([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-4">
      <div className="flex items-center gap-5 bg-white rounded-2xl px-5 py-2.5 border-2 border-amber-200 text-sm font-bold tabular-nums">
        <span className="text-slate-500">
          Pairs <strong className="text-orange-600 font-display text-lg">{cards.filter((c) => c.matched).length / 2}/{cfg.pairs}</strong>
        </span>
        {streak > 1 && (
          <span className="text-purple-600 font-display text-base">Combo ×{streak}!</span>
        )}
      </div>

      <div
        className="w-full grid gap-2.5 sm:gap-3.5"
        style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))` }}
      >
        {cards.map((card, idx) => {
          const meta = CARD_ICONS.find((m) => m.id === card.iconId) || CARD_ICONS[0];
          const IconComp = meta.Icon;
          const isHint = hintIds.includes(card.uid);
          const showFace = card.flipped || card.matched || isHint;

          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(idx)}
              aria-label={showFace ? `Card ${meta.id}` : 'Hidden card'}
              className={`aspect-[4/5] sm:aspect-square rounded-2xl sm:rounded-3xl transition-transform duration-200 cursor-pointer flex items-center justify-center relative select-none ${
                card.matched ? 'opacity-85 scale-95' : 'hover:-translate-y-1 active:scale-95'
              } ${isHint ? 'ring-4 ring-yellow-300 scale-105' : ''} ${
                showFace
                  ? `bg-gradient-to-b ${meta.bg} border-4 border-white shadow-[0_6px_0_rgba(30,41,59,0.18)]`
                  : 'bg-gradient-to-b from-blue-500 to-purple-600 border-4 border-white shadow-[0_6px_0_#4C1D95]'
              }`}
            >
              {showFace ? (
                <IconComp className={`w-9 h-9 sm:w-12 sm:h-12 ${meta.fg} drop-shadow-sm animate-pop-in`} />
              ) : (
                <span className="font-display text-3xl sm:text-4xl font-bold text-yellow-300 drop-shadow-sm">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
