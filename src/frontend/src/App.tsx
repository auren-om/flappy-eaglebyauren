import React, { useRef, useEffect, useCallback, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Eagle {
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  flapAngle: number;
  flapDir: number;
}

interface Building {
  x: number;
  gapY: number;
  gapHeight: number;
  width: number;
  scored: boolean;
}

interface Cloud {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface WindowRect {
  x: number;
  y: number;
  w: number;
  h: number;
  lit: boolean;
}

interface BgBuilding {
  x: number;
  y: number;
  width: number;
  height: number;
  windows: WindowRect[];
}

type GameState = "ready" | "playing" | "dead";

// ─── Constants ────────────────────────────────────────────────────────────────
const GRAVITY = 0.45;
const JUMP_VELOCITY = -9;
const BASE_BUILDING_SPEED = 3;
const BUILDING_INTERVAL = 280;
const EAGLE_X = 120;
const GAP_HEIGHT = 180;
const EAGLE_W = 56;
const EAGLE_H = 40;
const COLLISION_PADDING = 8;

const CLR_SKY_TOP = "#04070e";
const CLR_SKY_MID = "#0a1628";
const CLR_SKY_BOT = "#1a2d4a";
const CLR_HORIZON = "#d97a1a";
const CLR_BUILDING_DARK = "#0d1b2e";
const CLR_BUILDING_MID = "#142338";
const CLR_GOLD = "#e8a020";
const CLR_GOLD_BRIGHT = "#f5c842";
const CLR_WINDOW_LIT = "#ffd96e";
const CLR_WINDOW_DIM = "#2a3f5c";
const CLR_OBSTACLE_TOP = "#1e3a5a";
const CLR_OBSTACLE_MID = "#2a4f7a";
const CLR_OBSTACLE_EDGE = "#3d6e9e";
const CLR_MOON = "#e8e4d0";
const CLR_CLOUD = "rgba(160,180,210,0.18)";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function genWindows(x: number, y: number, w: number, h: number): WindowRect[] {
  const wins: WindowRect[] = [];
  const cols = Math.max(1, Math.floor(w / 14));
  const rows = Math.max(1, Math.floor(h / 16));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      wins.push({
        x: x + 3 + c * 14,
        y: y + 4 + r * 16,
        w: 7,
        h: 9,
        lit: Math.random() > 0.35,
      });
    }
  }
  return wins;
}

function genBgBuildings(canvasW: number, canvasH: number): BgBuilding[] {
  const buildings: BgBuilding[] = [];
  const groundY = canvasH - 60;
  let x = 0;
  while (x < canvasW + 200) {
    const bw = 40 + Math.random() * 80;
    const bh = 80 + Math.random() * 260;
    const bx = x;
    const by = groundY - bh;
    buildings.push({
      x: bx,
      y: by,
      width: bw,
      height: bh,
      windows: genWindows(bx, by, bw, bh),
    });
    x += bw + 4 + Math.random() * 10;
  }
  return buildings;
}

function genStars(count: number, w: number, h: number): Star[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * (h * 0.55),
    r: Math.random() * 1.5 + 0.3,
    alpha: 0.4 + Math.random() * 0.6,
  }));
}

function genClouds(count: number, w: number, h: number): Cloud[] {
  return Array.from({ length: count }, (_, i) => ({
    x: (i / count) * w * 1.4,
    y: 30 + Math.random() * (h * 0.35),
    width: 80 + Math.random() * 100,
    height: 30 + Math.random() * 30,
    speed: 0.3 + Math.random() * 0.4,
  }));
}

// ─── Draw Functions ───────────────────────────────────────────────────────────
function drawSky(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, CLR_SKY_TOP);
  grad.addColorStop(0.45, CLR_SKY_MID);
  grad.addColorStop(0.82, CLR_SKY_BOT);
  grad.addColorStop(1, CLR_HORIZON);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function drawMoon(ctx: CanvasRenderingContext2D, w: number) {
  const mx = w - 90;
  const my = 60;
  ctx.save();
  ctx.shadowColor = CLR_MOON;
  ctx.shadowBlur = 28;
  ctx.beginPath();
  ctx.arc(mx, my, 28, 0, Math.PI * 2);
  ctx.fillStyle = CLR_MOON;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(0,0,0,0.1)";
  ctx.beginPath();
  ctx.arc(mx + 8, my - 6, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx - 6, my + 8, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStars(ctx: CanvasRenderingContext2D, stars: Star[]) {
  for (const s of stars) {
    ctx.save();
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawClouds(ctx: CanvasRenderingContext2D, clouds: Cloud[]) {
  for (const c of clouds) {
    ctx.save();
    ctx.fillStyle = CLR_CLOUD;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.width / 2, c.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      c.x - c.width * 0.22,
      c.y + 4,
      c.width * 0.32,
      c.height * 0.4,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      c.x + c.width * 0.22,
      c.y + 4,
      c.width * 0.3,
      c.height * 0.38,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }
}

function drawBgBuildings(
  ctx: CanvasRenderingContext2D,
  buildings: BgBuilding[],
  canvasH: number,
) {
  for (const b of buildings) {
    const grad = ctx.createLinearGradient(b.x, b.y, b.x + b.width, b.y);
    grad.addColorStop(0, CLR_BUILDING_DARK);
    grad.addColorStop(0.5, CLR_BUILDING_MID);
    grad.addColorStop(1, CLR_BUILDING_DARK);
    ctx.fillStyle = grad;
    ctx.fillRect(b.x, b.y, b.width, b.height + (canvasH - b.y - b.height));
    for (const win of b.windows) {
      ctx.fillStyle = win.lit ? CLR_WINDOW_LIT : CLR_WINDOW_DIM;
      ctx.globalAlpha = win.lit ? 0.8 : 0.3;
      ctx.fillRect(win.x, win.y, win.w, win.h);
    }
    ctx.globalAlpha = 1;
  }
}

function drawGround(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const groundY = h - 60;
  const grad = ctx.createLinearGradient(0, groundY, 0, h);
  grad.addColorStop(0, "#0a1a2e");
  grad.addColorStop(1, "#060e1c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, groundY, w, 60);
  ctx.strokeStyle = CLR_GOLD;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawObstacleBuilding(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  isTop: boolean,
) {
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, CLR_OBSTACLE_TOP);
  grad.addColorStop(0.4, CLR_OBSTACLE_MID);
  grad.addColorStop(1, CLR_OBSTACLE_TOP);
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = CLR_OBSTACLE_EDGE;
  ctx.fillRect(bx, by, 3, bh);
  ctx.fillRect(bx + bw - 3, by, 3, bh);
  const capH = 18;
  const capY = isTop ? by + bh - capH : by;
  ctx.fillStyle = CLR_OBSTACLE_MID;
  ctx.fillRect(bx - 4, capY, bw + 8, capH);
  ctx.fillStyle = CLR_OBSTACLE_EDGE;
  ctx.fillRect(bx - 4, isTop ? capY + capH - 3 : capY, bw + 8, 3);
  const cols = Math.max(2, Math.floor(bw / 18));
  const startRow = isTop ? 0 : 2;
  const maxRows = Math.floor((bh - capH - 8) / 18);
  for (let r = startRow; r < Math.min(startRow + 6, maxRows); r++) {
    for (let c = 0; c < cols; c++) {
      const wx = bx + 8 + c * 18;
      const wy = isTop ? by + 8 + r * 18 : by + capH + 8 + (r - 2) * 18;
      ctx.fillStyle = Math.random() > 0.4 ? CLR_WINDOW_LIT : CLR_WINDOW_DIM;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(wx, wy, 8, 11);
    }
  }
  ctx.globalAlpha = 1;
}

function drawEagle(
  ctx: CanvasRenderingContext2D,
  ex: number,
  ey: number,
  ew: number,
  eh: number,
  flapAngle: number,
  vy: number,
) {
  ctx.save();
  const cx = ex + ew / 2;
  const cy = ey + eh / 2;
  const tilt = Math.max(-0.5, Math.min(0.8, vy * 0.04));
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.shadowColor = CLR_GOLD;
  ctx.shadowBlur = 14;
  // Body
  ctx.fillStyle = CLR_GOLD;
  ctx.beginPath();
  ctx.ellipse(0, 2, ew * 0.28, eh * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail feathers
  ctx.fillStyle = "#c47a10";
  ctx.beginPath();
  ctx.moveTo(-ew * 0.28, 4);
  ctx.lineTo(-ew * 0.52, 2);
  ctx.lineTo(-ew * 0.48, 8);
  ctx.lineTo(-ew * 0.44, -2);
  ctx.lineTo(-ew * 0.42, 6);
  ctx.closePath();
  ctx.fill();
  const wingSpread = Math.sin(flapAngle) * eh * 0.45;
  // Left wing
  ctx.fillStyle = CLR_GOLD_BRIGHT;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(
    -ew * 0.55,
    -wingSpread - 4,
    -ew * 0.6,
    -wingSpread * 0.6,
  );
  ctx.quadraticCurveTo(-ew * 0.35, -wingSpread * 0.1, 0, 4);
  ctx.closePath();
  ctx.fill();
  // Right wing
  ctx.fillStyle = CLR_GOLD;
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.quadraticCurveTo(ew * 0.55, -wingSpread - 4, ew * 0.6, -wingSpread * 0.6);
  ctx.quadraticCurveTo(ew * 0.35, -wingSpread * 0.1, 0, 4);
  ctx.closePath();
  ctx.fill();
  // Wing feather tips
  ctx.strokeStyle = "#c47a10";
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const wx = -ew * 0.6 + t * ew * 0.35;
    const wy = -wingSpread * (1 - t * 0.6) - 4;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx - 4, wy - 6 + t * 4);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // Head
  ctx.fillStyle = "#f0d060";
  ctx.beginPath();
  ctx.ellipse(ew * 0.2, -eh * 0.12, eh * 0.18, eh * 0.16, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // White head markings
  ctx.fillStyle = "#fffde8";
  ctx.beginPath();
  ctx.ellipse(ew * 0.22, -eh * 0.14, eh * 0.12, eh * 0.1, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye
  ctx.fillStyle = "#1a0a00";
  ctx.beginPath();
  ctx.arc(ew * 0.28, -eh * 0.16, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ew * 0.285, -eh * 0.17, 1, 0, Math.PI * 2);
  ctx.fill();
  // Beak
  ctx.fillStyle = CLR_GOLD_BRIGHT;
  ctx.beginPath();
  ctx.moveTo(ew * 0.34, -eh * 0.13);
  ctx.lineTo(ew * 0.52, -eh * 0.09);
  ctx.lineTo(ew * 0.38, -eh * 0.06);
  ctx.closePath();
  ctx.fill();
  // Talons
  ctx.strokeStyle = "#c47a10";
  ctx.lineWidth = 1.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-ew * 0.1, eh * 0.28);
  ctx.lineTo(-ew * 0.16, eh * 0.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-ew * 0.08, eh * 0.29);
  ctx.lineTo(-ew * 0.04, eh * 0.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ew * 0.1, eh * 0.28);
  ctx.lineTo(ew * 0.16, eh * 0.38);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ew * 0.08, eh * 0.29);
  ctx.lineTo(ew * 0.04, eh * 0.38);
  ctx.stroke();
  ctx.restore();
}

// ─── Game Component ───────────────────────────────────────────────────────────
export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameStateRef = useRef<GameState>("ready");
  const frameRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const bestScoreRef = useRef<number>(0);
  const tickRef = useRef<number>(0);

  const eagleRef = useRef<Eagle>({
    x: EAGLE_X,
    y: 260,
    vy: 0,
    width: EAGLE_W,
    height: EAGLE_H,
    flapAngle: 0,
    flapDir: 1,
  });

  const buildingsRef = useRef<Building[]>([]);
  const bgBuildingsRef = useRef<BgBuilding[]>([]);
  const bgOffsetRef = useRef<number>(0);
  const cloudsRef = useRef<Cloud[]>([]);
  const starsRef = useRef<Star[]>([]);

  const [displayState, setDisplayState] = useState<GameState>("ready");
  const [displayScore, setDisplayScore] = useState(0);
  const [displayBest, setDisplayBest] = useState(0);

  const getCanvasDims = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return { w: 800, h: 500 };
    return { w: canvas.width, h: canvas.height };
  }, []);

  const initScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    eagleRef.current = {
      x: EAGLE_X,
      y: h / 2,
      vy: 0,
      width: EAGLE_W,
      height: EAGLE_H,
      flapAngle: 0,
      flapDir: 1,
    };
    buildingsRef.current = [];
    bgBuildingsRef.current = genBgBuildings(w, h);
    cloudsRef.current = genClouds(6, w, h);
    starsRef.current = genStars(80, w, h);
    bgOffsetRef.current = 0;
    scoreRef.current = 0;
    tickRef.current = 0;
    setDisplayScore(0);
  }, []);

  const spawnBuilding = useCallback((canvasW: number, canvasH: number) => {
    const groundY = canvasH - 60;
    const minGapY = 80;
    const maxGapY = groundY - GAP_HEIGHT - 40;
    const gapY = minGapY + Math.random() * (maxGapY - minGapY);
    buildingsRef.current.push({
      x: canvasW + 10,
      gapY,
      gapHeight: GAP_HEIGHT,
      width: 70,
      scored: false,
    });
  }, []);

  const jump = useCallback(() => {
    if (gameStateRef.current === "dead") return;
    if (gameStateRef.current === "ready") {
      gameStateRef.current = "playing";
      setDisplayState("playing");
    }
    eagleRef.current.vy = JUMP_VELOCITY;
    eagleRef.current.flapAngle = Math.PI * 1.5;
  }, []);

  const restart = useCallback(() => {
    initScene();
    gameStateRef.current = "ready";
    setDisplayState("ready");
  }, [initScene]);

  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { w, h } = getCanvasDims();
    const state = gameStateRef.current;
    const eagle = eagleRef.current;
    const groundY = h - 60;

    tickRef.current++;

    if (state === "playing") {
      eagle.vy += GRAVITY;
      eagle.y += eagle.vy;
      eagle.flapAngle += 0.22 * eagle.flapDir;
      if (eagle.flapAngle > Math.PI * 1.8 || eagle.flapAngle < 0)
        eagle.flapDir *= -1;

      const speed =
        BASE_BUILDING_SPEED + Math.floor(scoreRef.current / 5) * 0.3;

      bgOffsetRef.current += speed * 0.4;
      if (bgOffsetRef.current > 200) {
        bgOffsetRef.current = 0;
        bgBuildingsRef.current = genBgBuildings(w, h);
      }

      for (const c of cloudsRef.current) {
        c.x -= c.speed;
        if (c.x + c.width < 0) {
          c.x = w + 40;
          c.y = 30 + Math.random() * (h * 0.35);
        }
      }

      if (tickRef.current % Math.round(BUILDING_INTERVAL / speed) === 0) {
        spawnBuilding(w, h);
      }

      for (const b of buildingsRef.current) {
        b.x -= speed;
        const eagleCx = eagle.x + eagle.width / 2;
        if (!b.scored && eagleCx > b.x + b.width) {
          b.scored = true;
          scoreRef.current++;
          if (scoreRef.current > bestScoreRef.current)
            bestScoreRef.current = scoreRef.current;
          setDisplayScore(scoreRef.current);
          setDisplayBest(bestScoreRef.current);
        }
      }

      buildingsRef.current = buildingsRef.current.filter(
        (b) => b.x + b.width > 0,
      );

      // Collision: ground & ceiling
      if (eagle.y + eagle.height > groundY || eagle.y < 0) {
        gameStateRef.current = "dead";
        setDisplayState("dead");
        return;
      }

      // Collision: buildings
      const ex = eagle.x + COLLISION_PADDING;
      const ey = eagle.y + COLLISION_PADDING;
      const ew = eagle.width - COLLISION_PADDING * 2;
      const eh = eagle.height - COLLISION_PADDING * 2;
      for (const b of buildingsRef.current) {
        if (ex + ew < b.x || ex > b.x + b.width) continue;
        const topH = b.gapY;
        const botY = b.gapY + b.gapHeight;
        if (ey < topH || ey + eh > botY) {
          gameStateRef.current = "dead";
          setDisplayState("dead");
          return;
        }
      }
    } else if (state === "ready") {
      eagle.y = h / 2 + Math.sin(tickRef.current * 0.04) * 10;
      eagle.vy = 0;
      eagle.flapAngle += 0.12 * eagle.flapDir;
      if (eagle.flapAngle > Math.PI * 1.8 || eagle.flapAngle < 0)
        eagle.flapDir *= -1;
      for (const c of cloudsRef.current) {
        c.x -= c.speed * 0.5;
        if (c.x + c.width < 0) c.x = w + 40;
      }
    }

    // ── Draw ──────────────────────────────────────────────────────────────────
    drawSky(ctx, w, h);
    drawMoon(ctx, w);
    drawStars(ctx, starsRef.current);
    drawClouds(ctx, cloudsRef.current);
    ctx.save();
    ctx.translate(-bgOffsetRef.current % 200, 0);
    drawBgBuildings(ctx, bgBuildingsRef.current, h);
    ctx.restore();
    drawBgBuildings(ctx, bgBuildingsRef.current, h);

    for (const b of buildingsRef.current) {
      drawObstacleBuilding(ctx, b.x, 0, b.width, b.gapY, true);
      const botY = b.gapY + b.gapHeight;
      drawObstacleBuilding(ctx, b.x, botY, b.width, groundY - botY, false);
    }

    drawGround(ctx, w, h);
    drawEagle(
      ctx,
      eagle.x,
      eagle.y,
      eagle.width,
      eagle.height,
      eagle.flapAngle,
      eagle.vy,
    );

    frameRef.current = requestAnimationFrame(gameLoop);
  }, [spawnBuilding, getCanvasDims]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      initScene();
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [initScene]);

  useEffect(() => {
    frameRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [gameLoop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      }
      if (e.code === "KeyR" && gameStateRef.current === "dead") restart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [jump, restart]);

  const handleCanvasInteract = useCallback(() => {
    if (displayState === "dead") return;
    jump();
  }, [displayState, jump]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-background cursor-pointer select-none"
      onClick={handleCanvasInteract}
      onKeyUp={handleCanvasInteract}
      aria-label="Flappy Eagle game — click or press Space to flap"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Score HUD */}
      {displayState === "playing" && (
        <div
          data-ocid="score.display"
          className="absolute top-5 left-1/2 -translate-x-1/2 flex items-center gap-3 pointer-events-none"
        >
          <span className="arcade-score drop-shadow-[0_0_12px_rgba(232,160,32,0.7)]">
            {displayScore}
          </span>
        </div>
      )}

      {/* Start Screen */}
      {displayState === "ready" && (
        <div
          data-ocid="start.panel"
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
        >
          <div className="flex flex-col items-center gap-6 animate-[fade-in_0.6s_ease-out]">
            <div className="text-center">
              <h1
                className="font-display font-bold text-foreground drop-shadow-[0_0_20px_rgba(232,160,32,0.5)]"
                style={{
                  fontSize: "clamp(2.5rem,6vw,4.5rem)",
                  letterSpacing: "0.05em",
                }}
              >
                FLAPPY
              </h1>
              <h1
                className="font-display font-bold text-accent drop-shadow-[0_0_30px_rgba(232,160,32,0.8)]"
                style={{
                  fontSize: "clamp(3rem,7vw,5rem)",
                  letterSpacing: "0.08em",
                  marginTop: "-0.15em",
                }}
              >
                EAGLE
              </h1>
            </div>
            <div className="flex flex-col items-center gap-2">
              <p className="font-body text-muted-foreground text-base tracking-wide">
                Tap, click or press{" "}
                <kbd className="px-2 py-0.5 rounded bg-card border border-border text-foreground text-sm font-mono">
                  Space
                </kbd>{" "}
                to fly
              </p>
              {displayBest > 0 && (
                <p className="font-display text-accent text-sm tracking-widest">
                  BEST: {displayBest}
                </p>
              )}
            </div>
            <div className="flex flex-col items-center gap-1 mt-2">
              <div className="w-1.5 h-6 rounded-full bg-accent opacity-80 animate-bounce" />
              <p className="font-body text-muted-foreground text-xs tracking-widest uppercase">
                Touch to start
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay */}
      {displayState === "dead" && (
        <div
          data-ocid="gameover.dialog"
          className="absolute inset-0 flex items-center justify-center"
          style={{
            background: "rgba(4,7,14,0.75)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            className="flex flex-col items-center gap-6 rounded-2xl border border-border p-10 shadow-2xl animate-[fade-in_0.4s_ease-out]"
            style={{ background: "oklch(0.16 0.03 258 / 0.95)", minWidth: 320 }}
          >
            <h2
              className="game-over-title drop-shadow-[0_0_18px_rgba(255,255,255,0.2)]"
              data-ocid="gameover.title"
            >
              GAME OVER
            </h2>
            <div className="flex flex-col items-center gap-1">
              <p className="font-body text-foreground text-xl tracking-wide">
                SCORE:{" "}
                <span className="font-display font-bold text-foreground text-2xl">
                  {displayScore}
                </span>
              </p>
              {displayBest > 0 && (
                <p className="font-display font-bold text-accent text-lg tracking-widest">
                  BEST: {displayBest}
                </p>
              )}
            </div>
            <div className="flex gap-4">
              <button
                type="button"
                data-ocid="gameover.play_again_button"
                className="game-button"
                onClick={(e) => {
                  e.stopPropagation();
                  restart();
                }}
              >
                PLAY AGAIN
              </button>
            </div>
            <p className="font-body text-muted-foreground text-xs tracking-widest">
              Press{" "}
              <kbd className="px-1 py-0.5 rounded bg-card border border-border text-xs font-mono">
                R
              </kbd>{" "}
              to restart
            </p>
          </div>
        </div>
      )}

      {/* Branding */}
      <div className="absolute bottom-2 right-3 pointer-events-none">
        <span className="font-body text-muted-foreground/50 text-xs">
          © {new Date().getFullYear()}. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            className="text-accent/60 hover:text-accent pointer-events-auto transition-colors"
            target="_blank"
            rel="noopener noreferrer"
          >
            caffeine.ai
          </a>
        </span>
      </div>
    </div>
  );
}
