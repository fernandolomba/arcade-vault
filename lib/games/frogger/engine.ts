// Bucle y dibujo de FROGGER; las reglas están en state.ts.
import type { GameEngineFactory, GameStats } from "../engine";
import { createInput } from "./input";
import { DEFAULT_SKIN, isSkinId } from "../skins";
import { FROGGER_SKINS } from "./palette";
import {
  CELL,
  COLS,
  createState,
  frogPosition,
  MOUTH_COUNT,
  MOUTH_WIDTH,
  mouthStart,
  queueMove,
  ROW_GOALS,
  ROW_RIVER_BOT,
  ROW_RIVER_TOP,
  ROW_ROAD_BOT,
  ROW_ROAD_TOP,
  ROW_SAFE_MID,
  ROW_START,
  roundMs,
  ROWS,
  update,
  type Direction,
  type Entity,
  type Lane,
} from "./state";

// Espacio de 800×600 (como el resto de juegos): el tablero de 16×14 celdas se
// dibuja centrado, con margen para las esquinas curvas de la pantalla.
const WIDTH = 800;
const HEIGHT = 600;
const BOARD_W = COLS * CELL;
const BOARD_H = ROWS * CELL;
const BOARD_X = (WIDTH - BOARD_W) / 2;
const BOARD_Y = (HEIGHT - BOARD_H) / 2;
const MAX_FRAME_MS = 100;
const TIME_BAR_HEIGHT = 6;
const ANGLES: Record<Direction, number> = {
  up: 0,
  right: Math.PI / 2,
  down: Math.PI,
  left: -Math.PI / 2,
};

export const createFroggerEngine: GameEngineFactory = (
  canvas,
  { onStats, onGameOver },
  options,
) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El canvas no admite un contexto 2D");
  const ctx: CanvasRenderingContext2D = context;
  const skinPalette = (skin?: string) =>
    FROGGER_SKINS[isSkinId(skin) ? skin : DEFAULT_SKIN];
  let palette = skinPalette(options?.skin);
  const state = createState();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Estado del bucle
  let paused = false;
  let destroyed = false;
  let finished = false; // ya se avisó del final
  let frame = 0;
  let lastTime: number | null = null;
  let lastStats: GameStats | null = null;

  const input = createInput(
    () => !paused && !destroyed && state.outcome === "playing",
    (direction) => queueMove(state, direction),
  );

  // ── Dibujo ────────────────────────────────────────────────────────────────

  const rowY = (row: number) => row * CELL;

  // shadowBlur va en píxeles reales: se escala con el tamaño del canvas.
  function glow(color: string) {
    if (!palette.glow) return;
    ctx.shadowColor = color;
    ctx.shadowBlur = palette.glow * (canvas.width / WIDTH);
  }
  const unglow = () => {
    ctx.shadowBlur = 0;
  };
  // Esquinas redondeadas, o rectas en las skins "blocky".
  const roundedRect = (
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
  ) => ctx.roundRect(x, y, w, h, palette.blocky ? 0 : radius);

  function drawZones() {
    const band = (from: number, to: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, rowY(from), BOARD_W, (to - from + 1) * CELL);
    };
    band(ROW_GOALS, ROW_GOALS, palette.hedge);
    band(ROW_RIVER_TOP, ROW_RIVER_BOT, palette.river);
    band(ROW_SAFE_MID, ROW_SAFE_MID, palette.safe);
    band(ROW_ROAD_TOP, ROW_ROAD_BOT, palette.road);
    band(ROW_START, ROW_START, palette.safe);

    // ondas del río
    ctx.strokeStyle = palette.riverWave;
    ctx.lineWidth = 2 * palette.lineWidth;
    for (let row = ROW_RIVER_TOP; row <= ROW_RIVER_BOT; row++) {
      for (let x = (row % 2) * 30; x < BOARD_W; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, rowY(row) + 12);
        ctx.quadraticCurveTo(x + 15, rowY(row) + 6, x + 30, rowY(row) + 12);
        ctx.stroke();
      }
    }
    // motas de las franjas seguras
    ctx.fillStyle = palette.safeSpot;
    for (const row of [ROW_SAFE_MID, ROW_START])
      for (let x = 20; x < BOARD_W; x += 80)
        ctx.fillRect(x + (row % 2) * 40, rowY(row) + 14, 12, 12);
    // líneas discontinuas entre carriles
    ctx.fillStyle = palette.roadLine;
    for (let row = ROW_ROAD_TOP + 1; row <= ROW_ROAD_BOT; row++)
      for (let x = 0; x < BOARD_W; x += 60)
        ctx.fillRect(x, rowY(row) - 2, 30, 4);
  }

  function frogShape(
    x: number,
    y: number,
    facing: Direction,
    scale: number,
    dead: boolean,
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ANGLES[facing]);
    ctx.scale(scale, scale);
    const body = dead ? palette.dead : palette.frog;
    const dark = dead ? palette.dead : palette.frogDark;
    glow(body);
    // patas
    ctx.fillStyle = dark;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * 12, -8, 5, 8, sx * 0.5, 0, Math.PI * 2);
      ctx.ellipse(sx * 12, 9, 5, 8, -sx * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // cuerpo
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // ojos
    for (const sx of [-1, 1]) {
      ctx.fillStyle = palette.eye;
      ctx.beginPath();
      ctx.arc(sx * 7, -9, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.pupil;
      ctx.beginPath();
      ctx.arc(sx * 7, -10, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMouths() {
    for (let i = 0; i < MOUTH_COUNT; i++) {
      const x = mouthStart(i) * CELL;
      ctx.fillStyle = palette.mouth;
      ctx.fillRect(x, 4, MOUTH_WIDTH * CELL, CELL - 4);
      ctx.strokeStyle = palette.mouthEdge;
      ctx.lineWidth = 3 * palette.lineWidth;
      glow(palette.mouthEdge);
      ctx.strokeRect(x + 1.5, 5.5, MOUTH_WIDTH * CELL - 3, CELL - 7);
      unglow();
      if (state.mouths[i])
        frogShape(x + CELL, CELL / 2 + 2, "down", 0.9, false);
    }
  }

  function drawCar(entity: Entity, x: number, y: number, dir: 1 | -1) {
    const w = entity.width * CELL - 8;
    ctx.fillStyle = palette.cars[entity.variant % palette.cars.length];
    ctx.beginPath();
    roundedRect(x + 4, y + 8, w, 24, 6);
    ctx.fill();
    ctx.fillStyle = palette.carGlass;
    const glassX = dir === 1 ? x + 4 + w - 14 : x + 8;
    ctx.fillRect(glassX, y + 12, 8, 16);
    ctx.fillStyle = palette.wheel;
    for (const wx of [x + 10, x + 4 + w - 12]) {
      ctx.fillRect(wx, y + 5, 8, 4);
      ctx.fillRect(wx, y + 31, 8, 4);
    }
  }

  function drawTruck(entity: Entity, x: number, y: number, dir: 1 | -1) {
    const w = entity.width * CELL - 6;
    const cab = CELL - 4;
    const cabX = dir === 1 ? x + 3 + w - cab : x + 3;
    const boxX = dir === 1 ? x + 3 : x + 3 + cab;
    ctx.fillStyle = palette.truckBox;
    ctx.fillRect(boxX, y + 6, w - cab, 28);
    ctx.fillStyle = palette.truckCab;
    ctx.beginPath();
    roundedRect(cabX, y + 8, cab, 24, 5);
    ctx.fill();
    ctx.fillStyle = palette.carGlass;
    ctx.fillRect(dir === 1 ? cabX + cab - 11 : cabX + 4, y + 12, 7, 16);
    ctx.fillStyle = palette.wheel;
    for (let wx = x + 10; wx < x + w - 8; wx += 26) {
      ctx.fillRect(wx, y + 3, 8, 4);
      ctx.fillRect(wx, y + 33, 8, 4);
    }
  }

  function drawLog(entity: Entity, x: number, y: number) {
    const w = entity.width * CELL;
    ctx.fillStyle = palette.log;
    ctx.beginPath();
    roundedRect(x + 1, y + 6, w - 2, 28, 10);
    ctx.fill();
    ctx.strokeStyle = palette.logLine;
    ctx.lineWidth = 2 * palette.lineWidth;
    for (let lx = x + 14; lx < x + w - 10; lx += 22) {
      ctx.beginPath();
      ctx.moveTo(lx, y + 12);
      ctx.lineTo(lx + 8, y + 28);
      ctx.stroke();
    }
  }

  function drawTurtle(entity: Entity, x: number, y: number) {
    for (let i = 0; i < entity.width; i++) {
      const cx = x + i * CELL + CELL / 2;
      const cy = y + CELL / 2;
      if (entity.submerged) {
        ctx.strokeStyle = palette.turtleGhost;
        ctx.lineWidth = 2 * palette.lineWidth;
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }
      // a punto de sumergirse parpadea
      const blinkOff =
        entity.warning && Math.floor(state.clock / 120) % 2 === 0;
      if (blinkOff && !palette.softAlpha) continue;
      if (blinkOff) ctx.globalAlpha = 0.45;
      ctx.fillStyle = palette.turtle;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.turtleShell;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.turtle;
      ctx.lineWidth = 2 * palette.lineWidth;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawLane(lane: Lane) {
    const y = rowY(lane.row);
    for (const entity of lane.entities) {
      const x = entity.col * CELL;
      if (x > BOARD_W || x + entity.width * CELL < 0) continue;
      if (entity.type === "car") {
        glow(palette.cars[entity.variant % palette.cars.length]);
        drawCar(entity, x, y, lane.dir);
      } else if (entity.type === "truck") {
        glow(palette.truckCab);
        drawTruck(entity, x, y, lane.dir);
      } else if (entity.type === "log") {
        glow(palette.log);
        drawLog(entity, x, y);
      } else {
        glow(palette.turtle);
        drawTurtle(entity, x, y);
      }
      unglow();
    }
  }

  function drawFrog() {
    const pos = frogPosition(state.frog);
    const x = (pos.col + 0.5) * CELL;
    const y = (pos.row + 0.5) * CELL;
    if (state.outcome === "playing") {
      // salto: la rana "sube" un poco hacia la cámara
      const lift = reducedMotion.matches ? 0 : Math.sin(pos.t * Math.PI) * 0.25;
      frogShape(x, y, state.frog.facing, 1 + lift, false);
      return;
    }
    // muerte: parpadea en rosa
    if (Math.floor(state.dyingMs / 100) % 2 === 0)
      frogShape(x, y, state.frog.facing, 1, true);
  }

  function drawHud() {
    const ratio = Math.max(0, state.time / roundMs(state.level));
    const barColor =
      ratio > 0.5
        ? palette.timeOk
        : ratio > 0.25
          ? palette.timeWarn
          : palette.timeLow;
    ctx.fillStyle = barColor;
    glow(barColor);
    ctx.fillRect(0, 0, BOARD_W * ratio, TIME_BAR_HEIGHT);
    unglow();

    ctx.fillStyle = palette.hud;
    ctx.font = "bold 14px monospace";
    ctx.textBaseline = "alphabetic";
    const y = rowY(ROW_START) + CELL - 8;
    ctx.textAlign = "left";
    ctx.fillText(`PTS ${state.score}`, 8, y);
    ctx.fillText(`NIV ${state.level}`, 140, y);
    for (let i = 0; i < Math.max(0, state.lives); i++) {
      ctx.fillStyle = palette.frog;
      ctx.beginPath();
      ctx.arc(BOARD_W - 16 - i * 22, y - 5, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.translate(BOARD_X, BOARD_Y);
    ctx.beginPath();
    ctx.rect(0, 0, BOARD_W, BOARD_H);
    ctx.clip();
    drawZones();
    drawMouths();
    for (const lane of state.lanes) drawLane(lane);
    drawHud();
    drawFrog();
  }

  // ── Bucle y plataforma ────────────────────────────────────────────────────

  function emitStats() {
    const { score, level } = state;
    const lives = Math.max(0, state.lives);
    if (
      lastStats &&
      lastStats.score === score &&
      lastStats.lives === lives &&
      lastStats.level === level
    )
      return;
    lastStats = { score, lives, level };
    onStats(lastStats);
  }

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, MAX_FRAME_MS);
    lastTime = ts;
    update(state, dt);
    draw();
    const over = state.outcome === "lost";
    // Se programa antes de avisar: un callback puede pausar o destruir el motor.
    if (!over) frame = requestAnimationFrame(loop);
    // El reproductor toma la puntuación de onStats: va siempre antes del final.
    emitStats();
    if (over && !finished) {
      finished = true;
      onGameOver(state.score);
    }
  }

  // Ajusta la resolución al tamaño en pantalla; el juego sigue en 800×600.
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return; // ruta oculta
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width; // cambiar el tamaño borra el lienzo
    canvas.height = height;
    draw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("resize", resize); // cubre cambios de zoom

  resize();
  draw();
  emitStats();
  frame = requestAnimationFrame(loop);

  return {
    pause() {
      if (paused || destroyed) return;
      paused = true;
      cancelAnimationFrame(frame);
    },
    resume() {
      if (!paused || destroyed) return;
      paused = false;
      if (state.outcome === "lost") return;
      lastTime = null; // el tiempo en pausa no cuenta
      frame = requestAnimationFrame(loop);
    },
    setSkin(skin) {
      if (destroyed) return;
      palette = skinPalette(skin);
      draw(); // en pausa el bucle no redibuja
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      input.destroy();
    },
  };
};
