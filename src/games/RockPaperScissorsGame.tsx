import { useCallback, useEffect, useState } from 'react';
import { FileText, Hexagon, Scissors } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface RPSGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

type Choice = 'rock' | 'paper' | 'scissors';
type RpsMode = 'best5' | 'endless';

const CHOICES: Array<{ id: Choice; label: string; keyHint: string; beats: Choice }> = [
  { id: 'rock', label: 'Rock', keyHint: '1', beats: 'scissors' },
  { id: 'paper', label: 'Paper', keyHint: '2', beats: 'rock' },
  { id: 'scissors', label: 'Scissors', keyHint: '3', beats: 'paper' },
];

function ChoiceIcon({ choice, className }: { choice: Choice; className?: string }) {
  if (choice === 'rock') return <Hexagon className={className} />;
  if (choice === 'paper') return <FileText className={className} />;
  return <Scissors className={className} />;
}

export function RockPaperScissorsGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: RPSGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [mode, setMode] = useState<RpsMode>('best5');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [playerWins, setPlayerWins] = useState(0);
  const [cpuWins, setCpuWins] = useState(0);
  const [round, setRound] = useState(1);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const [playerChoice, setPlayerChoice] = useState<Choice | null>(null);
  const [cpuChoice, setCpuChoice] = useState<Choice | null>(null);
  const [outcome, setOutcome] = useState<'win' | 'lose' | 'tie' | null>(null);

  const resetMatch = useCallback(() => {
    setScore(0);
    setStreak(0);
    setPlayerWins(0);
    setCpuWins(0);
    setRound(1);
    setElapsedSeconds(0);
    setIsNewBest(false);
    setPlayerChoice(null);
    setCpuChoice(null);
    setOutcome(null);
  }, []);

  const startGame = useCallback(() => {
    soundEngine.unlockAndStartMusic();
    soundEngine.playSfx('click');
    resetMatch();
    setPhase('PLAYING');
  }, [resetMatch]);

  const togglePause = useCallback(() => {
    setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : p === 'PAUSED' ? 'PLAYING' : p));
    soundEngine.playSfx('click');
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const playStrike = useCallback(
    (choice: Choice) => {
      if (phase !== 'PLAYING') return;
      const cpu = CHOICES[Math.floor(Math.random() * CHOICES.length)].id;
      setPlayerChoice(choice);
      setCpuChoice(cpu);

      const meta = CHOICES.find((c) => c.id === choice)!;
      let res: 'win' | 'lose' | 'tie' = 'tie';
      if (choice === cpu) res = 'tie';
      else if (meta.beats === cpu) res = 'win';
      else res = 'lose';

      setOutcome(res);

      let nextScore = score;
      let nextPlayerWins = playerWins;
      let nextCpuWins = cpuWins;

      if (res === 'win') {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        nextPlayerWins += 1;
        setPlayerWins(nextPlayerWins);
        nextScore += 100 + (nextStreak - 1) * 35;
        setScore(nextScore);
        soundEngine.playSfx(nextStreak > 1 ? 'combo' : 'win');
      } else if (res === 'lose') {
        setStreak(0);
        nextCpuWins += 1;
        setCpuWins(nextCpuWins);
        soundEngine.playSfx('hit');
      } else {
        nextScore += 25;
        setScore(nextScore);
        soundEngine.playSfx('move');
      }

      const endBest5 = mode === 'best5' && round >= 5;
      const endEndless = mode === 'endless' && res === 'lose';

      if (endBest5 || endEndless) {
        if (nextScore > highScore) {
          setIsNewBest(true);
          onUpdateHighScore(nextScore);
        }
        window.setTimeout(() => {
          setPhase('GAME_OVER');
        }, 750);
      } else {
        setRound((r) => r + 1);
      }
    },
    [cpuWins, highScore, mode, onUpdateHighScore, phase, playerWins, round, score, streak]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'PLAYING') return;
      if (e.key === '1') playStrike('rock');
      else if (e.key === '2') playStrike('paper');
      else if (e.key === '3') playStrike('scissors');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, playStrike]);

  return (
    <GameShell
      title="Pulse Clash"
      subtitle="Rock Paper Scissors"
      phase={phase}
      score={score}
      highScore={Math.max(highScore, score)}
      elapsedSeconds={elapsedSeconds}
      isNewBest={isNewBest}
      sfxMuted={sfxMuted}
      musicMuted={musicMuted}
      onToggleSfx={onToggleSfx}
      onToggleMusic={onToggleMusic}
      onStart={startGame}
      onPauseToggle={togglePause}
      onRestart={startGame}
      onExit={onExit}
      instructions="Select Rock, Paper, or Scissors to clash against the synthetic challenger. Chain consecutive wins for streak bonus multipliers."
      controlsHint="Click strike cards or press keys 1, 2, 3"
      titleSetupSlot={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setMode('best5')}
            className={`px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              mode === 'best5'
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-[#0A0E18] text-slate-400 hover:text-slate-200'
            }`}
          >
            Best of 5 Rounds
          </button>
          <button
            type="button"
            onClick={() => setMode('endless')}
            className={`px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              mode === 'endless'
                ? 'border-purple-400 bg-purple-500/15 text-purple-200'
                : 'border-slate-700 bg-[#0A0E18] text-slate-400 hover:text-slate-200'
            }`}
          >
            Survival Streak
          </button>
        </div>
      }
      extraHud={
        <>
          <div className="h-7 w-px bg-slate-800 hidden sm:block" aria-hidden="true" />
          <div className="text-center hidden sm:block">
            <div className="text-[11px] text-slate-400">Streak</div>
            <div className="font-mono-tabular text-base sm:text-lg font-bold text-purple-300 leading-tight">
              x{streak}
            </div>
          </div>
        </>
      }
      gameOverSummary={
        <div className="my-4">
          <p className="text-sm text-slate-300 mb-4">
            {mode === 'endless'
              ? `Survival run ended after ${playerWins} victories.`
              : playerWins > cpuWins
              ? 'Series Victory! You outread the AI.'
              : playerWins === cpuWins
              ? 'Series Tied — evenly matched.'
              : 'AI took this series.'}
          </p>
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#080B13] border border-slate-800">
            <div>
              <div className="text-xs text-slate-400">Score</div>
              <div className="font-mono-tabular text-lg font-bold text-cyan-300">{score}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Your Wins</div>
              <div className="font-mono-tabular text-lg font-bold text-emerald-300">{playerWins}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">AI Wins</div>
              <div className="font-mono-tabular text-lg font-bold text-purple-300">{cpuWins}</div>
            </div>
          </div>
        </div>
      }
    >
      <div className="w-full max-w-xl flex flex-col items-center gap-6">
        {/* Duel Arena Display */}
        <div className="w-full bg-[#0A0E18] border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(168,85,247,0.12)]">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-6">
            <span>
              {mode === 'best5' ? `Round ${Math.min(round, 5)} of 5` : `Survival Round ${round}`}
            </span>
            <span className="font-mono-tabular">
              You {playerWins} · AI {cpuWins}
            </span>
          </div>

          <div className="grid grid-cols-3 items-center gap-4 text-center">
            {/* Player Side */}
            <div className="flex flex-col items-center gap-2">
              <div
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border flex items-center justify-center transition-all ${
                  outcome === 'win'
                    ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_24px_rgba(0,210,255,0.3)]'
                    : 'border-slate-700 bg-[#111626]'
                }`}
              >
                {playerChoice ? (
                  <ChoiceIcon choice={playerChoice} className="w-11 h-11 text-cyan-300" />
                ) : (
                  <span className="text-xs text-slate-500">Choose</span>
                )}
              </div>
              <span className="text-xs font-medium text-cyan-300">
                You {playerChoice ? `· ${playerChoice}` : ''}
              </span>
            </div>

            {/* Center VS / Result */}
            <div className="flex flex-col items-center justify-center">
              {outcome ? (
                <div
                  className={`font-display text-lg sm:text-xl font-bold ${
                    outcome === 'win'
                      ? 'text-cyan-300'
                      : outcome === 'lose'
                      ? 'text-rose-400'
                      : 'text-purple-300'
                  }`}
                >
                  {outcome === 'win' ? 'Victory!' : outcome === 'lose' ? 'Defeat' : 'Tie'}
                </div>
              ) : (
                <div className="font-display text-xl font-bold text-slate-500">VS</div>
              )}
            </div>

            {/* CPU Side */}
            <div className="flex flex-col items-center gap-2">
              <div
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border flex items-center justify-center transition-all ${
                  outcome === 'lose'
                    ? 'border-purple-400 bg-purple-500/15 shadow-[0_0_24px_rgba(168,85,247,0.3)]'
                    : 'border-slate-700 bg-[#111626]'
                }`}
              >
                {cpuChoice ? (
                  <ChoiceIcon choice={cpuChoice} className="w-11 h-11 text-purple-300" />
                ) : (
                  <span className="text-xs text-slate-500">Waiting</span>
                )}
              </div>
              <span className="text-xs font-medium text-purple-300">
                Challenger {cpuChoice ? `· ${cpuChoice}` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Strike Selector Buttons */}
        <div className="w-full grid grid-cols-3 gap-3 sm:gap-4">
          {CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => playStrike(c.id)}
              disabled={phase !== 'PLAYING'}
              className="group bg-[#0E1322] hover:bg-[#141B30] border border-slate-700/80 hover:border-cyan-400/70 rounded-2xl p-4 sm:p-5 flex flex-col items-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <ChoiceIcon
                choice={c.id}
                className="w-8 h-8 sm:w-9 sm:h-9 text-cyan-300 group-hover:scale-110 transition-transform"
              />
              <div className="text-sm font-display font-semibold text-white">{c.label}</div>
              <div className="text-[11px] font-mono-tabular text-slate-400">Key {c.keyHint}</div>
            </button>
          ))}
        </div>
      </div>
    </GameShell>
  );
}
