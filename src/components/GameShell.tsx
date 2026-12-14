import { ReactNode } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX, Music } from 'lucide-react';
import { GamePhase } from '../types/game';

interface GameShellProps {
  title: string;
  subtitle: string;
  phase: GamePhase;
  score: number;
  highScore: number;
  elapsedSeconds: number;
  isNewBest?: boolean;
  canPause?: boolean;
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onStart: () => void;
  onPauseToggle?: () => void;
  onRestart: () => void;
  onExit: () => void;
  instructions: string;
  controlsHint: string;
  extraHud?: ReactNode;
  titleSetupSlot?: ReactNode;
  gameOverSummary?: ReactNode;
  children: ReactNode;
}

export function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GameShell({
  title,
  subtitle,
  phase,
  score,
  highScore,
  elapsedSeconds,
  isNewBest = false,
  canPause = true,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
  onStart,
  onPauseToggle,
  onRestart,
  onExit,
  instructions,
  controlsHint,
  extraHud,
  titleSetupSlot,
  gameOverSummary,
  children,
}: GameShellProps) {
  return (
    <div className="min-h-screen bg-[#06070B] text-slate-100 flex flex-col">
      {/* Top Game HUD Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0A0C14]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Exit + Game Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700/80 bg-[#111524] text-slate-200 hover:text-white hover:border-cyan-400/60 transition-colors text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-cyan-400" />
              <span>Lobby</span>
            </button>
            <div className="min-w-0 hidden sm:block">
              <h1 className="font-display text-base sm:text-lg font-bold text-white truncate leading-tight">
                {title}
              </h1>
              <p className="text-xs text-slate-400 truncate">{subtitle}</p>
            </div>
          </div>

          {/* Center: Live Metrics */}
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="text-center">
              <div className="text-[11px] text-slate-400">Score</div>
              <div className="font-mono-tabular text-base sm:text-lg font-bold text-cyan-300 leading-tight">
                {score}
              </div>
            </div>
            <div className="h-7 w-px bg-slate-800" aria-hidden="true" />
            <div className="text-center">
              <div className="text-[11px] text-slate-400">Time</div>
              <div className="font-mono-tabular text-base sm:text-lg font-bold text-slate-100 leading-tight">
                {formatTime(elapsedSeconds)}
              </div>
            </div>
            <div className="h-7 w-px bg-slate-800 hidden xs:block" aria-hidden="true" />
            <div className="text-center hidden xs:block">
              <div className="text-[11px] text-slate-400">Best</div>
              <div className="font-mono-tabular text-base sm:text-lg font-bold text-purple-300 leading-tight">
                {highScore}
              </div>
            </div>
            {extraHud}
          </div>

          {/* Right: Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {phase !== 'TITLE_MENU' && canPause && onPauseToggle && phase !== 'GAME_OVER' && (
              <button
                type="button"
                onClick={onPauseToggle}
                aria-label={phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700/80 bg-[#111524] hover:border-purple-400/60 text-slate-200 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                {phase === 'PAUSED' ? (
                  <>
                    <Play className="w-4 h-4 text-cyan-400" />
                    <span className="hidden md:inline">Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 text-purple-400" />
                    <span className="hidden md:inline">Pause</span>
                  </>
                )}
              </button>
            )}
            {phase !== 'TITLE_MENU' && (
              <button
                type="button"
                onClick={onRestart}
                aria-label="Restart game"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700/80 bg-[#111524] hover:border-cyan-400/60 text-slate-200 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 text-cyan-400" />
                <span className="hidden md:inline">Restart</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleSfx}
              aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={sfxMuted ? 'Unmute SFX' : 'Mute SFX'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                sfxMuted
                  ? 'border-slate-800 bg-[#0B0E18] text-slate-500'
                  : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
              }`}
            >
              {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={musicMuted ? 'Unmute background music' : 'Mute background music'}
              title={musicMuted ? 'Play Music' : 'Mute Music'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                musicMuted
                  ? 'border-slate-800 bg-[#0B0E18] text-slate-500'
                  : 'border-purple-500/40 bg-purple-500/10 text-purple-300'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Play Viewport */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 relative">
        <div className="w-full max-w-4xl relative flex flex-col items-center">
          {/* Playfield */}
          <div className="w-full flex flex-col items-center justify-center relative">
            {children}

            {/* Title Menu Overlay */}
            {phase === 'TITLE_MENU' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#06070B]/88 backdrop-blur-md rounded-2xl border border-slate-800/80">
                <div className="max-w-md w-full bg-[#0E121E] border border-slate-700/70 rounded-2xl p-6 sm:p-7 text-center shadow-2xl">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-1">
                    {title}
                  </h2>
                  <p className="text-sm text-cyan-300 mb-4">{subtitle}</p>
                  <p className="text-sm text-slate-300 leading-relaxed mb-4">{instructions}</p>
                  <div className="text-xs text-slate-400 mb-5 py-2.5 px-3 rounded-lg bg-[#080B13] border border-slate-800/80">
                    Controls: {controlsHint}
                  </div>
                  {titleSetupSlot && <div className="mb-5">{titleSetupSlot}</div>}
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={onStart}
                      className="glow-btn-primary px-7 py-3 rounded-xl font-display font-semibold text-white text-sm sm:text-base whitespace-nowrap cursor-pointer inline-flex items-center gap-2"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Start Game</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExit}
                      className="px-5 py-3 rounded-xl border border-slate-700 bg-[#131828] hover:border-slate-500 text-slate-200 text-sm font-medium whitespace-nowrap cursor-pointer"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Pause Overlay */}
            {phase === 'PAUSED' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#06070B]/85 backdrop-blur-md rounded-2xl">
                <div className="max-w-sm w-full bg-[#0E121E] border border-slate-700/70 rounded-2xl p-6 text-center shadow-2xl">
                  <h2 className="font-display text-2xl font-bold text-white mb-2">Game Paused</h2>
                  <p className="text-sm text-slate-400 mb-6">
                    Current score: <span className="font-mono-tabular text-cyan-300 font-semibold">{score}</span>
                  </p>
                  <div className="flex flex-col gap-2.5">
                    {onPauseToggle && (
                      <button
                        type="button"
                        onClick={onPauseToggle}
                        className="glow-btn-primary w-full py-2.5 rounded-xl font-display font-semibold text-white text-sm cursor-pointer"
                      >
                        Resume
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onRestart}
                      className="w-full py-2.5 rounded-xl border border-slate-700 bg-[#131828] hover:border-cyan-400/50 text-slate-200 text-sm font-medium cursor-pointer"
                    >
                      Restart
                    </button>
                    <button
                      type="button"
                      onClick={onExit}
                      className="w-full py-2.5 rounded-xl border border-slate-800 bg-transparent hover:bg-slate-900 text-slate-400 hover:text-slate-200 text-sm font-medium cursor-pointer"
                    >
                      Exit to Lobby
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Game Over Overlay */}
            {phase === 'GAME_OVER' && (
              <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-[#06070B]/88 backdrop-blur-md rounded-2xl">
                <div className="max-w-md w-full bg-[#0E121E] border border-purple-500/40 rounded-2xl p-6 sm:p-7 text-center shadow-2xl">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-400/30 mb-3">
                    <Trophy className="w-6 h-6 text-cyan-300" />
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-1">
                    {isNewBest ? 'New High Score!' : 'Game Over'}
                  </h2>
                  {gameOverSummary ? (
                    <div className="mb-5">{gameOverSummary}</div>
                  ) : (
                    <div className="grid grid-cols-3 gap-3 my-5 p-3.5 rounded-xl bg-[#080B13] border border-slate-800">
                      <div>
                        <div className="text-xs text-slate-400">Score</div>
                        <div className="font-mono-tabular text-lg font-bold text-cyan-300">{score}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Best</div>
                        <div className="font-mono-tabular text-lg font-bold text-purple-300">{highScore}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Time</div>
                        <div className="font-mono-tabular text-lg font-bold text-slate-200">
                          {formatTime(elapsedSeconds)}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={onRestart}
                      className="glow-btn-primary px-7 py-3 rounded-xl font-display font-semibold text-white text-sm sm:text-base whitespace-nowrap cursor-pointer inline-flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Play Again</span>
                    </button>
                    <button
                      type="button"
                      onClick={onExit}
                      className="px-5 py-3 rounded-xl border border-slate-700 bg-[#131828] hover:border-slate-500 text-slate-200 text-sm font-medium whitespace-nowrap cursor-pointer"
                    >
                      Exit
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
