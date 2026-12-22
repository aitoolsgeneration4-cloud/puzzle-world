import React, { useMemo, useState } from 'react';
import {
  Heart,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Search,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { ALL_CATEGORIES, GAMES_CATALOG, HERO_BANNER_IMAGE } from '../data/games';
import { GameCategory, GameId, GameMeta, SaveData } from '../types';
import { GameThumbnail } from './GameThumbnails';
import { PWAInstallButton } from './PWAInstallButton';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { sound } from '../utils/sound';

interface HomeHubProps {
  save: SaveData;
  onPlayGame: (id: GameId) => void;
  onToggleFavorite: (id: GameId) => void;
  onToggleMute: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResetProgress: () => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  save,
  onPlayGame,
  onToggleFavorite,
  onToggleMute,
  isFullscreen,
  onToggleFullscreen,
  onResetProgress,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | GameCategory>('All');
  const [showResetModal, setShowResetModal] = useState(false);
  const isOnline = useOnlineStatus();

  const totalStars = useMemo(
    () => Object.values(save.games).reduce((acc, g) => acc + g.totalStars, 0),
    [save.games]
  );
  const totalWins = useMemo(
    () =>
      Object.values(save.games).reduce(
        (acc, g) =>
          acc +
          Object.values(g.byDifficulty).reduce((dAcc, d) => dAcc + d.completedCount, 0),
        0
      ),
    [save.games]
  );
  const totalPlays = useMemo(
    () => Object.values(save.games).reduce((acc, g) => acc + g.plays, 0),
    [save.games]
  );

  const favoriteGames = useMemo(
    () => GAMES_CATALOG.filter((g) => save.favorites.includes(g.id)),
    [save.favorites]
  );

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GAMES_CATALOG.filter((g) => {
      const catOk = category === 'All' || g.categories.includes(category);
      const searchOk =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.shortDesc.toLowerCase().includes(q) ||
        g.categories.some((c) => c.toLowerCase().includes(q));
      return catOk && searchOk;
    });
  }, [category, search]);

  const handleQuickPlay = () => {
    sound.click();
    if (save.lastPlayed) {
      onPlayGame(save.lastPlayed);
    } else {
      onPlayGame('jigsaw');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean Single-Row Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b-2 border-sky-200/70 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setCategory('All');
              setSearch('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="./icon.svg"
              alt="Puzzle World logo"
              className="w-9 h-9 rounded-xl shadow-sm shrink-0"
            />
            <span className="font-display text-2xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-orange-500 bg-clip-text text-transparent">
              Puzzle World
            </span>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-bold text-slate-600">
            <a href="#favorites" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
              Favorites
            </a>
            <a href="#games" className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0">
              All Games
            </a>
            <button
              onClick={() => {
                sound.click();
                setCategory('Kids');
                document.getElementById('games')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kids
            </button>
            <button
              onClick={() => {
                sound.click();
                setCategory('Brain Training');
                document.getElementById('games')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Brain Training
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              onClick={onToggleMute}
              aria-label={save.muted ? 'Unmute sounds' : 'Mute sounds'}
              title={save.muted ? 'Unmute sounds' : 'Mute sounds'}
              className="btn-3d p-2.5 rounded-2xl bg-sky-100 text-blue-700 shadow-[0_3px_0_#BAE6FD] cursor-pointer"
            >
              {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="btn-3d hidden sm:inline-flex p-2.5 rounded-2xl bg-sky-100 text-blue-700 shadow-[0_3px_0_#BAE6FD] cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-14 space-y-8">
        {/* Hero Banner */}
        <section className="relative rounded-[2rem] overflow-hidden shadow-[0_12px_0_rgba(37,99,235,0.18)] border-4 border-white bg-sky-300">
          <img
            src={HERO_BANNER_IMAGE}
            alt="Colorful 3D cartoon Puzzle World island with rainbow and building blocks"
            referrerPolicy="no-referrer"
            className="w-full h-[260px] sm:h-[320px] lg:h-[350px] object-cover object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-blue-900/80 via-blue-700/45 to-transparent" />
          <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10 lg:p-12 max-w-2xl">
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight drop-shadow-md text-balance">
              Play 15 Fun Cartoon Puzzles!
            </h1>
            <p className="mt-3 text-sky-50 font-semibold text-sm sm:text-base max-w-lg drop-shadow-sm leading-relaxed">
              Colorful games for kids and curious minds. Earn stars, beat your high scores, and play offline anytime.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={handleQuickPlay}
                className="btn-3d inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-yellow-400 text-slate-900 font-display font-bold text-base sm:text-lg shadow-[0_5px_0_#CA8A04] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-slate-900" />
                {save.lastPlayed ? 'Continue Playing' : 'Start Playing'}
              </button>
              <a
                href="#games"
                onClick={() => sound.click()}
                className="btn-3d inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/95 text-blue-700 font-display font-bold text-base shadow-[0_5px_0_rgba(30,58,138,0.2)] cursor-pointer whitespace-nowrap"
              >
                Browse Games
              </a>
            </div>
          </div>
        </section>

        {/* Compact Progress Strip */}
        <section className="grid grid-cols-3 gap-3 sm:gap-5 tabular-nums">
          <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-yellow-200 shadow-[0_6px_0_rgba(250,204,21,0.3)] flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-yellow-400 text-slate-900 flex items-center justify-center shrink-0 shadow-[0_3px_0_#CA8A04]">
              <Star className="w-6 h-6 fill-white text-amber-700" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-500">Total Stars</div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900">{totalStars}</div>
            </div>
          </div>
          <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-purple-200 shadow-[0_6px_0_rgba(168,85,247,0.22)] flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-purple-500 text-white flex items-center justify-center shrink-0 shadow-[0_3px_0_#6D28D9]">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-500">Levels Won</div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900">{totalWins}</div>
            </div>
          </div>
          <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-sky-200 shadow-[0_6px_0_rgba(14,165,233,0.22)] flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-[0_3px_0_#1D4ED8]">
              <Play className="w-6 h-6 fill-white" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-slate-500">Games Played</div>
              <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900">{totalPlays}</div>
            </div>
          </div>
        </section>

        {/* Favorite Games Section */}
        {favoriteGames.length > 0 && (
          <section id="favorites" className="scroll-mt-20 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Favorite Games
              </h2>
              <span className="text-sm font-bold text-slate-500 tabular-nums">
                {favoriteGames.length} saved
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {favoriteGames.map((game) => (
                <GameCard
                  key={`fav-${game.id}`}
                  game={game}
                  stars={save.games[game.id].totalStars}
                  bestScore={save.games[game.id].bestScore}
                  isFavorite={true}
                  onPlay={() => {
                    sound.click();
                    onPlayGame(game.id);
                  }}
                  onToggleFavorite={() => {
                    sound.pop();
                    onToggleFavorite(game.id);
                  }}
                />
              ))}
            </div>
          </section>
        )}

        {/* Search + Category Filters + All Games Grid */}
        <section id="games" className="scroll-mt-20 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Explore All 15 Games
            </h2>
            <div className="relative w-full lg:w-80">
              <Search className="w-5 h-5 text-blue-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search games..."
                aria-label="Search puzzle games"
                className="w-full pl-11 pr-9 py-3 rounded-2xl bg-white border-2 border-sky-200 focus:border-blue-500 focus:outline-none text-slate-800 font-bold text-sm shadow-sm"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {ALL_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    sound.click();
                    setCategory(cat);
                  }}
                  className={`btn-3d px-4 py-2 rounded-2xl font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-purple-600 text-white shadow-[0_4px_0_#5B21B6]'
                      : 'bg-white text-slate-700 border-2 border-sky-100 shadow-[0_3px_0_rgba(148,163,184,0.22)] hover:border-purple-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Games Grid */}
          {filteredGames.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border-2 border-sky-200">
              <p className="font-display text-2xl font-bold text-slate-700 mb-2">
                No games match &ldquo;{search}&rdquo;
              </p>
              <button
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
                className="btn-3d mt-3 px-5 py-2.5 rounded-2xl bg-blue-600 text-white font-display font-bold shadow-[0_4px_0_#1D4ED8] cursor-pointer"
              >
                Show All Games
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  stars={save.games[game.id].totalStars}
                  bestScore={save.games[game.id].bestScore}
                  isFavorite={save.favorites.includes(game.id)}
                  onPlay={() => {
                    sound.click();
                    onPlayGame(game.id);
                  }}
                  onToggleFavorite={() => {
                    sound.pop();
                    onToggleFavorite(game.id);
                  }}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t-2 border-sky-200/70 bg-white/80 py-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm font-semibold text-slate-600">
          <div>
            Puzzle World · Offline-ready games with progress saved on your device.
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowResetModal(true)}
              className="inline-flex items-center gap-1.5 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Progress
            </button>
          </div>
        </div>
      </footer>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-2xl bg-amber-500 px-4 py-2 text-xs font-display font-bold text-white shadow-lg">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>Offline Mode · Ready to play saved games</span>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="animate-pop-in w-full max-w-sm bg-white rounded-3xl p-6 text-center border-2 border-rose-200 shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-slate-900 mb-2">Reset All Progress?</h3>
            <p className="text-slate-600 text-sm font-semibold mb-6">
              This will clear your stars, high scores, unlocked levels, and favorites on this device.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="btn-3d flex-1 py-2.5 rounded-2xl bg-slate-100 text-slate-700 font-display font-bold shadow-[0_3px_0_#CBD5E1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  sound.click();
                  onResetProgress();
                  setShowResetModal(false);
                }}
                className="btn-3d flex-1 py-2.5 rounded-2xl bg-rose-600 text-white font-display font-bold shadow-[0_3px_0_#BE123C] cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface GameCardProps {
  game: GameMeta;
  stars: number;
  bestScore: number;
  isFavorite: boolean;
  onPlay: () => void;
  onToggleFavorite: () => void;
}

const GameCard: React.FC<GameCardProps> = ({
  game,
  stars,
  bestScore,
  isFavorite,
  onPlay,
  onToggleFavorite,
}) => {
  return (
    <article className="card-3d group bg-white rounded-3xl overflow-hidden border-2 border-sky-100 shadow-[0_8px_0_rgba(37,99,235,0.12)] flex flex-col">
      <div className="relative cursor-pointer" onClick={onPlay}>
        <GameThumbnail game={game} />
        <button
          type="button"
          aria-label={isFavorite ? `Remove ${game.name} from favorites` : `Add ${game.name} to favorites`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className={`absolute top-3 right-3 p-2.5 rounded-full shadow-md transition-transform active:scale-90 cursor-pointer ${
            isFavorite ? 'bg-white text-rose-500' : 'bg-white/85 text-slate-400 hover:text-rose-500'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-xl font-bold text-slate-900 leading-snug">
            {game.name}
          </h3>
          {stars > 0 && (
            <span className="inline-flex items-center gap-0.5 text-sm font-display font-bold text-amber-600 shrink-0 tabular-nums">
              <Star className="w-4 h-4 fill-yellow-400 text-amber-500" />
              {stars}
            </span>
          )}
        </div>

        <p className="mt-1 text-xs font-bold text-slate-500 leading-relaxed flex-1">
          {game.shortDesc}
        </p>

        <div className="mt-2.5 text-xs font-bold text-slate-400 flex items-center gap-1.5 tabular-nums">
          <span>{game.categories[0]}</span>
          {bestScore > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-blue-600">Best {bestScore}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onPlay}
          style={{ boxShadow: `0 4px 0 ${game.accentLip}` }}
          className={`btn-3d mt-3.5 w-full py-2.5 rounded-2xl bg-gradient-to-b ${game.accentBg} text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer`}
        >
          <Play className="w-4 h-4 fill-white" />
          Play
        </button>
      </div>
    </article>
  );
};
