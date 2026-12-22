import React, { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameShell } from './components/GameShell';
import { HomeHub } from './components/HomeHub';
import { getGameMeta } from './data/games';
import { useFullscreen } from './hooks/useFullscreen';
import { CommonGameProps, Difficulty, GameId, WinPayload } from './types';
import { setSoundMuted, sound } from './utils/sound';
import {
  createDefaultSave,
  loadSaveData,
  persistSaveData,
  recordGameScoreOnly,
  recordGameWin,
} from './utils/storage';

import { BlockPuzzleGame } from './games/BlockPuzzleGame';
import { BubbleShooterGame } from './games/BubbleShooterGame';
import { ColorBallSortGame } from './games/ColorBallSortGame';
import { ConnectColorsGame } from './games/ConnectColorsGame';
import { JigsawPuzzleGame } from './games/JigsawPuzzleGame';
import { MazePuzzleGame } from './games/MazePuzzleGame';
import { MemoryMatchGame } from './games/MemoryMatchGame';
import { Merge2048Game } from './games/Merge2048Game';
import { ShapeMatchingGame } from './games/ShapeMatchingGame';
import { SlidingPuzzle } from './games/SlidingPuzzle';
import { SudokuGame } from './games/SudokuGame';
import { TicTacToeGame } from './games/TicTacToeGame';
import { TileMatchGame } from './games/TileMatchGame';
import { WaterSortGame } from './games/WaterSortGame';
import { WordSearchGame } from './games/WordSearchGame';

function renderSelectedGame(id: GameId, props: CommonGameProps): React.ReactNode {
  switch (id) {
    case 'jigsaw':
      return <JigsawPuzzleGame {...props} />;
    case 'sliding':
      return <SlidingPuzzle {...props} />;
    case 'bubble-shooter':
      return <BubbleShooterGame {...props} />;
    case 'memory':
      return <MemoryMatchGame {...props} />;
    case 'block-puzzle':
      return <BlockPuzzleGame {...props} />;
    case 'water-sort':
      return <WaterSortGame {...props} />;
    case 'ball-sort':
      return <ColorBallSortGame {...props} />;
    case 'maze':
      return <MazePuzzleGame {...props} />;
    case 'tic-tac-toe':
      return <TicTacToeGame {...props} />;
    case 'merge-2048':
      return <Merge2048Game {...props} />;
    case 'connect-colors':
      return <ConnectColorsGame {...props} />;
    case 'shape-match':
      return <ShapeMatchingGame {...props} />;
    case 'sudoku':
      return <SudokuGame {...props} />;
    case 'tile-match':
      return <TileMatchGame {...props} />;
    case 'word-search':
      return <WordSearchGame {...props} />;
    default:
      return <JigsawPuzzleGame {...props} />;
  }
}

export default function App() {
  const [save, setSave] = useState(() => loadSaveData());
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  // Keep sound synthesizer in sync with saved mute setting
  useEffect(() => {
    setSoundMuted(save.muted);
    persistSaveData(save);
  }, [save]);

  const handlePlayGame = useCallback((id: GameId) => {
    setSave((prev) => ({
      ...prev,
      lastPlayed: id,
      games: {
        ...prev.games,
        [id]: { ...prev.games[id], plays: prev.games[id].plays + 1 },
      },
    }));
    setActiveGameId(id);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleToggleFavorite = useCallback((id: GameId) => {
    setSave((prev) => {
      const exists = prev.favorites.includes(id);
      return {
        ...prev,
        favorites: exists ? prev.favorites.filter((f) => f !== id) : [...prev.favorites, id],
      };
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const nextMuted = !prev.muted;
      setSoundMuted(nextMuted);
      if (!nextMuted) sound.click();
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultSave();
    setSave(fresh);
  }, []);

  const handleRecordWin = useCallback(
    (payload: WinPayload, levelCompleted: number) => {
      if (!activeGameId) return;
      setSave((prev) =>
        recordGameWin(
          prev,
          activeGameId,
          difficulty,
          payload.score,
          payload.stars,
          payload.timeSeconds,
          levelCompleted
        )
      );
    },
    [activeGameId, difficulty]
  );

  const handleRecordScore = useCallback(
    (score: number) => {
      if (!activeGameId) return;
      setSave((prev) => recordGameScoreOnly(prev, activeGameId, difficulty, score));
    },
    [activeGameId, difficulty]
  );

  return (
    <ErrorBoundary>
      {activeGameId === null ? (
        <HomeHub
          save={save}
          onPlayGame={handlePlayGame}
          onToggleFavorite={handleToggleFavorite}
          onToggleMute={handleToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onResetProgress={handleResetProgress}
        />
      ) : (
        <GameShell
          game={getGameMeta(activeGameId)}
          progress={save.games[activeGameId]}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          muted={save.muted}
          onToggleMute={handleToggleMute}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onHome={() => setActiveGameId(null)}
          onRecordWin={handleRecordWin}
          onRecordScore={handleRecordScore}
          renderGame={(props) => renderSelectedGame(activeGameId, props)}
        />
      )}
    </ErrorBoundary>
  );
}
