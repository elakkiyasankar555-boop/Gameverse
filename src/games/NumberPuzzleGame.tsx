import { useCallback, useEffect, useState } from 'react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface NumberPuzzleGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

const SIZE = 4;
const SOLVED_STATE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];

function getNeighbors(idx: number): number[] {
  const r = Math.floor(idx / SIZE);
  const c = idx % SIZE;
  const res: number[] = [];
  if (r > 0) res.push(idx - SIZE);
  if (r < SIZE - 1) res.push(idx + SIZE);
  if (c > 0) res.push(idx - 1);
  if (c < SIZE - 1) res.push(idx + 1);
  return res;
}

function generateSolvableBoard(): number[] {
  const arr = [...SOLVED_STATE];
  let blank = 15;
  let prevBlank = -1;
  for (let step = 0; step < 180; step++) {
    const neighbors = getNeighbors(blank).filter((n) => n !== prevBlank);
    const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
    [arr[blank], arr[pick]] = [arr[pick], arr[blank]];
    prevBlank = blank;
    blank = pick;
  }
  if (arr.every((v, i) => v === SOLVED_STATE[i])) {
    [arr[14], arr[15]] = [arr[15], arr[14]];
  }
  return arr;
}

function isSolved(board: number[]): boolean {
  for (let i = 0; i < 15; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[15] === 0;
}

export function NumberPuzzleGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: NumberPuzzleGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [board, setBoard] = useState<number[]>(() => generateSolvableBoard());
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const resetGame = useCallback(() => {
    setBoard(generateSolvableBoard());
    setMoves(0);
    setScore(0);
    setElapsedSeconds(0);
    setIsNewBest(false);
  }, []);

  const startGame = useCallback(() => {
    soundEngine.unlockAndStartMusic();
    soundEngine.playSfx('click');
    resetGame();
    setPhase('PLAYING');
  }, [resetGame]);

  const togglePause = useCallback(() => {
    setPhase((p) => (p === 'PLAYING' ? 'PAUSED' : p === 'PAUSED' ? 'PLAYING' : p));
    soundEngine.playSfx('click');
  }, []);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const slideTile = useCallback(
    (tileIdx: number) => {
      if (phase !== 'PLAYING') return;
      const blankIdx = board.indexOf(0);
      const tr = Math.floor(tileIdx / SIZE);
      const tc = tileIdx % SIZE;
      const br = Math.floor(blankIdx / SIZE);
      const bc = blankIdx % SIZE;

      // Allow single-step or multi-tile row/column slide
      if (tr !== br && tc !== bc) return;
      if (tileIdx === blankIdx) return;

      const next = [...board];
      if (tr === br) {
        const dir = tc < bc ? -1 : 1;
        for (let c = bc; c !== tc; c += dir) {
          const cur = br * SIZE + c;
          const adj = br * SIZE + c + dir;
          next[cur] = next[adj];
        }
        next[tileIdx] = 0;
      } else {
        const dir = tr < br ? -1 : 1;
        for (let r = br; r !== tr; r += dir) {
          const cur = r * SIZE + bc;
          const adj = (r + dir) * SIZE + bc;
          next[cur] = next[adj];
        }
        next[tileIdx] = 0;
      }

      const nextMoves = moves + 1;
      setBoard(next);
      setMoves(nextMoves);
      soundEngine.playSfx('move');

      const correctCount = next.reduce(
        (acc, v, i) => (v !== 0 && v === i + 1 ? acc + 1 : acc),
        0
      );
      const liveScore = correctCount * 35;

      if (isSolved(next)) {
        const finalScore = Math.max(300, 2200 - nextMoves * 10 - elapsedSeconds * 3);
        setScore(finalScore);
        soundEngine.playSfx('win');
        if (finalScore > highScore) {
          setIsNewBest(true);
          onUpdateHighScore(finalScore);
        }
        window.setTimeout(() => setPhase('GAME_OVER'), 350);
      } else {
        setScore(liveScore);
      }
    },
    [board, elapsedSeconds, highScore, moves, onUpdateHighScore, phase]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'PLAYING') return;
      const blankIdx = board.indexOf(0);
      const br = Math.floor(blankIdx / SIZE);
      const bc = blankIdx % SIZE;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (br < SIZE - 1) slideTile(blankIdx + SIZE);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        if (br > 0) slideTile(blankIdx - SIZE);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        if (bc < SIZE - 1) slideTile(blankIdx + 1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        if (bc > 0) slideTile(blankIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [board, phase, slideTile]);

  const correctTiles = board.reduce(
    (acc, v, i) => (v !== 0 && v === i + 1 ? acc + 1 : acc),
    0
  );

  return (
    <GameShell
      title="15-Slide Matrix"
      subtitle="Number Sliding Puzzle"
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
      instructions="Arrange numbered energy tiles 1 through 15 in ascending order left-to-right. Fewer moves and faster completion yield higher scores."
      controlsHint="Click / Tap tiles to slide or use Arrow Keys / WASD"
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
      <div className="w-full max-w-[420px] flex flex-col items-center gap-4">
        <div className="w-full flex items-center justify-between text-xs text-slate-400 px-1">
          <span>Aligned Tiles: {correctTiles} / 15</span>
          <span className="font-mono-tabular">Moves: {moves}</span>
        </div>

        <div className="w-full aspect-square grid grid-cols-4 gap-2.5 p-3 rounded-2xl bg-[#0A0E18] border border-slate-800 shadow-[0_0_40px_rgba(56,189,248,0.1)]">
          {board.map((val, idx) => {
            if (val === 0) {
              return (
                <div
                  key="empty"
                  className="rounded-xl border border-dashed border-slate-800/80 bg-[#06080F]"
                />
              );
            }
            const inPlace = val === idx + 1;
            return (
              <button
                key={val}
                type="button"
                onClick={() => slideTile(idx)}
                disabled={phase !== 'PLAYING'}
                className={`rounded-xl border font-mono-tabular text-2xl sm:text-3xl font-bold flex items-center justify-center transition-all duration-150 cursor-pointer select-none ${
                  inPlace
                    ? 'bg-gradient-to-br from-cyan-500/20 to-purple-500/15 border-cyan-400/70 text-cyan-200 shadow-[0_0_16px_rgba(0,210,255,0.2)]'
                    : 'bg-[#12182B] hover:bg-[#19213A] border-slate-700/80 hover:border-purple-400/70 text-slate-100'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>
    </GameShell>
  );
}
