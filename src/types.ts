export type GameId =
  | 'jigsaw'
  | 'sliding'
  | 'bubble-shooter'
  | 'memory'
  | 'block-puzzle'
  | 'water-sort'
  | 'ball-sort'
  | 'maze'
  | 'tic-tac-toe'
  | 'merge-2048'
  | 'connect-colors'
  | 'shape-match'
  | 'sudoku'
  | 'tile-match'
  | 'word-search';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type GameCategory = 'Kids' | 'Brain Training' | 'Logic' | 'Matching' | 'Arcade';

export interface GameMeta {
  id: GameId;
  name: string;
  shortDesc: string;
  categories: GameCategory[];
  accentBg: string;      // e.g. gradient classes for card backdrop/button
  accentLip: string;     // shadow lip color
  accentText: string;
  supportsTimer: boolean;
  supportsHint: boolean;
  hasLevels: boolean;
  controlsHint: string;
  thumbnail?: string;    // imported asset path if raster
}

export interface DifficultyProgress {
  highScore: number;
  bestTime: number | null; // seconds
  stars: number;           // 0..3 best stars
  level: number;           // current unlocked level (>= 1)
  completedCount: number;
}

export interface GameProgress {
  plays: number;
  totalStars: number;
  bestScore: number;
  byDifficulty: Record<Difficulty, DifficultyProgress>;
}

export interface SaveData {
  version: number;
  muted: boolean;
  favorites: GameId[];
  lastPlayed: GameId | null;
  games: Record<GameId, GameProgress>;
}

export interface WinPayload {
  score: number;
  stars: number; // 1..3
  timeSeconds?: number;
  moves?: number;
  levelCompleted?: number;
  subtitle?: string;
}

export interface CommonGameProps {
  difficulty: Difficulty;
  level: number;
  isPaused: boolean;
  hintSignal: number;
  restartSignal: number;
  onScoreChange: (score: number) => void;
  onMovesChange?: (moves: number) => void;
  onTimeLeftChange?: (seconds: number | null) => void;
  onWin: (payload: WinPayload) => void;
  onGameOver: (payload: { score: number; reason?: string }) => void;
}
