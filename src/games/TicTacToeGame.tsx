import { useCallback, useEffect, useState } from 'react';
import { Bot, Users } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface TicTacToeGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

type Cell = 'X' | 'O' | null;
type OpponentMode = 'ai-smart' | 'ai-casual' | 'pvp';

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function checkWinner(board: Cell[]): { winner: 'X' | 'O' | 'DRAW' | null; line: number[] | null } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'DRAW', line: null };
  }
  return { winner: null, line: null };
}

function minimax(board: Cell[], depth: number, isMax: boolean): number {
  const { winner } = checkWinner(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (winner === 'DRAW') return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = 'O';
        best = Math.max(best, minimax(board, depth + 1, false));
        board[i] = null;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = 'X';
        best = Math.min(best, minimax(board, depth + 1, true));
        board[i] = null;
      }
    }
    return best;
  }
}

function pickAiMove(board: Cell[], smart: boolean): number {
  const empty = board
    .map((val, idx) => (val === null ? idx : -1))
    .filter((idx) => idx !== -1);
  if (empty.length === 0) return -1;

  if (!smart && Math.random() < 0.45) {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  let bestScore = -Infinity;
  let bestMove = empty[0];
  for (const idx of empty) {
    board[idx] = 'O';
    const score = minimax(board, 0, false);
    board[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }
  return bestMove;
}

export function TicTacToeGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: TicTacToeGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [mode, setMode] = useState<OpponentMode>('ai-smart');
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [round, setRound] = useState(1);
  const [xWins, setXWins] = useState(0);
  const [oWins, setOWins] = useState(0);
  const [draws, setDraws] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);
  const [roundResult, setRoundResult] = useState<'X' | 'O' | 'DRAW' | null>(null);
  const [winLine, setWinLine] = useState<number[] | null>(null);
  const [aiThinking, setAiThinking] = useState(false);

  const TOTAL_ROUNDS = 5;

  const resetMatch = useCallback(() => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setRound(1);
    setXWins(0);
    setOWins(0);
    setDraws(0);
    setScore(0);
    setElapsedSeconds(0);
    setIsNewBest(false);
    setRoundResult(null);
    setWinLine(null);
    setAiThinking(false);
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

  const concludeRound = useCallback(
    (winner: 'X' | 'O' | 'DRAW', line: number[] | null) => {
      setRoundResult(winner);
      setWinLine(line);

      let nextScore = score;
      if (winner === 'X') {
        setXWins((w) => w + 1);
        const pts = mode === 'ai-smart' ? 150 : 100;
        nextScore += pts;
        setScore(nextScore);
        soundEngine.playSfx('win');
      } else if (winner === 'O') {
        setOWins((w) => w + 1);
        soundEngine.playSfx('lose');
      } else {
        setDraws((d) => d + 1);
        nextScore += 40;
        setScore(nextScore);
        soundEngine.playSfx('score');
      }

      if (round >= TOTAL_ROUNDS) {
        if (nextScore > highScore) {
          setIsNewBest(true);
          onUpdateHighScore(nextScore);
        }
        window.setTimeout(() => {
          setPhase('GAME_OVER');
        }, 900);
      }
    },
    [highScore, mode, onUpdateHighScore, round, score]
  );

  const handleCellClick = useCallback(
    (idx: number) => {
      if (phase !== 'PLAYING' || roundResult || aiThinking || board[idx] !== null) return;
      if (mode !== 'pvp' && turn === 'O') return;

      const nextBoard = [...board];
      nextBoard[idx] = turn;
      setBoard(nextBoard);
      soundEngine.playSfx('move');

      const { winner, line } = checkWinner(nextBoard);
      if (winner) {
        concludeRound(winner, line);
      } else {
        setTurn(turn === 'X' ? 'O' : 'X');
      }
    },
    [aiThinking, board, concludeRound, mode, phase, roundResult, turn]
  );

  // AI turn automation
  useEffect(() => {
    if (phase !== 'PLAYING' || roundResult || mode === 'pvp' || turn !== 'O') return;
    setAiThinking(true);
    const t = window.setTimeout(() => {
      const copy = [...board];
      const aiIdx = pickAiMove(copy, mode === 'ai-smart');
      if (aiIdx !== -1) {
        copy[aiIdx] = 'O';
        setBoard(copy);
        soundEngine.playSfx('move');
        const { winner, line } = checkWinner(copy);
        if (winner) {
          concludeRound(winner, line);
        } else {
          setTurn('X');
        }
      }
      setAiThinking(false);
    }, 420);
    return () => window.clearTimeout(t);
  }, [board, concludeRound, mode, phase, roundResult, turn]);

  const nextRound = () => {
    soundEngine.playSfx('click');
    setBoard(Array(9).fill(null));
    setRoundResult(null);
    setWinLine(null);
    setRound((r) => r + 1);
    setTurn('X');
  };

  return (
    <GameShell
      title="Neon Grid XO"
      subtitle="Tactical Tic Tac Toe"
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
      instructions="Play a 5-round tactical match. Score points for wins and draws—beating Tactical AI awards bonus points."
      controlsHint="Click or Tap any empty grid square"
      titleSetupSlot={
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setMode('ai-smart')}
            className={`px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              mode === 'ai-smart'
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-[#0A0E18] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="w-4 h-4 mx-auto mb-1" />
            Tactical AI
          </button>
          <button
            type="button"
            onClick={() => setMode('ai-casual')}
            className={`px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              mode === 'ai-casual'
                ? 'border-purple-400 bg-purple-500/15 text-purple-200'
                : 'border-slate-700 bg-[#0A0E18] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="w-4 h-4 mx-auto mb-1" />
            Casual AI
          </button>
          <button
            type="button"
            onClick={() => setMode('pvp')}
            className={`px-3 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
              mode === 'pvp'
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-[#0A0E18] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4 mx-auto mb-1" />
            2P Local
          </button>
        </div>
      }
      extraHud={
        <>
          <div className="h-7 w-px bg-slate-800 hidden sm:block" aria-hidden="true" />
          <div className="text-center hidden sm:block">
            <div className="text-[11px] text-slate-400">Round</div>
            <div className="font-mono-tabular text-base sm:text-lg font-bold text-slate-100 leading-tight">
              {round}/{TOTAL_ROUNDS}
            </div>
          </div>
        </>
      }
      gameOverSummary={
        <div className="my-4">
          <p className="text-sm text-slate-300 mb-4">
            {xWins > oWins
              ? 'You dominated the 5-round series!'
              : xWins === oWins
              ? 'Match ended in a deadlocked draw.'
              : `${mode === 'pvp' ? 'Player O' : 'Synthetic AI'} took the series.`}
          </p>
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#080B13] border border-slate-800">
            <div>
              <div className="text-xs text-slate-400">X Wins</div>
              <div className="font-mono-tabular text-lg font-bold text-cyan-300">{xWins}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Draws</div>
              <div className="font-mono-tabular text-lg font-bold text-slate-300">{draws}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">{mode === 'pvp' ? 'O Wins' : 'AI Wins'}</div>
              <div className="font-mono-tabular text-lg font-bold text-purple-300">{oWins}</div>
            </div>
          </div>
        </div>
      }
    >
      <div className="w-full max-w-[440px] flex flex-col items-center gap-5">
        {/* Match Scoreboard */}
        <div className="w-full grid grid-cols-3 gap-3 bg-[#0B0F1A] border border-slate-800 rounded-xl p-3 text-center">
          <div>
            <div className="text-xs text-cyan-300 font-medium">Player X</div>
            <div className="font-mono-tabular text-xl font-bold text-white">{xWins}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">Draws</div>
            <div className="font-mono-tabular text-xl font-bold text-slate-300">{draws}</div>
          </div>
          <div>
            <div className="text-xs text-purple-300 font-medium">
              {mode === 'pvp' ? 'Player O' : 'AI Bot (O)'}
            </div>
            <div className="font-mono-tabular text-xl font-bold text-white">{oWins}</div>
          </div>
        </div>

        {/* Turn / Round Status Banner */}
        <div className="h-9 flex items-center justify-center">
          {roundResult ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-white">
                {roundResult === 'DRAW'
                  ? 'Round Draw!'
                  : roundResult === 'X'
                  ? 'Player X Wins Round!'
                  : mode === 'pvp'
                  ? 'Player O Wins Round!'
                  : 'AI Wins Round!'}
              </span>
              {round < TOTAL_ROUNDS && (
                <button
                  type="button"
                  onClick={nextRound}
                  className="glow-btn-primary px-4 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                >
                  Next Round
                </button>
              )}
            </div>
          ) : (
            <span className="text-sm text-slate-300">
              {aiThinking
                ? 'AI calculating move...'
                : turn === 'X'
                ? "Player X's Turn"
                : mode === 'pvp'
                ? "Player O's Turn"
                : "AI's Turn"}
            </span>
          )}
        </div>

        {/* 3x3 Neon Board */}
        <div className="w-full aspect-square grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#0A0E18] border border-slate-800 shadow-[0_0_40px_rgba(56,189,248,0.1)]">
          {board.map((cell, idx) => {
            const isWinCell = winLine?.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCellClick(idx)}
                disabled={Boolean(cell) || Boolean(roundResult) || aiThinking}
                aria-label={`Grid cell ${idx + 1}`}
                className={`rounded-xl border flex items-center justify-center text-5xl sm:text-6xl font-display font-extrabold transition-all duration-150 cursor-pointer disabled:cursor-default ${
                  isWinCell
                    ? cell === 'X'
                      ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_24px_rgba(0,210,255,0.35)]'
                      : 'bg-purple-500/20 border-purple-400 shadow-[0_0_24px_rgba(168,85,247,0.35)]'
                    : 'bg-[#101627] border-slate-800 hover:border-cyan-500/40'
                }`}
              >
                {cell === 'X' && (
                  <span className="text-cyan-400 drop-shadow-[0_0_12px_rgba(0,210,255,0.65)]">
                    X
                  </span>
                )}
                {cell === 'O' && (
                  <span className="text-purple-400 drop-shadow-[0_0_12px_rgba(168,85,247,0.65)]">
                    O
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </GameShell>
  );
}
