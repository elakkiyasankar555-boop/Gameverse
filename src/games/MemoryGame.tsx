import { useCallback, useEffect, useState } from 'react';
import {
  Anchor,
  Atom,
  Award,
  Compass,
  Cpu,
  Crosshair,
  Flame,
  Gem,
  Orbit,
  Rocket,
  Shield,
  Zap,
} from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface MemoryGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

const SYMBOLS = [
  { key: 'zap', Icon: Zap, color: 'text-cyan-300' },
  { key: 'shield', Icon: Shield, color: 'text-purple-300' },
  { key: 'rocket', Icon: Rocket, color: 'text-sky-300' },
  { key: 'cpu', Icon: Cpu, color: 'text-violet-300' },
  { key: 'atom', Icon: Atom, color: 'text-cyan-300' },
  { key: 'compass', Icon: Compass, color: 'text-fuchsia-300' },
  { key: 'gem', Icon: Gem, color: 'text-blue-300' },
  { key: 'flame', Icon: Flame, color: 'text-purple-300' },
  { key: 'orbit', Icon: Orbit, color: 'text-cyan-300' },
  { key: 'crosshair', Icon: Crosshair, color: 'text-violet-300' },
  { key: 'anchor', Icon: Anchor, color: 'text-sky-300' },
  { key: 'award', Icon: Award, color: 'text-fuchsia-300' },
];

interface CardItem {
  uid: number;
  symbolKey: string;
  matched: boolean;
}

export function MemoryGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: MemoryGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [pairCount, setPairCount] = useState<8 | 12>(8);
  const [cards, setCards] = useState<CardItem[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const buildDeck = useCallback((pairs: 8 | 12) => {
    const selected = SYMBOLS.slice(0, pairs);
    const doubled = [...selected, ...selected].map((sym, idx) => ({
      uid: idx,
      symbolKey: sym.key,
      matched: false,
    }));
    for (let i = doubled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
    }
    return doubled;
  }, []);

  const resetGame = useCallback(
    (pairs: 8 | 12 = pairCount) => {
      setCards(buildDeck(pairs));
      setFlippedIndices([]);
      setLocked(false);
      setMoves(0);
      setCombo(0);
      setScore(0);
      setElapsedSeconds(0);
      setIsNewBest(false);
    },
    [buildDeck, pairCount]
  );

  const startGame = useCallback(() => {
    soundEngine.unlockAndStartMusic();
    soundEngine.playSfx('click');
    resetGame(pairCount);
    setPhase('PLAYING');
  }, [pairCount, resetGame]);

  const togglePause = useCallback(() => {
    setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : p === 'PAUSED' ? 'PLAYING' : p));
    soundEngine.playSfx('click');
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const handleCardClick = (index: number) => {
    if (phase !== 'PLAYING' || locked) return;
    if (flippedIndices.includes(index) || cards[index].matched) return;

    soundEngine.playSfx('flip');
    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const [firstIdx, secondIdx] = nextFlipped;
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (cards[firstIdx].symbolKey === cards[secondIdx].symbolKey) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        const matchPts = 100 + (nextCombo - 1) * 40;
        const updatedCards = cards.map((c, idx) =>
          idx === firstIdx || idx === secondIdx ? { ...c, matched: true } : c
        );
        const allMatched = updatedCards.every((c) => c.matched);
        const timeBonus = allMatched ? Math.max(50, 400 - elapsedSeconds * 4) : 0;
        const finalScore = score + matchPts + timeBonus;

        setScore(finalScore);
        setCards(updatedCards);
        setFlippedIndices([]);
        setLocked(false);
        soundEngine.playSfx(allMatched ? 'win' : nextCombo > 1 ? 'combo' : 'score');

        if (allMatched) {
          if (finalScore > highScore) {
            setIsNewBest(true);
            onUpdateHighScore(finalScore);
          }
          window.setTimeout(() => setPhase('GAME_OVER'), 450);
        }
      } else {
        setCombo(0);
        window.setTimeout(() => {
          setFlippedIndices([]);
          setLocked(false);
        }, 680);
      }
    }
  };

  return (
    <GameShell
      title="Holo Match"
      subtitle="Memory Card Matrix"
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
      instructions="Flip two holographic cards at a time to pair matching cyber emblems. Consecutive matches build combo multipliers."
      controlsHint="Click or Tap cards to flip"
      titleSetupSlot={
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setPairCount(8)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              pairCount === 8
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-[#0A0E18] text-slate-400 hover:text-slate-200'
            }`}
          >
            4x4 Grid · 8 Pairs
          </button>
          <button
            type="button"
            onClick={() => setPairCount(12)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              pairCount === 12
                ? 'border-purple-400 bg-purple-500/15 text-purple-200'
                : 'border-slate-700 bg-[#0A0E18] text-slate-400 hover:text-slate-200'
            }`}
          >
            6x4 Grid · 12 Pairs
          </button>
        </div>
      }
      extraHud={
        <>
          <div className="h-7 w-px bg-slate-800 hidden sm:block" aria-hidden="true" />
          <div className="text-center hidden sm:block">
            <div className="text-[11px] text-slate-400">Moves</div>
            <div className="font-mono-tabular text-base sm:text-lg font-bold text-slate-100 leading-tight">
              {moves}
            </div>
          </div>
        </>
      }
    >
      <div
        className={`w-full grid gap-2.5 sm:gap-3.5 ${
          pairCount === 8 ? 'max-w-[460px] grid-cols-4' : 'max-w-[600px] grid-cols-4 sm:grid-cols-6'
        }`}
      >
        {cards.map((card, idx) => {
          const isFlipped = card.matched || flippedIndices.includes(idx);
          const sym = SYMBOLS.find((s) => s.key === card.symbolKey)!;
          const Icon = sym.Icon;

          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardClick(idx)}
              disabled={phase !== 'PLAYING' || isFlipped}
              aria-label={`Memory card ${idx + 1}`}
              className="aspect-square perspective-1000 cursor-pointer disabled:cursor-default focus:outline-none"
            >
              <div
                className={`relative w-full h-full duration-300 preserve-3d transition-transform ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Card Back */}
                <div className="absolute inset-0 backface-hidden rounded-xl border border-slate-700/80 bg-gradient-to-br from-[#12182B] to-[#0B0F1C] hover:border-cyan-400/60 flex items-center justify-center shadow-lg">
                  <div className="w-7 h-7 rounded-lg border border-cyan-500/30 bg-cyan-500/5 rotate-45 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-purple-400/70" />
                  </div>
                </div>

                {/* Card Front */}
                <div
                  className={`absolute inset-0 backface-hidden rotate-y-180 rounded-xl border flex items-center justify-center ${
                    card.matched
                      ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_20px_rgba(0,210,255,0.25)]'
                      : 'border-purple-400/80 bg-[#13192E]'
                  }`}
                >
                  <Icon className={`w-8 h-8 sm:w-9 sm:h-9 ${sym.color}`} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </GameShell>
  );
}
