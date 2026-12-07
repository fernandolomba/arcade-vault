// Bucle y dibujo de SERPENTINA; las reglas están en state.ts.
import type { GameEngineFactory, GameStats } from "../engine";
import { FRUITS } from "./fruits";
import { createInput } from "./input";
import { SERPENTINA_PALETTE } from "./palette";
import {
  COLS,
  createState,
  DIRECTIONS,
  ROWS,
  step,
  tickMs,
  turn,
  type Cell,
} from "./state";

// Espacio de 800×600: la rejilla se dibuja centrada y algo reducida para que
// las esquinas curvas de la pantalla no tapen celdas.
const CELL = 40;
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;
const BOARD_SCALE = 0.95;
const BODY_WIDTH = 28;
const TIP_WIDTH = 12;
const TAPER_LENGTH = 3 * CELL; // tramo final que se estrecha
const FRUIT_PIXEL = 3;
const MAX_FRAME_MS = 100;
const END_DELAY_MS = 600; // se ve el choque antes de avisar del final
const SHAKE_MS = 260;

interface Point {
  x: number;
  y: number;
}

const center = (cell: Cell): Point => ({
  x: cell.x * CELL + CELL / 2,
  y: cell.y * CELL + CELL / 2,
});
const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** Punto de la línea a `at` unidades de su inicio, o `null` si no llega. */
function pointAt(points: Point[], at: number): Point | null {
  let left = at;
  for (let i = 1; i < points.length; i++) {
    const length = distance(points[i - 1], points[i]);
    if (left <= length)
      return mix(points[i - 1], points[i], length ? left / length : 0);
    left -= length;
  }
  return null;
}

export const createSerpentinaEngine: GameEngineFactory = (
  canvas,
  { onStats, onGameOver },
) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El canvas no admite un contexto 2D");
  const ctx: CanvasRenderingContext2D = context;
  const palette = SERPENTINA_PALETTE;
  const state = createState(FRUITS.length);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Estado del bucle
  let paused = false;
  let destroyed = false;
  let finished = false; // ya se avisó del final
  let frame = 0;
  let lastTime: number | null = null;
  let lastStats: GameStats | null = null;
  let elapsed = 0; // ms acumulados hacia el siguiente paso
  let clock = 0; // ms de juego, para el balanceo de la fruta
  let sinceEnd = 0; // ms desde el choque o la victoria
  let bulges: number[] = []; // pasos transcurridos desde cada bocado

  const playing = () => state.outcome === "playing";
  const input = createInput(
    () => !paused && !destroyed && playing(),
    (direction) => turn(state, direction),
  );

  // ── Dibujo ────────────────────────────────────────────────────────────────

  // shadowBlur va en píxeles reales: se escala con el tamaño del canvas.
  function glow(color: string) {
    ctx.shadowColor = color;
    ctx.shadowBlur = palette.glow * (canvas.width / WIDTH);
  }

  function circle(point: Point, radius: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBoard() {
    ctx.fillStyle = palette.boardA;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = palette.boardB;
    for (let y = 0; y < ROWS; y++)
      for (let x = y % 2; x < COLS; x += 2)
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    glow(palette.wall);
    ctx.strokeStyle = palette.wall;
    ctx.lineWidth = 4;
    ctx.strokeRect(-3, -3, WIDTH + 6, HEIGHT + 6);
    ctx.shadowBlur = 0;
  }

  function drawFruit() {
    const { fruit } = state;
    if (!fruit) return;
    const { x, y } = center(fruit);
    const halo = ctx.createRadialGradient(x, y, 4, x, y, 30);
    halo.addColorStop(0, palette.halo[0]);
    halo.addColorStop(1, palette.halo[1]);
    ctx.fillStyle = halo;
    ctx.fillRect(x - 30, y - 30, 60, 60);

    const { pixels } = FRUITS[fruit.kind];
    const bob = reducedMotion.matches
      ? 0
      : Math.round(Math.sin(clock / 240) * 2);
    const left = x - (pixels[0].length * FRUIT_PIXEL) / 2;
    const top = y - (pixels.length * FRUIT_PIXEL) / 2 + bob;
    pixels.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        const color = palette.fruit[row[column]];
        if (!color) continue;
        ctx.fillStyle = color;
        // medio píxel de más evita rendijas al escalar
        ctx.fillRect(
          left + column * FRUIT_PIXEL,
          top + rowIndex * FRUIT_PIXEL,
          FRUIT_PIXEL + 0.5,
          FRUIT_PIXEL + 0.5,
        );
      }
    });
  }

  // Línea central del cuerpo: la cabeza y la cola se desplazan entre celdas.
  function spine(progress: number): Point[] {
    const cells = state.snake.map(center);
    const points = [mix(cells[1], cells[0], progress), ...cells.slice(1)];
    if (state.removedTail) {
      const from = center(state.removedTail);
      points.push(mix(from, cells[cells.length - 1], progress));
    }
    return points;
  }

  // Una pasada completa por color, para que el borde rodee todo el cuerpo.
  function drawSilhouette(
    points: Point[],
    swollen: number[],
    color: string,
    extra: number,
    shine: boolean,
  ) {
    let total = 0;
    for (let i = 1; i < points.length; i++)
      total += distance(points[i - 1], points[i]);
    const taper = Math.min(TAPER_LENGTH, total * 0.6);
    // grosor a `at` unidades de la cabeza
    const widthAt = (at: number) =>
      TIP_WIDTH +
      (BODY_WIDTH - TIP_WIDTH) * Math.min(1, Math.max(0, (total - at) / taper));

    // tramo grueso: de la cabeza al inicio de la cola
    if (shine) glow(color);
    ctx.strokeStyle = color;
    ctx.lineWidth = BODY_WIDTH + extra;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    let left = total - taper;
    for (let i = 1; i < points.length && left > 0; i++) {
      const length = distance(points[i - 1], points[i]);
      const end =
        length > left
          ? mix(points[i - 1], points[i], left / length)
          : points[i];
      ctx.lineTo(end.x, end.y);
      left -= length;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // cola: círculos cada vez más pequeños
    for (let at = total - taper; at <= total; at += 2) {
      const point = pointAt(points, at);
      if (point) circle(point, (widthAt(at) + extra) / 2, color);
    }
    // los bultos encogen al llegar a la cola
    for (const at of swollen) {
      const point = pointAt(points, at);
      if (point) circle(point, widthAt(at) / 2 + 5 + extra / 2, color);
    }
    circle(points[0], 17 + extra / 2, color);
  }

  function drawEyes(head: Point, dead: boolean) {
    const forward = DIRECTIONS[state.direction];
    const side = { x: -forward.y, y: forward.x };
    for (const sign of [-1, 1]) {
      const eye = {
        x: head.x + forward.x * 5 + side.x * 8 * sign,
        y: head.y + forward.y * 5 + side.y * 8 * sign,
      };
      circle(eye, 6, palette.eye);
      if (!dead) {
        const pupil = { x: eye.x + forward.x * 2, y: eye.y + forward.y * 2 };
        circle(pupil, 3, palette.pupil);
        continue;
      }
      ctx.strokeStyle = palette.pupil;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eye.x - 3, eye.y - 3);
      ctx.lineTo(eye.x + 3, eye.y + 3);
      ctx.moveTo(eye.x + 3, eye.y - 3);
      ctx.lineTo(eye.x - 3, eye.y + 3);
      ctx.stroke();
    }
  }

  function drawSnake() {
    const dead = state.outcome === "lost";
    const progress = playing() ? Math.min(1, elapsed / tickMs(state.level)) : 1;
    const points = spine(progress);
    // Cada bocado baja por el cuerpo como un bulto.
    const swollen = bulges.map((age) => Math.max(0, age + progress - 1) * CELL);
    const edge = dead ? palette.deadEdge : palette.edge;
    drawSilhouette(points, swollen, edge, 6, true);
    const body = dead ? palette.dead : palette.body;
    drawSilhouette(points, swollen, body, 0, false);
    for (let d = 2; d < state.snake.length - 1; d += 2) {
      const spot = pointAt(points, d * CELL);
      if (spot) circle(spot, 4, dead ? palette.deadSpot : palette.spot);
    }
    drawEyes(points[0], dead);
  }

  function draw() {
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.translate(
      (WIDTH * (1 - BOARD_SCALE)) / 2,
      (HEIGHT * (1 - BOARD_SCALE)) / 2,
    );
    ctx.scale(BOARD_SCALE, BOARD_SCALE);
    // sacudida breve al chocar
    if (
      state.outcome === "lost" &&
      sinceEnd < SHAKE_MS &&
      !reducedMotion.matches
    ) {
      const force = 6 * (1 - sinceEnd / SHAKE_MS);
      ctx.translate(Math.sin(sinceEnd / 14) * force, 0);
    }
    drawBoard();
    drawFruit();
    drawSnake();
  }

  // ── Bucle y plataforma ────────────────────────────────────────────────────

  function advance(dt: number) {
    elapsed += dt;
    while (playing() && elapsed >= tickMs(state.level)) {
      elapsed -= tickMs(state.level);
      bulges = bulges
        .map((age) => age + 1)
        .filter((age) => age <= state.snake.length);
      if (step(state) !== null) bulges.push(0);
    }
  }

  function emitStats() {
    const { score, level } = state;
    const length = state.snake.length;
    if (
      lastStats &&
      lastStats.score === score &&
      lastStats.length === length &&
      lastStats.level === level
    )
      return;
    lastStats = { score, length, level };
    onStats(lastStats);
  }

  // El final se da por cerrado cuando ya se ha visto el choque.
  const over = () => !playing() && sinceEnd >= END_DELAY_MS;

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, MAX_FRAME_MS);
    lastTime = ts;
    clock += dt;
    if (playing()) advance(dt);
    else sinceEnd += dt;
    draw();
    // Se programa antes de avisar: un callback puede pausar o destruir el motor.
    if (!over()) frame = requestAnimationFrame(loop);
    // El reproductor toma la puntuación de onStats: va siempre antes del final.
    emitStats();
    if (over() && !finished) {
      finished = true;
      onGameOver(state.score, state.outcome === "won" ? "won" : "lost");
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
      if (over()) return;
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
