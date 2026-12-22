import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CommonGameProps, Difficulty } from '../types';
import { sound } from '../utils/sound';

const WIDTH = 420;
const HEIGHT = 560;
const COLS = 10;
const R = 20;
const ROW_H = R * Math.sqrt(3);
const DANGER_Y = HEIGHT - 96;
const LAUNCHER_X = WIDTH / 2;
const LAUNCHER_Y = HEIGHT - 42;

const COLORS = ['#2563EB', '#9333EA', '#FACC15', '#F97316', '#EC4899', '#22C55E'];

interface FlyingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
}

interface FallingBubble {
  x: number;
  y: number;
  vy: number;
  color: string;
}

function colorCountFor(d: Difficulty): { colors: number; rows: number } {
  if (d === 'easy') return { colors: 3, rows: 4 };
  if (d === 'medium') return { colors: 4, rows: 5 };
  if (d === 'hard') return { colors: 5, rows: 6 };
  return { colors: 6, rows: 7 };
}

function cellToXY(row: number, col: number): { x: number; y: number } {
  const offset = row % 2 === 1 ? R : 0;
  return {
    x: R + 6 + col * R * 2 + offset,
    y: R + 8 + row * ROW_H,
  };
}

function maxColsForRow(row: number): number {
  return row % 2 === 1 ? COLS - 1 : COLS;
}

function neighbors(row: number, col: number): Array<[number, number]> {
  const even = row % 2 === 0;
  const dirs = even
    ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
    : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
  return dirs.map(([dr, dc]) => [row + dr, col + dc]);
}

function makeInitialGrid(rows: number, colors: number): Array<Array<string | null>> {
  const grid: Array<Array<string | null>> = [];
  for (let r = 0; r < rows; r++) {
    const len = maxColsForRow(r);
    const rowArr: Array<string | null> = [];
    for (let c = 0; c < len; c++) {
      rowArr.push(COLORS[Math.floor(Math.random() * colors)]);
    }
    grid.push(rowArr);
  }
  return grid;
}

export const BubbleShooterGame: React.FC<CommonGameProps> = ({
  difficulty,
  level,
  isPaused,
  hintSignal,
  restartSignal,
  onScoreChange,
  onMovesChange,
  onTimeLeftChange,
  onWin,
  onGameOver,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cfg = colorCountFor(difficulty);
  const gridRef = useRef<Array<Array<string | null>>>([]);
  const flyingRef = useRef<FlyingBubble | null>(null);
  const fallingRef = useRef<FallingBubble[]>([]);
  const aimAngleRef = useRef<number>(-Math.PI / 2);
  const currentRef = useRef<string>(COLORS[0]);
  const nextRef = useRef<string>(COLORS[1]);
  const scoreRef = useRef<number>(0);
  const movesRef = useRef<number>(0);
  const endedRef = useRef<boolean>(false);
  const showHintRef = useRef<number>(0);

  const [previewColors, setPreviewColors] = useState<[string, string]>([COLORS[0], COLORS[1]]);

  const randomAvailableColor = useCallback(() => {
    const present = new Set<string>();
    gridRef.current.forEach((row) =>
      row.forEach((c) => {
        if (c) present.add(c);
      })
    );
    const list = present.size > 0 ? Array.from(present) : COLORS.slice(0, cfg.colors);
    return list[Math.floor(Math.random() * list.length)];
  }, [cfg.colors]);

  const initGame = useCallback(() => {
    const totalRows = Math.min(8, cfg.rows + Math.floor((level - 1) / 2));
    gridRef.current = makeInitialGrid(totalRows, cfg.colors);
    flyingRef.current = null;
    fallingRef.current = [];
    aimAngleRef.current = -Math.PI / 2;
    scoreRef.current = 0;
    movesRef.current = 0;
    endedRef.current = false;
    showHintRef.current = 0;
    const c1 = COLORS[Math.floor(Math.random() * cfg.colors)];
    const c2 = COLORS[Math.floor(Math.random() * cfg.colors)];
    currentRef.current = c1;
    nextRef.current = c2;
    setPreviewColors([c1, c2]);
    onScoreChange(0);
    onMovesChange?.(0);
    onTimeLeftChange?.(null);
  }, [cfg.colors, cfg.rows, level, onMovesChange, onScoreChange, onTimeLeftChange]);

  useEffect(() => {
    initGame();
  }, [difficulty, level, restartSignal, initGame]);

  useEffect(() => {
    if (hintSignal > 0) {
      showHintRef.current = 180; // frames
    }
  }, [hintSignal]);

  const swapBubble = () => {
    if (flyingRef.current || endedRef.current || isPaused) return;
    sound.click();
    const tmp = currentRef.current;
    currentRef.current = nextRef.current;
    nextRef.current = tmp;
    setPreviewColors([currentRef.current, nextRef.current]);
  };

  const shoot = useCallback(() => {
    if (isPaused || endedRef.current || flyingRef.current) return;
    const angle = aimAngleRef.current;
    const speed = 11.5;
    flyingRef.current = {
      x: LAUNCHER_X,
      y: LAUNCHER_Y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: currentRef.current,
    };
    sound.slide();
    movesRef.current += 1;
    onMovesChange?.(movesRef.current);
  }, [isPaused, onMovesChange]);

  const updateAimFromClient = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * WIDTH;
    const y = ((clientY - rect.top) / rect.height) * HEIGHT;
    const dx = x - LAUNCHER_X;
    const dy = y - LAUNCHER_Y;
    let angle = Math.atan2(dy, dx);
    if (angle > -0.18) angle = -0.18;
    if (angle < -Math.PI + 0.18) angle = -Math.PI + 0.18;
    aimAngleRef.current = angle;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const snapBubble = (fb: FlyingBubble) => {
      const grid = gridRef.current;
      let bestR = 0;
      let bestC = 0;
      let bestD = Infinity;
      const maxSearchRows = grid.length + 2;
      for (let r = 0; r < maxSearchRows; r++) {
        const len = maxColsForRow(r);
        for (let c = 0; c < len; c++) {
          if (grid[r]?.[c]) continue;
          const pos = cellToXY(r, c);
          const d = Math.hypot(pos.x - fb.x, pos.y - fb.y);
          if (d < bestD) {
            bestD = d;
            bestR = r;
            bestC = c;
          }
        }
      }
      while (grid.length <= bestR) {
        grid.push(Array(maxColsForRow(grid.length)).fill(null));
      }
      grid[bestR][bestC] = fb.color;

      // BFS match cluster
      const visited = new Set<string>();
      const cluster: Array<[number, number]> = [];
      const queue: Array<[number, number]> = [[bestR, bestC]];
      visited.add(`${bestR},${bestC}`);
      while (queue.length > 0) {
        const [cr, cc] = queue.shift()!;
        cluster.push([cr, cc]);
        for (const [nr, nc] of neighbors(cr, cc)) {
          const key = `${nr},${nc}`;
          if (visited.has(key)) continue;
          if (nr >= 0 && nr < grid.length && nc >= 0 && nc < maxColsForRow(nr) && grid[nr][nc] === fb.color) {
            visited.add(key);
            queue.push([nr, nc]);
          }
        }
      }

      if (cluster.length >= 3) {
        sound.bubblePop(cluster.length);
        cluster.forEach(([r, c]) => {
          const p = cellToXY(r, c);
          fallingRef.current.push({ x: p.x, y: p.y, vy: -2 - Math.random() * 2, color: fb.color });
          grid[r][c] = null;
        });
        scoreRef.current += cluster.length * 50;

        // Drop floating islands not connected to row 0
        const connected = new Set<string>();
        const q2: Array<[number, number]> = [];
        for (let c = 0; c < maxColsForRow(0); c++) {
          if (grid[0]?.[c]) {
            connected.add(`0,${c}`);
            q2.push([0, c]);
          }
        }
        while (q2.length > 0) {
          const [cr, cc] = q2.shift()!;
          for (const [nr, nc] of neighbors(cr, cc)) {
            const key = `${nr},${nc}`;
            if (connected.has(key)) continue;
            if (nr >= 0 && nr < grid.length && nc >= 0 && nc < maxColsForRow(nr) && grid[nr][nc]) {
              connected.add(key);
              q2.push([nr, nc]);
            }
          }
        }
        let dropped = 0;
        for (let r = 0; r < grid.length; r++) {
          for (let c = 0; c < maxColsForRow(r); c++) {
            const colVal = grid[r][c];
            if (colVal && !connected.has(`${r},${c}`)) {
              const p = cellToXY(r, c);
              fallingRef.current.push({ x: p.x, y: p.y, vy: -1, color: colVal });
              grid[r][c] = null;
              dropped++;
            }
          }
        }
        if (dropped > 0) scoreRef.current += dropped * 80;
        onScoreChange(scoreRef.current);
      } else {
        sound.pop();
      }

      // Check win or game over
      let anyLeft = false;
      let lowestY = 0;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < maxColsForRow(r); c++) {
          if (grid[r][c]) {
            anyLeft = true;
            lowestY = Math.max(lowestY, cellToXY(r, c).y + R);
          }
        }
      }

      if (!anyLeft) {
        endedRef.current = true;
        const stars = movesRef.current <= 28 ? 3 : movesRef.current <= 45 ? 2 : 1;
        onWin({
          score: scoreRef.current + 300,
          stars,
          moves: movesRef.current,
          levelCompleted: level,
          subtitle: 'Popped every last bubble!',
        });
        return;
      }

      if (lowestY >= DANGER_Y) {
        endedRef.current = true;
        onGameOver({ score: scoreRef.current, reason: 'The bubbles reached the launcher line!' });
        return;
      }

      currentRef.current = nextRef.current;
      nextRef.current = randomAvailableColor();
      setPreviewColors([currentRef.current, nextRef.current]);
    };

    const drawGlossyBubble = (x: number, y: number, color: string, radius = R - 1) => {
      const grad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.32, radius * 0.12, x, y, radius);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.28, color);
      grad.addColorStop(1, '#0F172A55');
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x - radius * 0.3, y - radius * 0.35, radius * 0.28, radius * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fill();
    };

    let rafId = 0;
    const loop = () => {
      // Background
      const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
      bg.addColorStop(0, '#38BDF8');
      bg.addColorStop(0.65, '#BAE6FD');
      bg.addColorStop(1, '#EFF6FF');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Soft decorative clouds
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(65, 360, 48, 0, Math.PI * 2);
      ctx.arc(105, 370, 38, 0, Math.PI * 2);
      ctx.arc(360, 320, 54, 0, Math.PI * 2);
      ctx.fill();

      // Danger line
      ctx.save();
      ctx.setLineDash([8, 8]);
      ctx.strokeStyle = 'rgba(244,63,94,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, DANGER_Y);
      ctx.lineTo(WIDTH, DANGER_Y);
      ctx.stroke();
      ctx.restore();

      // Aim trajectory (longer when hint active)
      if (!endedRef.current) {
        const steps = showHintRef.current > 0 ? 55 : 22;
        if (showHintRef.current > 0) showHintRef.current--;
        let ax = LAUNCHER_X;
        let ay = LAUNCHER_Y;
        let avx = Math.cos(aimAngleRef.current) * 14;
        const avy = Math.sin(aimAngleRef.current) * 14;
        ctx.fillStyle = showHintRef.current > 0 ? '#FACC15' : 'rgba(255,255,255,0.85)';
        for (let i = 0; i < steps; i++) {
          ax += avx;
          ay += avy;
          if (ax < R + 4 || ax > WIDTH - R - 4) {
            avx = -avx;
            ax = Math.max(R + 4, Math.min(WIDTH - R - 4, ax));
          }
          if (ay < R) break;
          ctx.beginPath();
          ctx.arc(ax, ay, showHintRef.current > 0 ? 4.2 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw grid bubbles
      const grid = gridRef.current;
      for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < maxColsForRow(r); c++) {
          const col = grid[r][c];
          if (!col) continue;
          const p = cellToXY(r, c);
          drawGlossyBubble(p.x, p.y, col);
        }
      }

      // Update flying bubble
      if (!isPaused && flyingRef.current) {
        const fb = flyingRef.current;
        fb.x += fb.vx;
        fb.y += fb.vy;
        if (fb.x <= R + 4 || fb.x >= WIDTH - R - 4) {
          fb.vx = -fb.vx;
          fb.x = Math.max(R + 4, Math.min(WIDTH - R - 4, fb.x));
        }
        let hit = fb.y <= R + 6;
        if (!hit) {
          for (let r = 0; r < grid.length && !hit; r++) {
            for (let c = 0; c < maxColsForRow(r); c++) {
              if (!grid[r][c]) continue;
              const p = cellToXY(r, c);
              if (Math.hypot(p.x - fb.x, p.y - fb.y) <= R * 1.82) {
                hit = true;
                break;
              }
            }
          }
        }
        if (hit) {
          flyingRef.current = null;
          snapBubble(fb);
        } else {
          drawGlossyBubble(fb.x, fb.y, fb.color);
        }
      } else if (flyingRef.current) {
        drawGlossyBubble(flyingRef.current.x, flyingRef.current.y, flyingRef.current.color);
      }

      // Falling bubbles FX
      fallingRef.current = fallingRef.current.filter((b) => {
        b.y += b.vy;
        b.vy += 0.45;
        drawGlossyBubble(b.x, b.y, b.color, R * 0.88);
        return b.y < HEIGHT + 30;
      });

      // Launcher base
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.arc(LAUNCHER_X, LAUNCHER_Y + 4, 30, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.arc(LAUNCHER_X, LAUNCHER_Y, 26, 0, Math.PI * 2);
      ctx.fill();
      drawGlossyBubble(LAUNCHER_X, LAUNCHER_Y, currentRef.current, R);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPaused, level, onGameOver, onScoreChange, onWin, randomAvailableColor]);

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-3">
      <div className="w-full rounded-[2rem] overflow-hidden border-4 border-white shadow-[0_12px_0_rgba(14,165,233,0.22)] bg-sky-300">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          onPointerMove={(e) => updateAimFromClient(e.clientX, e.clientY)}
          onPointerDown={(e) => {
            updateAimFromClient(e.clientX, e.clientY);
            shoot();
          }}
          className="w-full h-auto block touch-none cursor-crosshair"
        />
      </div>

      {/* Next bubble & swap button */}
      <div className="flex items-center gap-4 bg-white rounded-2xl px-5 py-2.5 border-2 border-sky-200 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <span>Now</span>
          <span
            style={{ backgroundColor: previewColors[0] }}
            className="w-7 h-7 rounded-full border-2 border-white shadow"
          />
        </div>
        <button
          onClick={swapBubble}
          className="btn-3d inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-100 text-blue-700 font-display font-bold text-sm shadow-[0_3px_0_#BAE6FD] cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Swap
        </button>
        <div className="flex items-center gap-2 text-sm font-bold text-slate-600">
          <span
            style={{ backgroundColor: previewColors[1] }}
            className="w-7 h-7 rounded-full border-2 border-white shadow"
          />
          <span>Next</span>
        </div>
      </div>
    </div>
  );
};
