// Port de references/started-games/03-tetris/game.js
import { MAX_SCORE } from "../../scores";
import type { GameEngineFactory, GameStats } from "../engine";
import {
  BLOCK,
  clearLines,
  collide,
  COLS,
  createBoard,
  ghostY,
  LINE_SCORES,
  merge,
  randomPiece,
  ROWS,
  tryRotate,
  type Matrix,
} from "./board";
import { createInput } from "./input";
import { CAIDA_PALETTE } from "./palette";

// Reparto del espacio de 800×600: tablero centrado y siguiente pieza al lado.
const WIDTH = 800;
const HEIGHT = 600;
const BOARD_X = (WIDTH - COLS * BLOCK) / 2;
const NEXT_X = 570;
const NEXT_Y = 40;
const NEXT_SIZE = 4 * BLOCK;

export const createCaidaEngine: GameEngineFactory = (
  canvas,
  { onStats, onGameOver },
) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El canvas no admite un contexto 2D");
  const ctx: CanvasRenderingContext2D = context;
  const palette = CAIDA_PALETTE;
  // La fuente pixel del tema; el canvas no resuelve var() por sí solo.
  const pixelFont =
    (typeof getComputedStyle === "function" &&
      getComputedStyle(canvas).getPropertyValue("--font-pixel").trim()) ||
    "monospace";

  // Estado de la partida
  const board = createBoard();
  let next = randomPiece();
  let current = next;
  let score = 0;
  let lines = 0;
  let level = 1;
  let dropInterval = 1000;
  let dropAccum = 0;
  let over = false;

  // Estado del bucle
  let paused = false;
  let destroyed = false;
  let finished = false; // ya se avisó del final
  let frame = 0;
  let lastTime: number | null = null;
  let lastStats: GameStats | null = null;

  // ── Reglas ────────────────────────────────────────────────────────────────

  function spawn() {
    current = next;
    next = randomPiece();
    if (collide(board, current.shape, current.x, current.y)) over = true;
  }

  function addPoints(points: number) {
    score = Math.min(score + points, MAX_SCORE);
  }

  function lockPiece() {
    merge(board, current);
    const cleared = clearLines(board);
    if (cleared) {
      lines += cleared;
      addPoints((LINE_SCORES[cleared] || 0) * level); // nivel previo
      level = Math.floor(lines / 10) + 1;
      dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    }
    spawn();
  }

  function fits(dx: number, dy: number) {
    return !collide(board, current.shape, current.x + dx, current.y + dy);
  }

  function softDrop() {
    if (fits(0, 1)) {
      current.y++;
      addPoints(1);
    } else {
      lockPiece();
    }
  }

  function hardDrop() {
    const y = ghostY(board, current);
    addPoints((y - current.y) * 2);
    current.y = y;
    lockPiece();
  }

  function update(dt: number) {
    dropAccum += dt;
    if (dropAccum < dropInterval) return;
    dropAccum = 0; // el sobrante se descarta, como en el original
    if (fits(0, 1)) current.y++;
    else lockPiece();
  }

  // ── Dibujo ────────────────────────────────────────────────────────────────

  function drawBlock(
    originX: number,
    originY: number,
    column: number,
    row: number,
    type: number,
    alpha = 1,
  ) {
    if (!type) return;
    const x = originX + column * BLOCK + 1;
    const y = originY + row * BLOCK + 1;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = palette.pieces[type];
    // La pieza fantasma no brilla. shadowBlur va en píxeles reales.
    ctx.shadowColor = palette.pieces[type];
    ctx.shadowBlur = alpha === 1 ? palette.glow * (canvas.width / WIDTH) : 0;
    ctx.fillRect(x, y, BLOCK - 2, BLOCK - 2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = palette.highlight;
    ctx.fillRect(x, y, BLOCK - 2, 4);
    ctx.globalAlpha = 1;
  }

  function drawShape(
    originX: number,
    originY: number,
    shape: Matrix,
    column: number,
    row: number,
    alpha = 1,
  ) {
    for (let r = 0; r < shape.length; r++)
      for (let c = 0; c < shape[r].length; c++)
        drawBlock(originX, originY, column + c, row + r, shape[r][c], alpha);
  }

  function drawGrid() {
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.5;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(BOARD_X + c * BLOCK, 0);
      ctx.lineTo(BOARD_X + c * BLOCK, ROWS * BLOCK);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(BOARD_X, r * BLOCK);
      ctx.lineTo(BOARD_X + COLS * BLOCK, r * BLOCK);
      ctx.stroke();
    }
  }

  function draw() {
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = palette.board;
    ctx.fillRect(BOARD_X, 0, COLS * BLOCK, ROWS * BLOCK);
    drawGrid();
    drawShape(BOARD_X, 0, board, 0, 0);

    // Al terminar, la pieza que choca no se dibuja.
    if (!over) {
      const landing = ghostY(board, current);
      drawShape(BOARD_X, 0, current.shape, current.x, landing, 0.2);
      drawShape(BOARD_X, 0, current.shape, current.x, current.y);
    }

    ctx.fillStyle = palette.board;
    ctx.fillRect(NEXT_X, NEXT_Y, NEXT_SIZE, NEXT_SIZE);
    ctx.strokeStyle = palette.frame;
    ctx.lineWidth = 2;
    ctx.strokeRect(BOARD_X - 1, 1, COLS * BLOCK + 2, ROWS * BLOCK - 2);
    ctx.strokeRect(NEXT_X - 1, NEXT_Y - 1, NEXT_SIZE + 2, NEXT_SIZE + 2);
    ctx.fillStyle = palette.label;
    ctx.font = `11px ${pixelFont}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("SIGUIENTE", NEXT_X, NEXT_Y - 12);
    const offsetX = Math.floor((4 - next.shape[0].length) / 2);
    const offsetY = Math.floor((4 - next.shape.length) / 2);
    drawShape(NEXT_X, NEXT_Y, next.shape, offsetX, offsetY);
  }

  // ── Bucle y plataforma ────────────────────────────────────────────────────

  function emitStats() {
    if (
      lastStats &&
      lastStats.score === score &&
      lastStats.lines === lines &&
      lastStats.level === level
    )
      return;
    lastStats = { score, lines, level };
    onStats(lastStats);
  }

  // El reproductor toma la puntuación de onStats: va siempre antes del final.
  function report() {
    emitStats();
    if (over && !finished) {
      finished = true;
      onGameOver(score);
    }
  }

  function handleKey(code: string) {
    if (code === "ArrowLeft" && fits(-1, 0)) current.x--;
    else if (code === "ArrowRight" && fits(1, 0)) current.x++;
    else if (code === "ArrowDown") softDrop();
    else if (code === "ArrowUp" || code === "KeyX") tryRotate(board, current);
    else if (code === "Space") hardDrop();

    if (over) {
      cancelAnimationFrame(frame);
      draw(); // ya no habrá más frames
    }
    report();
  }

  const input = createInput(() => !paused && !destroyed && !over, handleKey);

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, 50); // en ms
    lastTime = ts;
    update(dt);
    draw();
    // Se programa antes de avisar: un callback puede pausar o destruir el motor.
    if (!over) frame = requestAnimationFrame(loop);
    report();
  }

  // Ajusta la resolución al tamaño en pantalla; el juego sigue en 800×600.
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return; // ruta oculta
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width; // cambiar el tamaño borra el lienzo y el contexto
    canvas.height = height;
    ctx.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0);
    draw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("resize", resize); // cubre cambios de zoom

  spawn(); // la primera pieza pasa a ser la actual y se elige la siguiente
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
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
      if (over) return;
      lastTime = null; // el tiempo en pausa no cuenta
      frame = requestAnimationFrame(loop);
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
