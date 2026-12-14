import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface FlappyGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

interface Pipe {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
}

interface TrailDot {
  x: number;
  y: number;
  alpha: number;
}

const WIDTH = 460;
const HEIGHT = 540;
const BIRD_X = 115;
const BIRD_R = 14;
const GRAVITY = 1280;
const FLAP_VELOCITY = -410;
const PIPE_WIDTH = 62;

export function FlappyGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: FlappyGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const birdYRef = useRef(HEIGHT / 2);
  const birdVyRef = useRef(0);
  const pipesRef = useRef<Pipe[]>([]);
  const trailRef = useRef<TrailDot[]>([]);
  const scoreRef = useRef(0);
  const bgScrollRef = useRef(0);

  const spawnPipe = useCallback((xPos: number, currentScore: number): Pipe => {
    const gapH = Math.max(122, 160 - Math.floor(currentScore / 4) * 4);
    const minY = 90 + gapH / 2;
    const maxY = HEIGHT - 105 - gapH / 2;
    const gapY = minY + Math.random() * (maxY - minY);
    return { x: xPos, gapY, gapH, passed: false };
  }, []);

  const resetGame = useCallback(() => {
    birdYRef.current = HEIGHT / 2 - 20;
    birdVyRef.current = 0;
    scoreRef.current = 0;
    trailRef.current = [];
    pipesRef.current = [spawnPipe(WIDTH + 120, 0), spawnPipe(WIDTH + 370, 0)];
    setScore(0);
    setElapsedSeconds(0);
    setIsNewBest(false);
  }, [spawnPipe]);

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
      soundEngine.playSfx('click');
    }
  }, []);

  const flap = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    birdVyRef.current = FLAP_VELOCITY;
    soundEngine.playSfx('jump');
    for (let i = 0; i < 4; i++) {
      trailRef.current.push({
        x: BIRD_X - 10 - i * 4,
        y: birdYRef.current + (Math.random() - 0.5) * 10,
        alpha: 0.9,
      });
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (phaseRef.current === 'PLAYING') flap();
      } else if (e.key === 'p' || e.key === 'P') {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flap, togglePause]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const triggerGameOver = () => {
      soundEngine.playSfx('hit');
      soundEngine.playSfx('lose');
      if (scoreRef.current > highScore) {
        setIsNewBest(true);
        onUpdateHighScore(scoreRef.current);
      }
      phaseRef.current = 'GAME_OVER';
      setPhase('GAME_OVER');
    };

    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (phaseRef.current === 'PLAYING') {
        bgScrollRef.current = (bgScrollRef.current + 90 * dt) % 40;
        birdVyRef.current += GRAVITY * dt;
        birdYRef.current += birdVyRef.current * dt;

        trailRef.current.push({
          x: BIRD_X - 12,
          y: birdYRef.current,
          alpha: 0.6,
        });
        trailRef.current = trailRef.current
          .map((t) => ({ ...t, x: t.x - 140 * dt, alpha: t.alpha - 1.8 * dt }))
          .filter((t) => t.alpha > 0.05);

        const speed = 195 + Math.min(110, scoreRef.current * 4);
        for (const p of pipesRef.current) {
          p.x -= speed * dt;
          if (!p.passed && p.x + PIPE_WIDTH < BIRD_X) {
            p.passed = true;
            scoreRef.current += 1;
            setScore(scoreRef.current);
            soundEngine.playSfx('score');
          }
        }

        if (pipesRef.current.length > 0 && pipesRef.current[0].x + PIPE_WIDTH < -10) {
          pipesRef.current.shift();
          const lastX = pipesRef.current[pipesRef.current.length - 1].x;
          pipesRef.current.push(spawnPipe(lastX + 250, scoreRef.current));
        }

        // Ground & ceiling collision
        if (birdYRef.current - BIRD_R < 0 || birdYRef.current + BIRD_R > HEIGHT - 34) {
          triggerGameOver();
        } else {
          // Pipe collision
          for (const p of pipesRef.current) {
            const withinX = BIRD_X + BIRD_R - 3 > p.x && BIRD_X - BIRD_R + 3 < p.x + PIPE_WIDTH;
            if (withinX) {
              const topEdge = p.gapY - p.gapH / 2;
              const botEdge = p.gapY + p.gapH / 2;
              if (birdYRef.current - BIRD_R + 3 < topEdge || birdYRef.current + BIRD_R - 3 > botEdge) {
                triggerGameOver();
                break;
              }
            }
          }
        }
      }

      // Background sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      sky.addColorStop(0, '#05070E');
      sky.addColorStop(0.65, '#0B1022');
      sky.addColorStop(1, '#120C28');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle skyline silhouettes
      ctx.fillStyle = '#0D1326';
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 68 - bgScrollRef.current * 0.6) % (WIDTH + 68)) - 40;
        const bh = 70 + ((i * 37) % 90);
        ctx.fillRect(bx, HEIGHT - 34 - bh, 46, bh);
      }

      // Draw energy pylons (pipes)
      for (const p of pipesRef.current) {
        const topH = p.gapY - p.gapH / 2;
        const botY = p.gapY + p.gapH / 2;
        const botH = HEIGHT - 34 - botY;

        const drawPylon = (x: number, y: number, w: number, h: number, lipAtBottom: boolean) => {
          if (h <= 0) return;
          const grad = ctx.createLinearGradient(x, 0, x + w, 0);
          grad.addColorStop(0, '#131A31');
          grad.addColorStop(0.5, '#1D284A');
          grad.addColorStop(1, '#0F1529');
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, w, h);

          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

          // Glowing purple core stripe
          ctx.fillStyle = 'rgba(168, 85, 247, 0.75)';
          ctx.fillRect(x + w / 2 - 3, y + 6, 6, Math.max(0, h - 12));

          // Cap lip
          const lipY = lipAtBottom ? y + h - 14 : y;
          ctx.fillStyle = '#00D2FF';
          ctx.fillRect(x - 4, lipY, w + 8, 14);
        };

        drawPylon(p.x, 0, PIPE_WIDTH, topH, true);
        drawPylon(p.x, botY, PIPE_WIDTH, botH, false);
      }

      // Thruster trail
      for (const t of trailRef.current) {
        ctx.fillStyle = `rgba(168, 85, 247, ${t.alpha})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cyberwing drone
      const rot = Math.max(-0.45, Math.min(0.65, birdVyRef.current / 550));
      ctx.save();
      ctx.translate(BIRD_X, birdYRef.current);
      ctx.rotate(rot);

      ctx.shadowColor = '#00D2FF';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#0EA5E9';
      ctx.beginPath();
      ctx.ellipse(0, 0, BIRD_R + 3, BIRD_R - 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Neon purple wing
      const wingFlap = Math.sin(now * 0.025) * 4;
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.moveTo(-6, -2);
      ctx.lineTo(-16, -10 + wingFlap);
      ctx.lineTo(4, -4);
      ctx.closePath();
      ctx.fill();

      // Visor eye
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(7, -3, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ground laser floor
      ctx.fillStyle = '#0A0D18';
      ctx.fillRect(0, HEIGHT - 34, WIDTH, 34);
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, HEIGHT - 34);
      ctx.lineTo(WIDTH, HEIGHT - 34);
      ctx.stroke();
      for (let x = -bgScrollRef.current; x < WIDTH; x += 40) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.beginPath();
        ctx.moveTo(x, HEIGHT - 34);
        ctx.lineTo(x - 18, HEIGHT);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [highScore, onUpdateHighScore, spawnPipe]);

  return (
    <GameShell
      title="Sky Cyberwing"
      subtitle="Flappy Drone Arcade"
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
      instructions="Tap, click, or press Space to pulse your drone thrusters and thread through the neon energy pylons."
      controlsHint="Space / Up Arrow / Click or Tap anywhere on the arena"
    >
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          flap();
        }}
        className="w-full max-w-[440px] aspect-[460/540] rounded-2xl overflow-hidden border border-purple-500/40 shadow-[0_0_45px_rgba(168,85,247,0.16)] bg-[#05070E] cursor-pointer select-none touch-none"
      >
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full h-full block" />
      </div>
      <p className="text-xs text-slate-400 mt-3">
        Click or tap the sky arena anytime to fire upward thrusters.
      </p>
    </GameShell>
  );
}
