import { useCallback, useEffect, useMemo, useState } from 'react';
import { Gamepad2, Music, Play, Search, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { motion } from 'motion/react';
import { GameCoverArt } from './components/GameCoverArt';
import { GAMES } from './data/games';
import { BubbleShooterGame } from './games/BubbleShooterGame';
import { FlappyGame } from './games/FlappyGame';
import { MemoryGame } from './games/MemoryGame';
import { NumberPuzzleGame } from './games/NumberPuzzleGame';
import { RacingGame } from './games/RacingGame';
import { RockPaperScissorsGame } from './games/RockPaperScissorsGame';
import { SnakeGame } from './games/SnakeGame';
import { TicTacToeGame } from './games/TicTacToeGame';
import { GameCategory, GameId } from './types/game';
import { soundEngine } from './utils/audio';
import {
  HighScoreMap,
  loadAudioPrefs,
  loadHighScores,
  saveAudioPrefs,
  saveHighScore,
} from './utils/storage';

const CATEGORIES: GameCategory[] = ['All', 'Arcade', 'Strategy', 'Puzzle', 'Racing'];

export default function App() {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<GameCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [highScores, setHighScores] = useState<HighScoreMap>(() => loadHighScores());
  const [sfxMuted, setSfxMuted] = useState(() => loadAudioPrefs().sfxMuted);
  const [musicMuted, setMusicMuted] = useState(() => loadAudioPrefs().musicMuted);

  useEffect(() => {
    soundEngine.setPrefs(sfxMuted, musicMuted);
    saveAudioPrefs({ sfxMuted, musicMuted });
  }, [sfxMuted, musicMuted]);

  const handleToggleSfx = useCallback(() => {
    soundEngine.unlockAndStartMusic();
    setSfxMuted((prev) => {
      const next = !prev;
      if (!next) {
        soundEngine.setPrefs(false, musicMuted);
        soundEngine.playSfx('click');
      }
      return next;
    });
  }, [musicMuted]);

  const handleToggleMusic = useCallback(() => {
    setMusicMuted((prev) => {
      const next = !prev;
      soundEngine.setPrefs(sfxMuted, next);
      if (!next) {
        soundEngine.unlockAndStartMusic();
        soundEngine.playSfx('click');
      }
      return next;
    });
  }, [sfxMuted]);

  const handleLaunchGame = useCallback((id: GameId) => {
    soundEngine.unlockAndStartMusic();
    soundEngine.playSfx('click');
    setActiveGame(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExitGame = useCallback(() => {
    soundEngine.playSfx('click');
    setActiveGame(null);
  }, []);

  const handleUpdateHighScore = useCallback((gameId: GameId, score: number) => {
    setHighScores(saveHighScore(gameId, score));
  }, []);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES.filter((game) => {
      const matchesCat = selectedCategory === 'All' || game.category === selectedCategory;
      const matchesQuery =
        q.length === 0 ||
        game.title.toLowerCase().includes(q) ||
        game.subtitle.toLowerCase().includes(q) ||
        game.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  const featuredGame = GAMES[0];
  const totalScore = useMemo(
    () => Object.values(highScores).reduce((sum, val) => sum + val, 0),
    [highScores]
  );

  // Render active playable game view
  if (activeGame) {
    const commonProps = {
      onExit: handleExitGame,
      highScore: highScores[activeGame] || 0,
      onUpdateHighScore: (s: number) => handleUpdateHighScore(activeGame, s),
      sfxMuted,
      musicMuted,
      onToggleSfx: handleToggleSfx,
      onToggleMusic: handleToggleMusic,
    };

    switch (activeGame) {
      case 'snake':
        return <SnakeGame {...commonProps} />;
      case 'tictactoe':
        return <TicTacToeGame {...commonProps} />;
      case 'rps':
        return <RockPaperScissorsGame {...commonProps} />;
      case 'memory':
        return <MemoryGame {...commonProps} />;
      case 'puzzle':
        return <NumberPuzzleGame {...commonProps} />;
      case 'flappy':
        return <FlappyGame {...commonProps} />;
      case 'racing':
        return <RacingGame {...commonProps} />;
      case 'bubble':
        return <BubbleShooterGame {...commonProps} />;
    }
  }

  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100 flex flex-col">
      {/* Subtle Ambient Arena Backlight */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-48 left-1/4 w-[640px] h-[420px] rounded-full bg-blue-600/10 blur-[140px]" />
        <div className="absolute top-1/3 right-1/5 w-[520px] h-[400px] rounded-full bg-purple-600/10 blur-[150px]" />
      </div>

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#06070B]/90 backdrop-blur-md">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark + Custom Logo */}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
          >
            <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-[0_0_18px_rgba(59,130,246,0.45)]">
              <Gamepad2 className="w-5 h-5 text-white" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-wide text-white">
              GAME<span className="text-cyan-400">VERSE</span>
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  soundEngine.playSfx('click');
                  setSelectedCategory(cat);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'border-cyan-400 text-white'
                    : 'border-transparent hover:text-slate-100'
                }`}
              >
                {cat === 'All' ? 'All Games' : cat}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Launch Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                const pool = filteredGames.length > 0 ? filteredGames : GAMES;
                const randomGame = pool[Math.floor(Math.random() * pool.length)];
                handleLaunchGame(randomGame.id);
              }}
              className="glow-btn-primary px-4 py-2 rounded-lg font-display font-semibold text-xs sm:text-sm text-white whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Quick Play</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 flex flex-col gap-8">
        {/* Featured Spotlight Banner */}
        <section aria-label="Featured Game Spotlight">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl overflow-hidden bg-[#0D101B] border border-slate-800/90 shadow-2xl">
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div>
                <div className="text-xs font-medium text-cyan-300 mb-2">
                  Featured Arena · {featuredGame.category} · {featuredGame.players}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight leading-[1.1] mb-3 [text-wrap:balance]">
                  {featuredGame.title}
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
                  {featuredGame.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => handleLaunchGame(featuredGame.id)}
                  className="glow-btn-primary px-7 py-3 rounded-xl font-display font-semibold text-white text-sm sm:text-base whitespace-nowrap cursor-pointer inline-flex items-center gap-2.5"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play Now</span>
                </button>
                <div className="flex items-center gap-4 text-xs sm:text-sm text-slate-400">
                  <span>
                    Best Score:{' '}
                    <strong className="font-mono-tabular text-purple-300">
                      {highScores[featuredGame.id]}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Total Portal Score:{' '}
                    <strong className="font-mono-tabular text-cyan-300">{totalScore}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 relative min-h-[220px] sm:min-h-[280px] lg:min-h-[340px]">
              <GameCoverArt
                id={featuredGame.id}
                title={featuredGame.title}
                coverImage={featuredGame.coverImage}
                className="w-full h-full"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0D101B] via-[#0D101B]/25 to-transparent hidden lg:block"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D101B] via-transparent to-transparent lg:hidden"
                aria-hidden="true"
              />
            </div>
          </div>
        </section>

        {/* Launcher Filter, Search & Audio Toolbar */}
        <section
          aria-label="Game Library Controls"
          className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-[#0B0E17] border border-slate-800/80 rounded-2xl p-3.5 sm:p-4"
        >
          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    soundEngine.playSfx('click');
                    setSelectedCategory(category);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-blue-600/90 to-purple-600/90 text-white shadow-[0_0_16px_rgba(59,130,246,0.3)]'
                      : 'bg-[#121625] text-slate-400 hover:text-slate-100 hover:bg-[#171D30]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Search + Audio Mute Toggles */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search games..."
                aria-label="Search games"
                className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#070910] border border-slate-800 focus:border-cyan-400 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleSfx}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  sfxMuted
                    ? 'border-slate-800 bg-[#080A11] text-slate-500 hover:text-slate-300'
                    : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/15'
                }`}
              >
                {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>SFX {sfxMuted ? 'Muted' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMusic}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  musicMuted
                    ? 'border-slate-800 bg-[#080A11] text-slate-500 hover:text-slate-300'
                    : 'border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/15'
                }`}
              >
                <Music className="w-4 h-4" />
                <span>Music {musicMuted ? 'Muted' : 'On'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Game Library Grid */}
        <section aria-label="Playable Games Collection">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {selectedCategory === 'All' ? 'All Games' : `${selectedCategory} Games`}
            </h2>
            <span className="text-xs sm:text-sm text-slate-400 font-mono-tabular">
              {filteredGames.length} {filteredGames.length === 1 ? 'title' : 'titles'}
            </span>
          </div>

          {filteredGames.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0B0E17] p-12 text-center">
              <p className="text-base text-slate-300 mb-4">
                No games matched "{searchQuery}".
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="glow-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
              >
                Show All Games
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGames.map((game, index) => {
                const best = highScores[game.id] || 0;
                return (
                  <motion.article
                    key={game.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(index * 0.03, 0.18),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group glow-card-hover rounded-2xl overflow-hidden bg-[#0D111C] border border-slate-800/90 flex flex-col"
                  >
                    {/* Large 16:9 Game Cover */}
                    <div className="relative aspect-video w-full overflow-hidden bg-[#070910]">
                      <GameCoverArt
                        id={game.id}
                        title={game.title}
                        coverImage={game.coverImage}
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D111C] via-transparent to-transparent opacity-80"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Card Details */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                          <span>
                            {game.category} · {game.players}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono-tabular text-purple-300">
                            <Trophy className="w-3.5 h-3.5" />
                            Best {best}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                          {game.title}
                        </h3>
                        <p className="text-xs text-cyan-400/90 mb-2">{game.subtitle}</p>
                        <p className="text-sm text-slate-400 leading-relaxed line-clamp-2">
                          {game.description}
                        </p>
                      </div>

                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleLaunchGame(game.id)}
                          className="glow-btn-primary w-full py-2.5 px-4 rounded-xl font-display font-semibold text-sm text-white whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-2"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Play Now</span>
                        </button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
