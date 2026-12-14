import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface RacingGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

interface TrafficCar {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  color: string;
}

interface NitroOrb {
  x: number;
  y: number;
  r: number;
}

const WIDTH = 440;
const HEIGHT = 560;
const ROAD_LEFT = 46;
const ROAD_RIGHT = WIDTH - 46;
const CAR_W = 42;
const CAR_H = 74;
const LANE_CENTERS = [95, 178, 262, 345];

export function RacingGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: RacingGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(140);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const playerXRef = useRef(WIDTH / 2);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });
  const trafficRef = useRef<TrafficCar[]>([]);
  const nitrosRef = useRef<NitroOrb[]>([]);
  const scoreRef = useRef(0);
  const distanceAccumRef = useRef(0);
  const speedBoostTimerRef = useRef(0);
  const roadScrollRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const nitroTimerRef = useRef(0);

  const resetGame = useCallback(() => {
    playerXRef.current = WIDTH / 2;
    trafficRef.current = [];
    nitrosRef.current = [];
    scoreRef.current = 0;
    distanceAccumRef.current = 0;
    speedBoostTimerRef.current = 0;
    spawnTimerRef.current = 0.6;
    nitroTimerRef.current = 3.2;
    setScore(0);
    setSpeedKmh(140);
    setElapsedSeconds(0);
    setIsNewBest(false);
  }, []);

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

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        keysRef.current.right = true;
      } else if (e.key === 'p' || e.key === 'P' || e.key === ' ') {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [togglePause]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawCar = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      w: number,
      h: number,
      primary: string,
      glow: string,
      isPlayer: boolean
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = glow;
      ctx.shadowBlur = isPlayer ? 18 : 10;

      // Chassis
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 9);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Windshield
      ctx.fillStyle = '#070B14';
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 6, isPlayer ? -h / 2 + 16 : -h / 2 + 30, w - 12, 22, 4);
      ctx.fill();

      // Headlights / Taillights
      ctx.fillStyle = isPlayer ? '#E0F2FE' : '#F43F5E';
      ctx.fillRect(-w / 2 + 5, isPlayer ? -h / 2 + 2 : h / 2 - 6, 9, 4);
      ctx.fillRect(w / 2 - 14, isPlayer ? -h / 2 + 2 : h / 2 - 6, 9, 4);

      if (isPlayer) {
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(-w / 2 + 7, h / 2 - 5, w - 14, 4);
      }
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (phaseRef.current === 'PLAYING') {
        if (speedBoostTimerRef.current > 0) {
          speedBoostTimerRef.current = Math.max(0, speedBoostTimerRef.current - dt);
        }

        const baseSpeed = 300 + Math.min(280, scoreRef.current * 0.45);
        const roadSpeed = speedBoostTimerRef.current > 0 ? baseSpeed * 1.35 : baseSpeed;
        setSpeedKmh(Math.round(roadSpeed * 0.55));
        roadScrollRef.current = (roadScrollRef.current + roadSpeed * dt) % 64;

        // Lateral steering
        const steerSpeed = 320;
        if (keysRef.current.left) playerXRef.current -= steerSpeed * dt;
        if (keysRef.current.right) playerXRef.current += steerSpeed * dt;
        playerXRef.current = Math.max(
          ROAD_LEFT + CAR_W / 2 + 6,
          Math.min(ROAD_RIGHT - CAR_W / 2 - 6, playerXRef.current)
        );

        // Distance score
        distanceAccumRef.current += dt * (speedBoostTimerRef.current > 0 ? 28 : 16);
        if (distanceAccumRef.current >= 1) {
          const pts = Math.floor(distanceAccumRef.current);
          distanceAccumRef.current -= pts;
          scoreRef.current += pts;
          setScore(scoreRef.current);
        }

        // Spawn oncoming traffic
        spawnTimerRef.current -= dt;
        if (spawnTimerRef.current <= 0) {
          const lane = LANE_CENTERS[Math.floor(Math.random() * LANE_CENTERS.length)];
          const palette = [
            { body: '#7C3AED', glow: '#A855F7' },
            { body: '#4F46E5', glow: '#818CF8' },
            { body: '#DB2777', glow: '#F472B6' },
          ];
          const chosen = palette[Math.floor(Math.random() * palette.length)];
          trafficRef.current.push({
            x: lane,
            y: -CAR_H,
            w: CAR_W,
            h: CAR_H,
            speed: roadSpeed * (0.48 + Math.random() * 0.22),
            color: chosen.body,
          });
          const minGap = Math.max(0.42, 1.05 - scoreRef.current * 0.0007);
          spawnTimerRef.current = minGap + Math.random() * 0.45;
        }

        // Spawn nitro pickups
        nitroTimerRef.current -= dt;
        if (nitroTimerRef.current <= 0) {
          const lane = LANE_CENTERS[Math.floor(Math.random() * LANE_CENTERS.length)];
          nitrosRef.current.push({ x: lane, y: -24, r: 14 });
          nitroTimerRef.current = 4.2 + Math.random() * 2.5;
        }

        // Update traffic & collision
        const playerY = HEIGHT - 96;
        let crashed = false;
        trafficRef.current = trafficRef.current.filter((car) => {
          car.y += car.speed * dt;
          const dx = Math.abs(car.x - playerXRef.current);
          const dy = Math.abs(car.y - playerY);
          if (dx < CAR_W - 8 && dy < CAR_H - 10) {
            crashed = true;
          }
          return car.y < HEIGHT + CAR_H;
        });

        // Nitro pickups
        nitrosRef.current = nitrosRef.current.filter((orb) => {
          orb.y += roadSpeed * 0.72 * dt;
          const dx = Math.abs(orb.x - playerXRef.current);
          const dy = Math.abs(orb.y - playerY);
          if (dx < CAR_W / 2 + orb.r && dy < CAR_H / 2 + orb.r) {
            scoreRef.current += 50;
            setScore(scoreRef.current);
            speedBoostTimerRef.current = 2.2;
            soundEngine.playSfx('boost');
            return false;
          }
          return orb.y < HEIGHT + 30;
        });

        if (crashed) {
          soundEngine.playSfx('hit');
          soundEngine.playSfx('lose');
          if (scoreRef.current > highScore) {
            setIsNewBest(true);
            onUpdateHighScore(scoreRef.current);
          }
          phaseRef.current = 'GAME_OVER';
          setPhase('GAME_OVER');
        }
      }

      // Render highway
      ctx.fillStyle = '#05070C';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Asphalt surface
      ctx.fillStyle = '#0B0F1B';
      ctx.fillRect(ROAD_LEFT, 0, ROAD_RIGHT - ROAD_LEFT, HEIGHT);

      // Guardrails
      ctx.fillStyle = '#00D2FF';
      ctx.fillRect(ROAD_LEFT - 4, 0, 4, HEIGHT);
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(ROAD_RIGHT, 0, 4, HEIGHT);

      // Lane dashes
      const laneWidth = (ROAD_RIGHT - ROAD_LEFT) / 4;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 2;
      for (let lane = 1; lane < 4; lane++) {
        const lx = ROAD_LEFT + lane * laneWidth;
        for (let y = roadScrollRef.current - 64; y < HEIGHT; y += 64) {
          ctx.beginPath();
          ctx.moveTo(lx, y);
          ctx.lineTo(lx, y + 32);
          ctx.stroke();
        }
      }

      // Draw nitros
      for (const orb of nitrosRef.current) {
        const g = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orb.r + 4);
        g.addColorStop(0, '#E0F2FE');
        g.addColorStop(0.5, '#00D2FF');
        g.addColorStop(1, 'rgba(0, 210, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r + 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw traffic
      for (const car of trafficRef.current) {
        drawCar(ctx, car.x, car.y, car.w, car.h, car.color, '#A855F7', false);
      }

      // Draw player hypercar
      drawCar(
        ctx,
        playerXRef.current,
        HEIGHT - 96,
        CAR_W,
        CAR_H,
        speedBoostTimerRef.current > 0 ? '#38BDF8' : '#0EA5E9',
        '#00D2FF',
        true
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [highScore, onUpdateHighScore]);

  return (
    <GameShell
      title="Velocity Overdrive"
      subtitle="Neon Highway Racer"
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
      instructions="Weave between rival highway traffic and collect glowing cyan Nitro cells (+50 points + turbo speed)."
      controlsHint="Left / Right Arrows, A / D, or Touch Steer Buttons"
      extraHud={
        <>
          <div className="h-7 w-px bg-slate-800 hidden sm:block" aria-hidden="true" />
          <div className="text-center hidden sm:block">
            <div className="text-[11px] text-slate-400">Speed</div>
            <div className="font-mono-tabular text-base sm:text-lg font-bold text-cyan-300 leading-tight">
              {speedKmh} <span className="text-xs font-normal text-slate-400">km/h</span>
            </div>
          </div>
        </>
      }
    >
      <div className="flex flex-col items-center gap-3 w-full">
        <div className="w-full max-w-[420px] aspect-[440/560] rounded-2xl overflow-hidden border border-cyan-500/40 shadow-[0_0_40px_rgba(0,210,255,0.14)] bg-[#05070C] touch-none">
          <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full h-full block" />
        </div>

        {/* Mobile / Pointer Steer Buttons */}
        <div className="flex items-center justify-center gap-4 w-full max-w-[420px] sm:hidden">
          <button
            type="button"
            onPointerDown={() => {
              keysRef.current.left = true;
            }}
            onPointerUp={() => {
              keysRef.current.left = false;
            }}
            onPointerLeave={() => {
              keysRef.current.left = false;
            }}
            className="flex-1 h-14 rounded-xl bg-[#111626] border border-slate-700 active:border-cyan-400 flex items-center justify-center gap-2 text-cyan-300 font-medium text-sm select-none"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Steer Left</span>
          </button>
          <button
            type="button"
            onPointerDown={() => {
              keysRef.current.right = true;
            }}
            onPointerUp={() => {
              keysRef.current.right = false;
            }}
            onPointerLeave={() => {
              keysRef.current.right = false;
            }}
            className="flex-1 h-14 rounded-xl bg-[#111626] border border-slate-700 active:border-cyan-400 flex items-center justify-center gap-2 text-cyan-300 font-medium text-sm select-none"
          >
            <span>Steer Right</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </GameShell>
  );
}
