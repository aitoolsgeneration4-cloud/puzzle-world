import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { JIGSAW_SCENES } from '../data/games';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

function gridForDiff(d: Difficulty): { cols: number; rows: number; time: number } {
  if (d === 'easy') return { cols: 3, rows: 2, time: 120 };
  if (d === 'medium') return { cols: 3, rows: 3, time: 180 };
  if (d === 'hard') return { cols: 4, rows: 3, time: 240 };
  return { cols: 4, rows: 4, time: 300 };
}

function shuffleArr(n: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let attempt = 0; attempt < 10; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (!arr.every((v, i) => v === i)) return arr;
  }
  return arr.reverse();
}

export const JigsawPuzzleGame: React.FC<CommonGameProps> = ({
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
  const cfg = gridForDiff(difficulty);
  const total = cfg.cols * cfg.rows;
  const [sceneIdx, setSceneIdx] = useState<number>(() => (level - 1) % JIGSAW_SCENES.length);
  const [pieces, setPieces] = useState<number[]>(() => shuffleArr(total));
  const [selected, setSelected] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [hintPair, setHintPair] = useState<[number, number] | null>(null);
  const [moves, setMoves] = useState(0);
  const [timeLeft, setTimeLeft] = useState(cfg.time);

  const reset = useCallback(() => {
    setPieces(shuffleArr(total));
    setSelected(null);
    setDragIdx(null);
    setHintPair(null);
    setMoves(0);
    setTimeLeft(cfg.time);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(cfg.time);
  }, [cfg.time, onMovesChange, onScoreChange, onTimeLeftChange, total]);

  useEffect(() => {
    setSceneIdx((level - 1) % JIGSAW_SCENES.length);
    reset();
  }, [difficulty, level, restartSignal, reset]);

  useEffect(() => {
    if (isPaused || timeLeft <= 0) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 1);
        onTimeLeftChange?.(next);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPaused, onTimeLeftChange, timeLeft]);

  // Hint highlights a misplaced slot and where its piece currently sits
  useEffect(() => {
    if (hintSignal === 0) return;
    const slot = pieces.findIndex((p, i) => p !== i);
    if (slot === -1) return;
    const currentPos = pieces.indexOf(slot);
    setHintPair([slot, currentPos]);
    window.setTimeout(() => setHintPair(null), 1800);
  }, [hintSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const swapPieces = (a: number, b: number) => {
    if (isPaused || a === b) return;
    const next = [...pieces];
    [next[a], next[b]] = [next[b], next[a]];
    const nextMoves = moves + 1;
    setPieces(next);
    setSelected(null);
    setDragIdx(null);
    setHintPair(null);
    setMoves(nextMoves);
    onMovesChange?.(nextMoves);

    const lockedCount = next.filter((p, i) => p === i).length;
    onScoreChange(lockedCount * 50);

    if (next[a] === a || next[b] === b) sound.match();
    else sound.slide();

    if (next.every((p, i) => p === i)) {
      const score = Math.max(300, total * 120 + timeLeft * 4 - nextMoves * 6);
      const stars = nextMoves <= total * 1.4 ? 3 : nextMoves <= total * 2.2 ? 2 : 1;
      onScoreChange(score);
      onWin({
        score,
        stars,
        moves: nextMoves,
        levelCompleted: level,
        subtitle: `Completed ${JIGSAW_SCENES[sceneIdx].name} in ${nextMoves} swaps!`,
      });
    }
  };

  const scene = JIGSAW_SCENES[sceneIdx] || JIGSAW_SCENES[0];
  const lockedCount = pieces.filter((p, i) => p === i).length;

  return (
    <div className="w-full max-w-3xl flex flex-col items-center gap-4">
      {/* Scene Picker + Preview Toggle */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 bg-white p-1 rounded-2xl border-2 border-sky-200 shadow-sm">
          {JIGSAW_SCENES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => {
                sound.click();
                setSceneIdx(idx);
                reset();
              }}
              className={`px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
                sceneIdx === idx ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-sky-50'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm font-bold text-slate-600 tabular-nums">
            Placed <strong className="text-emerald-600 font-display">{lockedCount}/{total}</strong>
          </span>
          <button
            onClick={() => {
              sound.click();
              setShowPreview((p) => !p);
            }}
            className={`btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm cursor-pointer ${
              showPreview
                ? 'bg-purple-600 text-white shadow-[0_3px_0_#5B21B6]'
                : 'bg-white border-2 border-sky-200 text-blue-700 shadow-[0_3px_0_#BAE6FD]'
            }`}
          >
            {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            Preview
          </button>
        </div>
      </div>

      {/* Puzzle Board */}
      <div className="relative w-full max-w-[640px] aspect-[4/3] bg-white rounded-[2rem] p-2.5 sm:p-3.5 border-4 border-sky-200 shadow-[0_12px_0_rgba(37,99,235,0.16)] overflow-hidden">
        {showPreview ? (
          <img
            src={scene.src}
            alt={scene.name}
            className="w-full h-full object-cover rounded-2xl"
          />
        ) : (
          <div
            className="grid gap-1.5 sm:gap-2 w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${cfg.rows}, minmax(0, 1fr))`,
            }}
          >
            {pieces.map((pieceId, slotIdx) => {
              const targetR = Math.floor(pieceId / cfg.cols);
              const targetC = pieceId % cfg.cols;
              const bgPosX = cfg.cols === 1 ? 0 : (targetC / (cfg.cols - 1)) * 100;
              const bgPosY = cfg.rows === 1 ? 0 : (targetR / (cfg.rows - 1)) * 100;
              const isLocked = pieceId === slotIdx;
              const isSelected = selected === slotIdx;
              const isHint = hintPair?.includes(slotIdx);

              return (
                <button
                  key={`${slotIdx}-${pieceId}`}
                  type="button"
                  draggable
                  onDragStart={() => setDragIdx(slotIdx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIdx !== null) swapPieces(dragIdx, slotIdx);
                  }}
                  onClick={() => {
                    if (selected === null) {
                      sound.click();
                      setSelected(slotIdx);
                    } else if (selected === slotIdx) {
                      setSelected(null);
                    } else {
                      swapPieces(selected, slotIdx);
                    }
                  }}
                  aria-label={`Puzzle piece slot ${slotIdx + 1}`}
                  style={{
                    backgroundImage: `url("${scene.src}")`,
                    backgroundSize: `${cfg.cols * 100}% ${cfg.rows * 100}%`,
                    backgroundPosition: `${bgPosX}% ${bgPosY}%`,
                  }}
                  className={`relative w-full h-full rounded-xl cursor-pointer transition-transform duration-150 ${
                    isSelected
                      ? 'ring-4 ring-yellow-400 scale-95 z-10 shadow-xl'
                      : isHint
                        ? 'ring-4 ring-purple-500 scale-95 z-10 animate-pulse'
                        : isLocked
                          ? 'ring-2 ring-emerald-400'
                          : 'hover:scale-[0.98] shadow-sm'
                  }`}
                >
                  {isLocked && (
                    <span className="absolute top-1.5 right-1.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white shadow" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="text-xs sm:text-sm font-bold text-slate-500 text-center">
        Drag one piece onto another, or tap two pieces to swap! Green corners mean right spot.
      </p>
    </div>
  );
};
