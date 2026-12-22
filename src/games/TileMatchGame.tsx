import React, { useCallback, useEffect, useState } from 'react';
import {
  Apple,
  Bird,
  Cherry,
  Crown,
  Diamond,
  Fish,
  Flower2,
  Heart,
  Music,
  Rocket,
  Shuffle,
  Star,
  Sun,
  Undo2,
} from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const TILE_TYPES = [
  { id: 'star', Icon: Star, bg: 'bg-yellow-100 border-yellow-300', fg: 'text-amber-500' },
  { id: 'heart', Icon: Heart, bg: 'bg-rose-100 border-rose-300', fg: 'text-rose-500' },
  { id: 'rocket', Icon: Rocket, bg: 'bg-blue-100 border-blue-300', fg: 'text-blue-600' },
  { id: 'flower', Icon: Flower2, bg: 'bg-purple-100 border-purple-300', fg: 'text-purple-600' },
  { id: 'fish', Icon: Fish, bg: 'bg-cyan-100 border-cyan-300', fg: 'text-cyan-600' },
  { id: 'apple', Icon: Apple, bg: 'bg-emerald-100 border-emerald-300', fg: 'text-emerald-600' },
  { id: 'cherry', Icon: Cherry, bg: 'bg-red-100 border-red-300', fg: 'text-red-500' },
  { id: 'crown', Icon: Crown, bg: 'bg-amber-100 border-amber-300', fg: 'text-orange-500' },
  { id: 'music', Icon: Music, bg: 'bg-indigo-100 border-indigo-300', fg: 'text-indigo-600' },
  { id: 'sun', Icon: Sun, bg: 'bg-orange-100 border-orange-300', fg: 'text-amber-500' },
  { id: 'bird', Icon: Bird, bg: 'bg-sky-100 border-sky-300', fg: 'text-sky-600' },
  { id: 'diamond', Icon: Diamond, bg: 'bg-violet-100 border-violet-300', fg: 'text-violet-600' },
];

const DOCK_MAX = 7;

interface Tile {
  uid: number;
  typeId: string;
  layer: number;
  x: number; // 0..6 grid units (half steps allowed)
  y: number;
  picked: boolean;
}

function configFor(d: Difficulty): { triples: number; types: number; layers: number } {
  if (d === 'easy') return { triples: 6, types: 4, layers: 2 };
  if (d === 'medium') return { triples: 9, types: 6, layers: 2 };
  if (d === 'hard') return { triples: 12, types: 8, layers: 3 };
  return { triples: 15, types: 10, layers: 3 };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isBlocked(tile: Tile, all: Tile[]): boolean {
  return all.some(
    (other) =>
      !other.picked &&
      other.layer > tile.layer &&
      Math.abs(other.x - tile.x) < 0.85 &&
      Math.abs(other.y - tile.y) < 0.85
  );
}

function generateTiles(d: Difficulty): Tile[] {
  const cfg = configFor(d);
  const typePool: string[] = [];
  for (let i = 0; i < cfg.triples; i++) {
    const t = TILE_TYPES[i % cfg.types].id;
    typePool.push(t, t, t);
  }
  const shuffledTypes = shuffle(typePool);
  const tiles: Tile[] = [];
  const slotsPerLayer = Math.ceil(shuffledTypes.length / cfg.layers);
  const cols = 6;
  let uid = 0;

  for (let i = 0; i < shuffledTypes.length; i++) {
    const layer = Math.floor(i / slotsPerLayer);
    const local = i % slotsPerLayer;
    const r = Math.floor(local / cols);
    const c = local % cols;
    const offset = layer * 0.35;
    tiles.push({
      uid: uid++,
      typeId: shuffledTypes[i],
      layer,
      x: Math.min(5, c + offset * (c < 5 ? 1 : -1)),
      y: Math.min(3.6, r + offset * 0.8),
      picked: false,
    });
  }
  return tiles;
}

export const TileMatchGame: React.FC<CommonGameProps> = ({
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
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [dock, setDock] = useState<Tile[]>([]);
  const [history, setHistory] = useState<Array<{ tiles: Tile[]; dock: Tile[]; score: number }>>([]);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [hintUid, setHintUid] = useState<number | null>(null);

  const reset = useCallback(() => {
    setTiles(generateTiles(difficulty));
    setDock([]);
    setHistory([]);
    setScore(0);
    setMoves(0);
    setHintUid(null);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [difficulty, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    reset();
  }, [difficulty, level, restartSignal, reset]);

  // Hint highlights a free tile that matches one already in the dock (or any free tile)
  useEffect(() => {
    if (hintSignal === 0) return;
    const free = tiles.filter((t) => !t.picked && !isBlocked(t, tiles));
    if (free.length === 0) return;
    const dockTypes = new Set(dock.map((d) => d.typeId));
    const match = free.find((t) => dockTypes.has(t.typeId)) || free[0];
    setHintUid(match.uid);
    window.setTimeout(() => setHintUid(null), 1600);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickTile = (tile: Tile) => {
    if (isPaused || tile.picked || isBlocked(tile, tiles) || dock.length >= DOCK_MAX) return;
    setHistory((h) => [...h.slice(-15), { tiles: tiles.map((t) => ({ ...t })), dock: [...dock], score }]);
    const nextTiles = tiles.map((t) => (t.uid === tile.uid ? { ...t, picked: true } : t));
    let nextDock = [...dock, { ...tile, picked: true }];

    // Group matching types together cleanly
    nextDock.sort((a, b) => a.typeId.localeCompare(b.typeId));

    // Clear triple matches
    const counts: Record<string, number> = {};
    nextDock.forEach((t) => { counts[t.typeId] = (counts[t.typeId] || 0) + 1; });
    const clearedType = Object.keys(counts).find((k) => counts[k] >= 3);
    let nextScore = score + 10;

    if (clearedType) {
      sound.match();
      let removed = 0;
      nextDock = nextDock.filter((t) => {
        if (t.typeId === clearedType && removed < 3) {
          removed++;
          return false;
        }
        return true;
      });
      nextScore += 180;
    } else {
      sound.pop();
    }

    const nextMoves = moves + 1;
    setTiles(nextTiles);
    setDock(nextDock);
    setScore(nextScore);
    setMoves(nextMoves);
    setHintUid(null);
    onScoreChange(nextScore);
    onMovesChange?.(nextMoves);

    if (nextTiles.every((t) => t.picked) && nextDock.length === 0) {
      onWin({
        score: nextScore + 300,
        stars: nextMoves <= nextTiles.length + 2 ? 3 : 2,
        moves: nextMoves,
        levelCompleted: level,
        subtitle: 'Cleared every layered tile!',
      });
    } else if (nextDock.length >= DOCK_MAX) {
      onGameOver({ score: nextScore, reason: 'Your matching tray is full!' });
    }
  };

  const handleShuffle = () => {
    const remaining = tiles.filter((t) => !t.picked);
    const shuffledTypes = shuffle(remaining.map((t) => t.typeId));
    let idx = 0;
    setTiles((prev) =>
      prev.map((t) => (t.picked ? t : { ...t, typeId: shuffledTypes[idx++] }))
    );
    sound.slide();
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setTiles(prev.tiles);
    setDock(prev.dock);
    setScore(prev.score);
    onScoreChange(prev.score);
    sound.click();
  };

  const remainingCount = tiles.filter((t) => !t.picked).length;

  return (
    <div className="w-full max-w-2xl flex flex-col items-center gap-4">
      <div className="w-full flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-slate-600 tabular-nums">
          Tiles Left <strong className="font-display text-lg text-blue-700">{remainingCount}</strong>
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-violet-200 text-violet-700 font-display font-bold text-xs sm:text-sm shadow-[0_3px_0_#DDD6FE] disabled:opacity-45 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
            Undo
          </button>
          <button
            onClick={handleShuffle}
            className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 text-white font-display font-bold text-xs sm:text-sm shadow-[0_3px_0_#5B21B6] cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            Shuffle
          </button>
        </div>
      </div>

      {/* Layered Tile Board */}
      <div className="relative w-full max-w-[540px] h-[340px] sm:h-[390px] bg-gradient-to-b from-sky-100 to-indigo-100 rounded-[2rem] border-4 border-white shadow-[0_12px_0_rgba(37,99,235,0.16)] overflow-hidden p-3">
        {tiles
          .filter((t) => !t.picked)
          .sort((a, b) => a.layer - b.layer)
          .map((tile) => {
            const blocked = isBlocked(tile, tiles);
            const meta = TILE_TYPES.find((m) => m.id === tile.typeId) || TILE_TYPES[0];
            const IconComp = meta.Icon;
            const isHint = hintUid === tile.uid;

            return (
              <button
                key={tile.uid}
                type="button"
                disabled={blocked}
                onClick={() => pickTile(tile)}
                style={{
                  left: `${(tile.x / 6) * 86 + 3}%`,
                  top: `${(tile.y / 4.4) * 80 + 5}%`,
                  zIndex: tile.layer * 10 + 1,
                }}
                className={`absolute w-[14.5%] aspect-square rounded-2xl border-2 flex items-center justify-center transition-transform duration-150 ${meta.bg} ${
                  blocked
                    ? 'brightness-75 cursor-not-allowed shadow-[0_4px_0_rgba(51,65,85,0.3)]'
                    : 'cursor-pointer shadow-[0_6px_0_rgba(30,41,59,0.22)] hover:-translate-y-1 active:scale-95'
                } ${isHint ? 'ring-4 ring-yellow-400 scale-110 z-50' : ''}`}
              >
                <IconComp className={`w-6 h-6 sm:w-8 sm:h-8 ${meta.fg}`} />
              </button>
            );
          })}
      </div>

      {/* 7-Slot Matching Dock */}
      <div className="w-full max-w-[540px] bg-white rounded-3xl p-2.5 sm:p-3 border-4 border-blue-200 shadow-[0_8px_0_rgba(37,99,235,0.16)] grid grid-cols-7 gap-1.5 sm:gap-2">
        {Array.from({ length: DOCK_MAX }).map((_, idx) => {
          const tile = dock[idx];
          if (!tile) {
            return (
              <div
                key={`slot-${idx}`}
                className="aspect-square rounded-xl bg-sky-50 border-2 border-dashed border-sky-200"
              />
            );
          }
          const meta = TILE_TYPES.find((m) => m.id === tile.typeId) || TILE_TYPES[0];
          const IconComp = meta.Icon;
          return (
            <div
              key={tile.uid}
              className={`aspect-square rounded-xl border-2 flex items-center justify-center animate-pop-in ${meta.bg} shadow-[0_3px_0_rgba(30,41,59,0.15)]`}
            >
              <IconComp className={`w-5 h-5 sm:w-7 sm:h-7 ${meta.fg}`} />
            </div>
          );
        })}
      </div>
    </div>
  );
};
