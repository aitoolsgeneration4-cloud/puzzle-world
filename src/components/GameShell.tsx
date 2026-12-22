import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Home,
  Lightbulb,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Difficulty, GameMeta, GameProgress, WinPayload } from '../types';
import { Confetti } from './Confetti';
import { sound } from '../utils/sound';

const DIFFICULTIES: Array<{ id: Difficulty; label: string; color: string }> = [
  { id: 'easy', label: 'Easy', color: 'bg-sky-500 text-white' },
  { id: 'medium', label: 'Medium', color: 'bg-purple-500 text-white' },
  { id: 'hard', label: 'Hard', color: 'bg-orange-500 text-white' },
  { id: 'expert', label: 'Expert', color: 'bg-rose-600 text-white' },
];

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

interface GameShellProps {
  game: GameMeta;
  progress: GameProgress;
  difficulty: Difficulty;
  onDifficultyChange: (d: Difficulty) => void;
  muted: boolean;
  onToggleMute: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onHome: () => void;
  onRecordWin: (payload: WinPayload, level: number) => void;
  onRecordScore: (score: number) => void;
  renderGame: (props: {
    difficulty: Difficulty;
    level: number;
    isPaused: boolean;
    hintSignal: number;
    restartSignal: number;
    onScoreChange: (score: number) => void;
    onMovesChange: (moves: number) => void;
    onTimeLeftChange: (seconds: number | null) => void;
    onWin: (payload: WinPayload) => void;
    onGameOver: (payload: { score: number; reason?: string }) => void;
  }) => React.ReactNode;
}

export const GameShell: React.FC<GameShellProps> = ({
  game,
  progress,
  difficulty,
  onDifficultyChange,
  muted,
  onToggleMute,
  isFullscreen,
  onToggleFullscreen,
  onHome,
  onRecordWin,
  onRecordScore,
  renderGame,
}) => {
  const [level, setLevel] = useState<number>(() => Math.max(1, progress.byDifficulty[difficulty].level));
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hintSignal, setHintSignal] = useState(0);
  const [restartSignal, setRestartSignal] = useState(0);
  const [winData, setWinData] = useState<WinPayload | null>(null);
  const [gameOverData, setGameOverData] = useState<{ score: number; reason?: string } | null>(null);

  const winLockRef = useRef(false);

  // Sync level when difficulty changes
  const handleSelectDifficulty = (d: Difficulty) => {
    sound.click();
    onDifficultyChange(d);
    setLevel(Math.max(1, progress.byDifficulty[d].level));
    resetRound();
  };

  const resetRound = () => {
    winLockRef.current = false;
    setScore(0);
    setMoves(0);
    setTimeLeft(null);
    setElapsed(0);
    setIsPaused(false);
    setWinData(null);
    setGameOverData(null);
    setRestartSignal((n) => n + 1);
  };

  // Elapsed timer while playing
  useEffect(() => {
    if (isPaused || winData || gameOverData) return;
    const t = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(t);
  }, [isPaused, winData, gameOverData]);

  // Keyboard shortcut: Escape or P pauses
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P') {
        if (!winData && !gameOverData) {
          setIsPaused((prev) => !prev);
          sound.click();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [winData, gameOverData]);

  const handleScoreChange = (val: number) => {
    setScore(val);
    if (val > progress.byDifficulty[difficulty].highScore) {
      onRecordScore(val);
    }
  };

  const handleWin = (payload: WinPayload) => {
    if (winLockRef.current) return;
    winLockRef.current = true;
    const finalTime = payload.timeSeconds ?? elapsed;
    const finalPayload = { ...payload, timeSeconds: finalTime };
    sound.win();
    setWinData(finalPayload);
    onRecordWin(finalPayload, level);
  };

  const handleGameOver = (payload: { score: number; reason?: string }) => {
    if (winLockRef.current) return;
    winLockRef.current = true;
    sound.gameOver();
    onRecordScore(payload.score);
    setGameOverData(payload);
  };

  const bestScore = Math.max(progress.byDifficulty[difficulty].highScore, score);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col bg-gradient-to-b from-sky-100 via-indigo-50/70 to-amber-50/80">
      <Confetti active={Boolean(winData)} />

      {/* Compact single-row responsive Game Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b-2 border-sky-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 flex-wrap lg:flex-nowrap">
          {/* Left: Home + Game Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => {
                sound.click();
                onHome();
              }}
              aria-label="Back to Home"
              className="btn-3d inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-blue-600 text-white font-display font-bold text-sm shadow-[0_3px_0_#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Home</span>
            </button>
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 truncate">
              {game.name}
            </h1>
            {game.hasLevels && (
              <span className="text-xs sm:text-sm font-bold text-purple-700 whitespace-nowrap shrink-0 tabular-nums">
                Lv.{level}
              </span>
            )}
          </div>

          {/* Center: Compact Live Metrics */}
          <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-bold text-slate-700 tabular-nums order-3 lg:order-2 w-full lg:w-auto justify-center border-t lg:border-t-0 border-sky-100 pt-1.5 lg:pt-0">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Score</span>
              <span className="text-blue-700 font-display text-base">{score}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="text-amber-700 font-display text-base">{bestScore}</span>
            </div>
            {moves > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-400">Moves</span>
                <span className="text-purple-700 font-display text-base">{moves}</span>
              </div>
            )}
            <div className={`flex items-center gap-1 ${timeLeft !== null && timeLeft <= 15 ? 'text-rose-600' : 'text-slate-700'}`}>
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="font-display text-base">
                {formatTime(timeLeft !== null ? timeLeft : elapsed)}
              </span>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 order-2 lg:order-3 shrink-0">
            {game.supportsHint && (
              <button
                onClick={() => {
                  if (isPaused || winData || gameOverData) return;
                  sound.hint();
                  setHintSignal((n) => n + 1);
                }}
                aria-label="Hint"
                title="Hint"
                className="btn-3d inline-flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-2xl bg-yellow-400 text-slate-900 font-display font-bold text-xs sm:text-sm shadow-[0_3px_0_#CA8A04] cursor-pointer whitespace-nowrap"
              >
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">Hint</span>
              </button>
            )}
            <button
              onClick={() => {
                sound.click();
                setIsPaused((p) => !p);
              }}
              aria-label={isPaused ? 'Resume' : 'Pause'}
              title={isPaused ? 'Resume' : 'Pause'}
              className="btn-3d p-2 rounded-2xl bg-purple-500 text-white shadow-[0_3px_0_#6D28D9] cursor-pointer"
            >
              {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                sound.click();
                resetRound();
              }}
              aria-label="Restart"
              title="Restart"
              className="btn-3d p-2 rounded-2xl bg-orange-500 text-white shadow-[0_3px_0_#C2410C] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              title={muted ? 'Unmute sound' : 'Mute sound'}
              className="btn-3d p-2 rounded-2xl bg-sky-100 text-blue-700 shadow-[0_3px_0_#BAE6FD] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="btn-3d hidden sm:inline-flex p-2 rounded-2xl bg-sky-100 text-blue-700 shadow-[0_3px_0_#BAE6FD] cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Difficulty Selector Strip */}
      <div className="max-w-7xl w-full mx-auto px-3 sm:px-5 pt-3 pb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 bg-white/85 rounded-2xl border border-sky-200 shadow-sm">
          {DIFFICULTIES.map((d) => {
            const active = difficulty === d.id;
            return (
              <button
                key={d.id}
                onClick={() => handleSelectDifficulty(d.id)}
                className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-display font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active ? `${d.color} shadow-sm` : 'text-slate-600 hover:bg-sky-50'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs sm:text-sm text-slate-600 font-semibold hidden md:block">
          {game.controlsHint}
        </p>
      </div>

      {/* Main Playfield */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-5 py-3 flex flex-col items-center justify-center relative">
        <div className="w-full flex flex-col items-center justify-center">
          {renderGame({
            difficulty,
            level,
            isPaused: isPaused || Boolean(winData) || Boolean(gameOverData),
            hintSignal,
            restartSignal,
            onScoreChange: handleScoreChange,
            onMovesChange: setMoves,
            onTimeLeftChange: setTimeLeft,
            onWin: handleWin,
            onGameOver: handleGameOver,
          })}
        </div>
      </main>

      {/* Pause Overlay */}
      {isPaused && !winData && !gameOverData && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="animate-pop-in w-full max-w-sm bg-white rounded-3xl p-7 text-center border-2 border-purple-200 shadow-[0_12px_0_rgba(124,58,237,0.22)]">
            <h2 className="font-display text-3xl font-bold text-purple-700 mb-2">Game Paused</h2>
            <p className="text-slate-600 font-semibold text-sm mb-6">
              Take a breather! Your progress in this round is waiting.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  sound.click();
                  setIsPaused(false);
                }}
                className="btn-3d w-full py-3 rounded-2xl bg-blue-600 text-white font-display font-bold text-lg shadow-[0_4px_0_#1D4ED8] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-5 h-5" />
                Resume
              </button>
              <button
                onClick={() => {
                  sound.click();
                  resetRound();
                }}
                className="btn-3d w-full py-3 rounded-2xl bg-orange-500 text-white font-display font-bold shadow-[0_4px_0_#C2410C] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                Restart
              </button>
              <button
                onClick={() => {
                  sound.click();
                  onHome();
                }}
                className="btn-3d w-full py-3 rounded-2xl bg-sky-100 text-blue-700 font-display font-bold shadow-[0_4px_0_#BAE6FD] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-5 h-5" />
                Back to Home
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Win Celebration Modal */}
      {winData && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="animate-pop-in w-full max-w-md bg-white rounded-3xl p-7 text-center border-2 border-yellow-300 shadow-[0_12px_0_rgba(245,158,11,0.28)]">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-blue-700 mb-1">
              Awesome Win!
            </h2>
            <p className="text-slate-600 font-semibold text-sm mb-4">
              {winData.subtitle || `You completed ${game.name}${game.hasLevels ? ` Level ${level}` : ''}!`}
            </p>

            {/* Animated Stars */}
            <div className="flex items-center justify-center gap-3 my-5">
              {[1, 2, 3].map((idx) => {
                const earned = idx <= winData.stars;
                return (
                  <Star
                    key={idx}
                    style={{ animationDelay: `${idx * 120}ms` }}
                    className={`w-12 h-12 sm:w-14 sm:h-14 ${
                      earned
                        ? 'animate-star-bounce text-amber-400 fill-yellow-300 drop-shadow-md'
                        : 'text-slate-200 fill-slate-100'
                    }`}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2.5 bg-sky-50 rounded-2xl p-3.5 mb-6 tabular-nums">
              <div>
                <div className="text-xs font-bold text-slate-500">Score</div>
                <div className="font-display text-xl font-bold text-blue-700">{winData.score}</div>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Best</div>
                <div className="font-display text-xl font-bold text-amber-600">{Math.max(bestScore, winData.score)}</div>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Time</div>
                <div className="font-display text-xl font-bold text-purple-700">
                  {formatTime(winData.timeSeconds ?? elapsed)}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {game.hasLevels && (
                <button
                  onClick={() => {
                    sound.click();
                    setLevel((l) => l + 1);
                    resetRound();
                  }}
                  className="btn-3d flex-1 py-3 px-4 rounded-2xl bg-blue-600 text-white font-display font-bold text-base shadow-[0_4px_0_#1D4ED8] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Next Level</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={() => {
                  sound.click();
                  resetRound();
                }}
                className="btn-3d flex-1 py-3 px-4 rounded-2xl bg-amber-400 text-slate-900 font-display font-bold text-base shadow-[0_4px_0_#D97706] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
            </div>
            <button
              onClick={() => {
                sound.click();
                onHome();
              }}
              className="mt-3 text-sm font-bold text-slate-500 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Back to Puzzle World
            </button>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {gameOverData && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="animate-pop-in w-full max-w-sm bg-white rounded-3xl p-7 text-center border-2 border-orange-200 shadow-[0_12px_0_rgba(234,88,12,0.24)]">
            <h2 className="font-display text-3xl font-bold text-orange-600 mb-2">Nice Try!</h2>
            <p className="text-slate-600 font-semibold text-sm mb-4">
              {gameOverData.reason || 'Out of moves — give it another go!'}
            </p>
            <div className="grid grid-cols-2 gap-3 bg-orange-50 rounded-2xl p-3.5 mb-6 tabular-nums">
              <div>
                <div className="text-xs font-bold text-slate-500">Score</div>
                <div className="font-display text-2xl font-bold text-orange-600">{gameOverData.score}</div>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Best</div>
                <div className="font-display text-2xl font-bold text-blue-700">
                  {Math.max(bestScore, gameOverData.score)}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  sound.click();
                  resetRound();
                }}
                className="btn-3d w-full py-3 rounded-2xl bg-orange-500 text-white font-display font-bold text-lg shadow-[0_4px_0_#C2410C] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                Play Again
              </button>
              <button
                onClick={() => {
                  sound.click();
                  onHome();
                }}
                className="btn-3d w-full py-2.5 rounded-2xl bg-sky-100 text-blue-700 font-display font-bold shadow-[0_4px_0_#BAE6FD] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
