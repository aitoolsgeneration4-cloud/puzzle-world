import { Difficulty, DifficultyProgress, GameId, GameProgress, SaveData } from '../types';

const STORAGE_KEY = 'puzzle_world_save_v1';

const ALL_GAME_IDS: GameId[] = [
  'jigsaw',
  'sliding',
  'bubble-shooter',
  'memory',
  'block-puzzle',
  'water-sort',
  'ball-sort',
  'maze',
  'tic-tac-toe',
  'merge-2048',
  'connect-colors',
  'shape-match',
  'sudoku',
  'tile-match',
  'word-search',
];

function createEmptyDiffProgress(): DifficultyProgress {
  return {
    highScore: 0,
    bestTime: null,
    stars: 0,
    level: 1,
    completedCount: 0,
  };
}

function createEmptyGameProgress(): GameProgress {
  return {
    plays: 0,
    totalStars: 0,
    bestScore: 0,
    byDifficulty: {
      easy: createEmptyDiffProgress(),
      medium: createEmptyDiffProgress(),
      hard: createEmptyDiffProgress(),
      expert: createEmptyDiffProgress(),
    },
  };
}

export function createDefaultSave(): SaveData {
  const games = {} as Record<GameId, GameProgress>;
  for (const id of ALL_GAME_IDS) {
    games[id] = createEmptyGameProgress();
  }
  return {
    version: 1,
    muted: false,
    favorites: ['jigsaw', 'bubble-shooter', 'water-sort'],
    lastPlayed: null,
    games,
  };
}

export function loadSaveData(): SaveData {
  const fallback = createDefaultSave();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const games = { ...fallback.games };
    if (parsed.games && typeof parsed.games === 'object') {
      for (const id of ALL_GAME_IDS) {
        const g = parsed.games[id];
        if (g) {
          games[id] = {
            plays: typeof g.plays === 'number' ? g.plays : 0,
            totalStars: typeof g.totalStars === 'number' ? g.totalStars : 0,
            bestScore: typeof g.bestScore === 'number' ? g.bestScore : 0,
            byDifficulty: {
              easy: { ...createEmptyDiffProgress(), ...(g.byDifficulty?.easy || {}) },
              medium: { ...createEmptyDiffProgress(), ...(g.byDifficulty?.medium || {}) },
              hard: { ...createEmptyDiffProgress(), ...(g.byDifficulty?.hard || {}) },
              expert: { ...createEmptyDiffProgress(), ...(g.byDifficulty?.expert || {}) },
            },
          };
        }
      }
    }
    const favorites = Array.isArray(parsed.favorites)
      ? parsed.favorites.filter((id): id is GameId => ALL_GAME_IDS.includes(id))
      : fallback.favorites;

    return {
      version: 1,
      muted: Boolean(parsed.muted),
      favorites,
      lastPlayed: parsed.lastPlayed && ALL_GAME_IDS.includes(parsed.lastPlayed) ? parsed.lastPlayed : null,
      games,
    };
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordGameWin(
  data: SaveData,
  gameId: GameId,
  difficulty: Difficulty,
  score: number,
  stars: number,
  timeSeconds?: number,
  levelCompleted?: number
): SaveData {
  const prev = data.games[gameId] || createEmptyGameProgress();
  const prevDiff = prev.byDifficulty[difficulty] || createEmptyDiffProgress();
  const clampedStars = Math.max(1, Math.min(3, Math.round(stars)));
  const newDiffLevel = Math.max(prevDiff.level, (levelCompleted ?? prevDiff.level) + 1);
  const nextDiff: DifficultyProgress = {
    highScore: Math.max(prevDiff.highScore, score),
    bestTime:
      typeof timeSeconds === 'number' && timeSeconds > 0
        ? prevDiff.bestTime === null
          ? timeSeconds
          : Math.min(prevDiff.bestTime, timeSeconds)
        : prevDiff.bestTime,
    stars: Math.max(prevDiff.stars, clampedStars),
    level: newDiffLevel,
    completedCount: prevDiff.completedCount + 1,
  };
  const nextByDiff = { ...prev.byDifficulty, [difficulty]: nextDiff };
  const totalStars = (Object.values(nextByDiff) as DifficultyProgress[]).reduce((acc, d) => acc + d.stars, 0);
  const nextGame: GameProgress = {
    plays: prev.plays,
    totalStars,
    bestScore: Math.max(prev.bestScore, score),
    byDifficulty: nextByDiff,
  };
  return {
    ...data,
    lastPlayed: gameId,
    games: { ...data.games, [gameId]: nextGame },
  };
}

export function recordGameScoreOnly(
  data: SaveData,
  gameId: GameId,
  difficulty: Difficulty,
  score: number
): SaveData {
  const prev = data.games[gameId] || createEmptyGameProgress();
  const prevDiff = prev.byDifficulty[difficulty] || createEmptyDiffProgress();
  const nextDiff: DifficultyProgress = {
    ...prevDiff,
    highScore: Math.max(prevDiff.highScore, score),
  };
  return {
    ...data,
    lastPlayed: gameId,
    games: {
      ...data.games,
      [gameId]: {
        ...prev,
        bestScore: Math.max(prev.bestScore, score),
        byDifficulty: { ...prev.byDifficulty, [difficulty]: nextDiff },
      },
    },
  };
}
