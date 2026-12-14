import { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from '../components/GameShell';
import { GamePhase, GameProps } from '../types/game';
import { soundEngine } from '../utils/audio';

interface BubbleShooterGameProps extends GameProps {
  sfxMuted: boolean;
  musicMuted: boolean;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
}

const WIDTH = 480;
const HEIGHT = 580;
const RADIUS = 18;
const DIAMETER = RADIUS * 2;
const ROW_H = Math.sqrt(3) * RADIUS;
const COLS = 12;
const MAX_ROWS = 13;
const DANGER_Y = HEIGHT - 96;
const TURRET_X = WIDTH / 2;
const TURRET_Y = HEIGHT - 42;

const ORB_COLORS = [
  { fill: '#00D2FF', rim: '#BAE6FD' }, // Electric Blue
  { fill: '#A855F7', rim: '#E9D5FF' }, // Neon Purple
  { fill: '#10B981', rim: '#A7F3D0' }, // Cyber Emerald
  { fill: '#F59E0B', rim: '#FDE68A' }, // Solar Amber
  { fill: '#F43F5E', rim: '#FECDD3' }, // Laser Rose
];

interface FlyingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  colorIdx: number;
}

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

function getCellCenter(row: number, col: number, ceilingOffsetRows: number) {
  const offset = row % 2 === 1 ? RADIUS : 0;
  const x = RADIUS + 12 + col * DIAMETER + offset;
  const y = RADIUS + 12 + (row + ceilingOffsetRows) * ROW_H;
  return { x, y };
}

function getNeighbors(row: number, col: number): Array<[number, number]> {
  const isOdd = row % 2 === 1;
  const dirs = isOdd
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ];
  return dirs
    .map(([dr, dc]) => [row + dr, col + dc] as [number, number])
    .filter(([r, c]) => r >= 0 && r < MAX_ROWS && c >= 0 && c < (r % 2 === 1 ? COLS - 1 : COLS));
}

export function BubbleShooterGame({
  onExit,
  highScore,
  onUpdateHighScore,
  sfxMuted,
  musicMuted,
  onToggleSfx,
  onToggleMusic,
}: BubbleShooterGameProps) {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const gridRef = useRef<(number | null)[][]>([]);
  const ceilingOffsetRef = useRef(0);
  const shotsTakenRef = useRef(0);
  const aimAngleRef = useRef(-Math.PI / 2);
  const currentColorRef = useRef(0);
  const nextColorRef = useRef(1);
  const flyingRef = useRef<FlyingBubble | null>(null);
  const particlesRef = useRef<PopParticle[]>([]);
  const scoreRef = useRef(0);

  const pickAvailableColor = useCallback((grid: (number | null)[][]) => {
    const present = new Set<number>();
    for (const row of grid) {
      for (const cell of row) {
        if (cell !== null) present.add(cell);
      }
    }
    const list = Array.from(present);
    if (list.length === 0) return Math.floor(Math.random() * ORB_COLORS.length);
    return list[Math.floor(Math.random() * list.length)];
  }, []);

  const createInitialGrid = useCallback((initialRows = 5) => {
    const g: (number | null)[][] = Array.from({ length: MAX_ROWS }, (_, r) =>
      Array.from({ length: r % 2 === 1 ? COLS - 1 : COLS }, () => null)
    );
    for (let r = 0; r < initialRows; r++) {
      for (let c = 0; c < g[r].length; c++) {
        g[r][c] = Math.floor(Math.random() * ORB_COLORS.length);
      }
    }
    return g;
  }, []);

  const resetGame = useCallback(() => {
    const g = createInitialGrid(5);
    gridRef.current = g;
    ceilingOffsetRef.current = 0;
    shotsTakenRef.current = 0;
    aimAngleRef.current = -Math.PI / 2;
    flyingRef.current = null;
    particlesRef.current = [];
    currentColorRef.current = pickAvailableColor(g);
    nextColorRef.current = pickAvailableColor(g);
    scoreRef.current = 0;
    setScore(0);
    setElapsedSeconds(0);
    setIsNewBest(false);
  }, [createInitialGrid, pickAvailableColor]);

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

  const fireOrb = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' || flyingRef.current) return;
    const speed = 780;
    const ang = aimAngleRef.current;
    flyingRef.current = {
      x: TURRET_X + Math.cos(ang) * 28,
      y: TURRET_Y + Math.sin(ang) * 28,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      colorIdx: currentColorRef.current,
    };
    currentColorRef.current = nextColorRef.current;
    nextColorRef.current = pickAvailableColor(gridRef.current);
    soundEngine.playSfx('shoot');
  }, [pickAvailableColor]);

  const updateAimFromClientPos = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((clientX - rect.left) / rect.width) * WIDTH;
    const cy = ((clientY - rect.top) / rect.height) * HEIGHT;
    const dx = cx - TURRET_X;
    const dy = Math.min(-30, cy - TURRET_Y);
    const angle = Math.atan2(dy, dx);
    aimAngleRef.current = Math.max(-Math.PI + 0.16, Math.min(-0.16, angle));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'PLAYING' && phaseRef.current !== 'PAUSED') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        aimAngleRef.current = Math.max(-Math.PI + 0.16, aimAngleRef.current - 0.08);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        aimAngleRef.current = Math.min(-0.16, aimAngleRef.current + 0.08);
      } else if (e.key === ' ') {
        e.preventDefault();
        fireOrb();
      } else if (e.key === 'p' || e.key === 'P') {
        togglePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fireOrb, togglePause]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const spawnBurst = (x: number, y: number, color: string) => {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        const sp = 60 + Math.random() * 110;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 1,
          color,
        });
      }
    };

    const snapAndResolve = (fx: number, fy: number, colorIdx: number) => {
      const grid = gridRef.current;
      let bestRow = 0;
      let bestCol = 0;
      let bestDist = Infinity;

      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] !== null) continue;
          const pos = getCellCenter(r, c, ceilingOffsetRef.current);
          const dist = Math.hypot(pos.x - fx, pos.y - fy);
          if (dist < bestDist) {
            bestDist = dist;
            bestRow = r;
            bestCol = c;
          }
        }
      }

      grid[bestRow][bestCol] = colorIdx;

      // BFS same-color match
      const visited = new Set<string>();
      const queue: Array<[number, number]> = [[bestRow, bestCol]];
      const cluster: Array<[number, number]> = [];
      visited.add(`${bestRow},${bestCol}`);

      while (queue.length > 0) {
        const [r, c] = queue.shift()!;
        cluster.push([r, c]);
        for (const [nr, nc] of getNeighbors(r, c)) {
          const key = `${nr},${nc}`;
          if (!visited.has(key) && grid[nr][nc] === colorIdx) {
            visited.add(key);
            queue.push([nr, nc]);
          }
        }
      }

      if (cluster.length >= 3) {
        for (const [r, c] of cluster) {
          const pos = getCellCenter(r, c, ceilingOffsetRef.current);
          spawnBurst(pos.x, pos.y, ORB_COLORS[colorIdx].fill);
          grid[r][c] = null;
        }
        let popped = cluster.length;

        // BFS from top row (row 0) to drop floating disconnected bubbles
        const anchored = new Set<string>();
        const anchorQueue: Array<[number, number]> = [];
        for (let c = 0; c < grid[0].length; c++) {
          if (grid[0][c] !== null) {
            anchored.add(`0,${c}`);
            anchorQueue.push([0, c]);
          }
        }
        while (anchorQueue.length > 0) {
          const [r, c] = anchorQueue.shift()!;
          for (const [nr, nc] of getNeighbors(r, c)) {
            const key = `${nr},${nc}`;
            if (!anchored.has(key) && grid[nr][nc] !== null) {
              anchored.add(key);
              anchorQueue.push([nr, nc]);
            }
          }
        }

        let dropped = 0;
        for (let r = 0; r < MAX_ROWS; r++) {
          for (let c = 0; c < grid[r].length; c++) {
            if (grid[r][c] !== null && !anchored.has(`${r},${c}`)) {
              const cIdx = grid[r][c]!;
              const pos = getCellCenter(r, c, ceilingOffsetRef.current);
              spawnBurst(pos.x, pos.y, ORB_COLORS[cIdx].fill);
              grid[r][c] = null;
              dropped++;
            }
          }
        }

        const gained = popped * 15 + dropped * 30;
        scoreRef.current += gained;
        setScore(scoreRef.current);
        soundEngine.playSfx(dropped > 0 ? 'combo' : 'pop');
      } else {
        soundEngine.playSfx('move');
      }

      // Check board cleared -> spawn fresh wave + bonus
      let remaining = 0;
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] !== null) remaining++;
        }
      }
      if (remaining === 0) {
        scoreRef.current += 250;
        setScore(scoreRef.current);
        soundEngine.playSfx('win');
        gridRef.current = createInitialGrid(5);
        ceilingOffsetRef.current = 0;
      } else {
        shotsTakenRef.current += 1;
        if (shotsTakenRef.current % 6 === 0) {
          ceilingOffsetRef.current += 0.5;
        }
      }

      // Check danger line overflow
      for (let r = 0; r < MAX_ROWS; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          if (grid[r][c] !== null) {
            const pos = getCellCenter(r, c, ceilingOffsetRef.current);
            if (pos.y + RADIUS >= DANGER_Y) {
              soundEngine.playSfx('hit');
              soundEngine.playSfx('lose');
              if (scoreRef.current > highScore) {
                setIsNewBest(true);
                onUpdateHighScore(scoreRef.current);
              }
              phaseRef.current = 'GAME_OVER';
              setPhase('GAME_OVER');
              return;
            }
          }
        }
      }
    };

    const drawOrb = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      r: number,
      colorIdx: number
    ) => {
      const palette = ORB_COLORS[colorIdx % ORB_COLORS.length];
      const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r);
      grad.addColorStop(0, palette.rim);
      grad.addColorStop(0.55, palette.fill);
      grad.addColorStop(1, '#090D1A');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.rim;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.55;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (phaseRef.current === 'PLAYING' && flyingRef.current) {
        const b = flyingRef.current;
        const steps = 3;
        const subDt = dt / steps;
        for (let s = 0; s < steps; s++) {
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;
          if (b.x - RADIUS < 8) {
            b.x = 8 + RADIUS;
            b.vx *= -1;
          } else if (b.x + RADIUS > WIDTH - 8) {
            b.x = WIDTH - 8 - RADIUS;
            b.vx *= -1;
          }

          let hit = b.y - RADIUS <= 12 + ceilingOffsetRef.current * ROW_H;
          if (!hit) {
            const grid = gridRef.current;
            outer: for (let r = 0; r < MAX_ROWS; r++) {
              for (let c = 0; c < grid[r].length; c++) {
                if (grid[r][c] === null) continue;
                const pos = getCellCenter(r, c, ceilingOffsetRef.current);
                if (Math.hypot(pos.x - b.x, pos.y - b.y) <= DIAMETER - 4) {
                  hit = true;
                  break outer;
                }
              }
            }
          }

          if (hit) {
            flyingRef.current = null;
            snapAndResolve(b.x, b.y, b.colorIdx);
            break;
          }
        }
      }

      // Draw chamber background
      ctx.fillStyle = '#070A13';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle side walls
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 6, WIDTH - 12, HEIGHT - 12);

      // Danger line
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(10, DANGER_Y);
      ctx.lineTo(WIDTH - 10, DANGER_Y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw grid orbs
      const grid = gridRef.current;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          const cell = grid[r][c];
          if (cell !== null) {
            const pos = getCellCenter(r, c, ceilingOffsetRef.current);
            drawOrb(ctx, pos.x, pos.y, RADIUS, cell);
          }
        }
      }

      // Predictive aim trajectory line
      if (phaseRef.current === 'PLAYING' && !flyingRef.current) {
        let ax = TURRET_X;
        let ay = TURRET_Y;
        let dx = Math.cos(aimAngleRef.current);
        let dy = Math.sin(aimAngleRef.current);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        for (let seg = 0; seg < 2; seg++) {
          let steps = 0;
          while (steps < 28 && ay > 40) {
            ax += dx * 12;
            ay += dy * 12;
            if (ax - RADIUS < 8 || ax + RADIUS > WIDTH - 8) {
              ctx.lineTo(ax, ay);
              dx *= -1;
              break;
            }
            steps++;
          }
          ctx.lineTo(ax, ay);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Flying orb
      if (flyingRef.current) {
        drawOrb(ctx, flyingRef.current.x, flyingRef.current.y, RADIUS, flyingRef.current.colorIdx);
      }

      // Particles
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0.05);
      for (const p of particlesRef.current) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= 2.2 * dt;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Turret base & barrel
      ctx.save();
      ctx.translate(TURRET_X, TURRET_Y);
      ctx.rotate(aimAngleRef.current + Math.PI / 2);
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-10, -34, 20, 34, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Current loaded orb
      drawOrb(ctx, TURRET_X, TURRET_Y, RADIUS - 1, currentColorRef.current);

      // Next orb preview
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 11px Plus Jakarta Sans, sans-serif';
      ctx.fillText('NEXT', 34, TURRET_Y + 4);
      drawOrb(ctx, 84, TURRET_Y, 13, nextColorRef.current);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [createInitialGrid, highScore, onUpdateHighScore]);

  return (
    <GameShell
      title="Orbital Pop"
      subtitle="Precision Bubble Shooter"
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
      instructions="Aim the orbital launcher and connect three or more matching energy spheres. Bank shots off walls and trigger hanging cluster drops for bonus points."
      controlsHint="Move mouse / drag to aim, Click or Tap to shoot (or Arrows + Space)"
    >
      <div
        onPointerMove={(e) => updateAimFromClientPos(e.clientX, e.clientY)}
        onPointerDown={(e) => {
          updateAimFromClientPos(e.clientX, e.clientY);
          fireOrb();
        }}
        className="w-full max-w-[460px] aspect-[480/580] rounded-2xl overflow-hidden border border-purple-500/40 shadow-[0_0_40px_rgba(168,85,247,0.16)] bg-[#070A13] cursor-crosshair select-none touch-none"
      >
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full h-full block" />
      </div>
    </GameShell>
  );
}
