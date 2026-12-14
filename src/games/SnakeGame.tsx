import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface SnakeGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

interface Point {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const GRID_SIZE = 20;
const CANVAS_PX = 500;
const CELL = CANVAS_PX / GRID_SIZE;

export function SnakeGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: SnakeGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const snakeRef = useRef<Point[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const dirRef = useRef<Point>({ x: 1, y: 0 });
  const dirQueueRef = useRef<Point[]>([]);
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const bonusFoodRef = useRef<{ pos: Point; ttl: number } | null>(null);
  const scoreRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const lastStepTimeRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const spawnFood = useCallback((occupied: Point[]): Point => {
    let candidate: Point;
    let guard = 0;
    do {
      candidate = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      guard++;
    } while (
      occupied.some((p) => p.x === candidate.x && p.y === candidate.y) &&
      guard < 400
    );
    return candidate;
  }, []);

  const resetGame = useCallback(() => {
    const initialSnake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    snakeRef.current = initialSnake;
    dirRef.current = { x: 1, y: 0 };
    dirQueueRef.current = [];
    foodRef.current = spawnFood(initialSnake);
    bonusFoodRef.current = null;
    particlesRef.current = [];
    scoreRef.current = 0;
    lastStepTimeRef.current = 0;
    setScore(0);
    setElapsedSeconds(0);
    setIsNewBest(false);
  }, [spawnFood]);

  const startGame = useCallback(() => {
    soundEngine.unlockAndStartMusic();
    soundEngine.playSfx('click');
    resetGame();
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
  }, [resetGame]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'PLAYING') {
      phaseRef.current = 'PAUSED';
      setPhase('PAUSED');
      soundEngine.playSfx('click');
    } else if (phaseRef.current === 'PAUSED') {
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
      lastStepTimeRef.current = performance.now();
      soundEngine.playSfx('click');
    }
  }, []);

  const queueDirection = useCallback((nx: number, ny: number) => {
    if (phaseRef.current !== 'PLAYING') return;
    const queue = dirQueueRef.current;
    const last = queue.length > 0 ? queue[queue.length - 1] : dirRef.current;
    if (last.x + nx === 0 && last.y + ny === 0) return;
    if (last.x === nx && last.y === ny) return;
    if (queue.length < 2) {
      queue.push({ x: nx, y: ny });
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') queueDirection(0, -1);
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') queueDirection(0, 1);
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') queueDirection(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') queueDirection(1, 0);
      else if (e.key === ' ' || e.key === 'p' || e.key === 'P') {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          togglePause();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [queueDirection, togglePause]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    let rafId = 0;

    const addBurst = (gx: number, gy: number, color: string) => {
      const cx = gx * CELL + CELL / 2;
      const cy = gy * CELL + CELL / 2;
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
        const speed = 1.5 + Math.random() * 2.5;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          color,
        });
      }
    };

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Update snake logic
      if (phaseRef.current === 'PLAYING') {
        const stepInterval = Math.max(68, 138 - Math.floor(scoreRef.current / 30) * 5);
        if (lastStepTimeRef.current === 0) lastStepTimeRef.current = now;
        if (now - lastStepTimeRef.current >= stepInterval) {
          lastStepTimeRef.current = now;
          if (dirQueueRef.current.length > 0) {
            dirRef.current = dirQueueRef.current.shift()!;
          }

          const head = snakeRef.current[0];
          const nextHead = {
            x: head.x + dirRef.current.x,
            y: head.y + dirRef.current.y,
          };

          const hitWall =
            nextHead.x < 0 ||
            nextHead.x >= GRID_SIZE ||
            nextHead.y < 0 ||
            nextHead.y >= GRID_SIZE;
          const hitSelf = snakeRef.current.some(
            (seg) => seg.x === nextHead.x && seg.y === nextHead.y
          );

          if (hitWall || hitSelf) {
            soundEngine.playSfx('hit');
            soundEngine.playSfx('lose');
            addBurst(head.x, head.y, '#F43F5E');
            if (scoreRef.current > highScore) {
              setIsNewBest(true);
              onUpdateHighScore(scoreRef.current);
            }
            phaseRef.current = 'GAME_OVER';
            setPhase('GAME_OVER');
          } else {
            const newSnake = [nextHead, ...snakeRef.current];
            const ateFood =
              nextHead.x === foodRef.current.x && nextHead.y === foodRef.current.y;
            const ateBonus =
              bonusFoodRef.current &&
              nextHead.x === bonusFoodRef.current.pos.x &&
              nextHead.y === bonusFoodRef.current.pos.y;

            if (ateFood) {
              scoreRef.current += 10;
              setScore(scoreRef.current);
              soundEngine.playSfx('score');
              addBurst(nextHead.x, nextHead.y, '#00D2FF');
              foodRef.current = spawnFood(newSnake);
              if (!bonusFoodRef.current && Math.random() < 0.25) {
                bonusFoodRef.current = {
                  pos: spawnFood([...newSnake, foodRef.current]),
                  ttl: 45,
                };
              }
            } else if (ateBonus) {
              scoreRef.current += 30;
              setScore(scoreRef.current);
              soundEngine.playSfx('combo');
              addBurst(nextHead.x, nextHead.y, '#C084FC');
              bonusFoodRef.current = null;
            } else {
              newSnake.pop();
            }

            if (bonusFoodRef.current) {
              bonusFoodRef.current.ttl -= 1;
              if (bonusFoodRef.current.ttl <= 0) {
                bonusFoodRef.current = null;
              }
            }

            snakeRef.current = newSnake;
          }
        }
      }

      // Render arena background
      ctx.fillStyle = '#070A12';
      ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID_SIZE; i++) {
        const pos = i * CELL;
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, CANVAS_PX);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(CANVAS_PX, pos);
        ctx.stroke();
      }

      // Draw regular food orb
      const fx = foodRef.current.x * CELL + CELL / 2;
      const fy = foodRef.current.y * CELL + CELL / 2;
      const pulse = 1 + Math.sin(now * 0.008) * 0.14;
      const foodGrad = ctx.createRadialGradient(fx, fy, 1, fx, fy, CELL * 0.55);
      foodGrad.addColorStop(0, '#E0F2FE');
      foodGrad.addColorStop(0.45, '#00D2FF');
      foodGrad.addColorStop(1, 'rgba(0, 210, 255, 0)');
      ctx.fillStyle = foodGrad;
      ctx.beginPath();
      ctx.arc(fx, fy, CELL * 0.55 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Draw bonus hyper-orb
      if (bonusFoodRef.current) {
        const bx = bonusFoodRef.current.pos.x * CELL + CELL / 2;
        const by = bonusFoodRef.current.pos.y * CELL + CELL / 2;
        const bGrad = ctx.createRadialGradient(bx, by, 1, bx, by, CELL * 0.65);
        bGrad.addColorStop(0, '#FAF5FF');
        bGrad.addColorStop(0.45, '#A855F7');
        bGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(bx, by, CELL * 0.6 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw snake segments
      const segs = snakeRef.current;
      for (let i = segs.length - 1; i >= 0; i--) {
        const seg = segs[i];
        const ratio = 1 - i / Math.max(segs.length, 1);
        const pad = i === 0 ? 1.5 : 2.5;
        const rx = seg.x * CELL + pad;
        const ry = seg.y * CELL + pad;
        const rw = CELL - pad * 2;

        if (i === 0) {
          ctx.shadowColor = '#00D2FF';
          ctx.shadowBlur = 14;
          ctx.fillStyle = '#38BDF8';
        } else {
          ctx.shadowBlur = 0;
          const r = Math.round(56 + (168 - 56) * (1 - ratio));
          const g = Math.round(189 + (85 - 189) * (1 - ratio));
          const b = Math.round(248 + (247 - 248) * (1 - ratio));
          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        }

        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rw, 6);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Cyber eyes on head
        if (i === 0) {
          ctx.fillStyle = '#06070B';
          const cx = seg.x * CELL + CELL / 2;
          const cy = seg.y * CELL + CELL / 2;
          const ex = dirRef.current.x * 4;
          const ey = dirRef.current.y * 4;
          const perpX = dirRef.current.y !== 0 ? 4 : 0;
          const perpY = dirRef.current.x !== 0 ? 4 : 0;
          ctx.beginPath();
          ctx.arc(cx + ex + perpX, cy + ey + perpY, 2.3, 0, Math.PI * 2);
          ctx.arc(cx + ex - perpX, cy + ey - perpY, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Update and render particles
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0.04);
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        p.life *= 0.9;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [highScore, onUpdateHighScore, spawnFood]);

  return (
    <GameShell
      title="Cyber Viper"
      subtitle="Classic Snake Recharged"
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
      instructions="Guide Cyber Viper to absorb blue energy cores (+10) and rare purple hyper-orbs (+30). Speed scales with your score—avoid walls and your own glowing trail."
      controlsHint="Arrow Keys, WASD, Swipe, or Touch D-Pad"
    >
      <div className="flex flex-col items-center gap-4 w-full">
        <div
          className="w-full max-w-[480px] aspect-square rounded-2xl overflow-hidden border border-cyan-500/35 shadow-[0_0_40px_rgba(0,210,255,0.12)] bg-[#070A12] touch-none"
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!touchStartRef.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStartRef.current.x;
            const dy = t.clientY - touchStartRef.current.y;
            if (Math.abs(dx) > 18 || Math.abs(dy) > 18) {
              if (Math.abs(dx) > Math.abs(dy)) {
                queueDirection(dx > 0 ? 1 : -1, 0);
              } else {
                queueDirection(0, dy > 0 ? 1 : -1);
              }
            }
            touchStartRef.current = null;
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            className="w-full h-full block"
          />
        </div>

        {/* Touch & Click D-Pad Controls */}
        <div className="grid grid-cols-3 gap-2 w-44 sm:hidden">
          <div />
          <button
            type="button"
            onClick={() => queueDirection(0, -1)}
            aria-label="Move Up"
            className="h-12 rounded-xl bg-[#111626] border border-slate-700/80 active:border-cyan-400 flex items-center justify-center text-cyan-300"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div />
          <button
            type="button"
            onClick={() => queueDirection(-1, 0)}
            aria-label="Move Left"
            className="h-12 rounded-xl bg-[#111626] border border-slate-700/80 active:border-cyan-400 flex items-center justify-center text-cyan-300"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => queueDirection(0, 1)}
            aria-label="Move Down"
            className="h-12 rounded-xl bg-[#111626] border border-slate-700/80 active:border-cyan-400 flex items-center justify-center text-cyan-300"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => queueDirection(1, 0)}
            aria-label="Move Right"
            className="h-12 rounded-xl bg-[#111626] border border-slate-700/80 active:border-cyan-400 flex items-center justify-center text-cyan-300"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </GameShell>
  );
}
