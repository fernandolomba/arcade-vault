// Bucle y dibujo de BLOQUE BUSTER; las reglas están en state.ts.
import type { GameEngineFactory, GameStats } from "../engine";
import { createInput } from "./input";
import { BLOQUE_BUSTER_PALETTE } from "./palette";
import {
  BALL_SIZE,
  BLOCK_H,
  BLOCK_W,
  createState,
  EXPLOSION_DURATION,
  HEIGHT,
  PADDLE_H,
  PADDLE_W,
  PADDLE_Y,
  step,
  WIDTH,
  type Explosion,
} from "./state";

export const createBloqueBusterEngine: GameEngineFactory = (
  canvas,
  { onStats, onGameOver },
) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El canvas no admite un contexto 2D");
  const ctx: CanvasRenderingContext2D = context;
  const palette = BLOQUE_BUSTER_PALETTE;
  const state = createState();

  // Estado del bucle
  let paused = false;
  let destroyed = false;
  let finished = false; // ya se avisó del final
  let frame = 0;
  let lastTime: number | null = null;
  let lastStats: GameStats | null = null;

  const playing = () => state.outcome === "playing";
  const input = createInput(() => !paused && !destroyed && playing());

  // ── Dibujo ────────────────────────────────────────────────────────────────

  // shadowBlur va en píxeles reales: se escala con el tamaño del canvas.
  function glow(color: string) {
    ctx.shadowColor = color;
    ctx.shadowBlur = palette.glow * (canvas.width / WIDTH);
  }

  // Tubo de neón: relleno tenue y contorno vivo, dentro de la caja de colisión.
  function drawBlock(x: number, y: number, color: string) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x + 3, y + 3, BLOCK_W - 6, BLOCK_H - 6);
    ctx.globalAlpha = 1;
    glow(color);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 3, BLOCK_W - 6, BLOCK_H - 6);
    ctx.shadowBlur = 0;
  }

  // El bloque estalla en ocho fragmentos que se separan en cuatro fotogramas.
  function drawExplosion(explosion: Explosion) {
    const progress = explosion.elapsed / EXPLOSION_DURATION;
    const index = Math.min(Math.floor(progress * 4), 3);
    const width = BLOCK_W / 4;
    const height = BLOCK_H / 2;
    const size = 1 - (index + 1) * 0.18;
    const color = palette.blocks[explosion.color];
    ctx.globalAlpha = 1 - index * 0.22;
    ctx.fillStyle = color;
    glow(color);
    for (let column = 0; column < 4; column++) {
      for (let row = 0; row < 2; row++) {
        // distancia desde el centro del bloque, que crece en cada fotograma
        const dx = (column - 1.5) * width * (1 + index * 0.25);
        const dy = (row - 0.5) * height * (1 + index * 0.6);
        ctx.fillRect(
          explosion.x + BLOCK_W / 2 + dx - (width * size) / 2,
          explosion.y + BLOCK_H / 2 + dy - (height * size) / 2,
          width * size,
          height * size,
        );
      }
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function drawPaddle() {
    const CAP = 10;
    glow(palette.paddle);
    ctx.fillStyle = palette.paddle;
    ctx.fillRect(state.paddleX + CAP, PADDLE_Y, PADDLE_W - 2 * CAP, PADDLE_H);
    glow(palette.paddleCap);
    ctx.fillStyle = palette.paddleCap;
    ctx.fillRect(state.paddleX, PADDLE_Y, CAP, PADDLE_H);
    ctx.fillRect(state.paddleX + PADDLE_W - CAP, PADDLE_Y, CAP, PADDLE_H);
    ctx.shadowBlur = 0;
  }

  function drawBall() {
    const radius = BALL_SIZE / 2;
    glow(palette.ballGlow);
    ctx.fillStyle = palette.ball;
    ctx.beginPath();
    ctx.arc(
      state.ball.x + radius,
      state.ball.y + radius,
      radius,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function draw() {
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    for (const block of state.blocks) {
      if (block.alive) drawBlock(block.x, block.y, palette.blocks[block.color]);
    }
    state.explosions.forEach(drawExplosion);
    drawPaddle();
    drawBall();
  }

  // ── Bucle y plataforma ────────────────────────────────────────────────────

  function emitStats() {
    const { score, lives, level } = state;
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

  // El reproductor toma la puntuación de onStats: va siempre antes del final.
  function report() {
    emitStats();
    if (state.outcome !== "playing" && !finished) {
      finished = true;
      input.clear();
      onGameOver(state.score, state.outcome);
    }
  }

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;
    step(state, dt, input.isDown);
    draw();
    // Se programa antes de avisar: un callback puede pausar o destruir el motor.
    if (playing()) frame = requestAnimationFrame(loop);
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
      input.clear();
    },
    resume() {
      if (!paused || destroyed) return;
      paused = false;
      if (!playing()) return;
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
