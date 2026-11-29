// Port de references/started-games/04-arkanoid/game.js: estado y reglas, sin
// dibujo ni acceso al navegador.
import type { GameResult } from "../engine";
import { LEVELS, type BlockColor } from "./levels";

export const WIDTH = 800;
export const HEIGHT = 600;
export const PADDLE_W = 81;
export const PADDLE_H = 14;
export const PADDLE_Y = 560;
export const BALL_SIZE = 16;
export const BLOCK_W = 64;
export const BLOCK_H = 24;
export const EXPLOSION_DURATION = 150; // ms

const PADDLE_SPEED = 400;
const BLOCKS_ORIGIN_X = (WIDTH - 10 * BLOCK_W) / 2;
const BLOCKS_ORIGIN_Y = 80;
const BASE_BALL_VX = 200;
const BASE_BALL_VY = -300;
const BLOCK_POINTS = 10;

export interface Block {
  x: number;
  y: number;
  color: BlockColor;
  alive: boolean;
}

export interface Explosion {
  x: number;
  y: number;
  color: BlockColor;
  elapsed: number; // ms
}

export interface GameState {
  paddleX: number;
  ball: { x: number; y: number; vx: number; vy: number };
  blocks: Block[];
  explosions: Explosion[];
  score: number;
  lives: number;
  level: number; // 1 a 5
  outcome: "playing" | GameResult;
}

/** Saca la pelota desde la paleta con la velocidad del nivel actual. */
function launch(state: GameState) {
  const { speed } = LEVELS[state.level - 1];
  state.ball.x = state.paddleX + (PADDLE_W - BALL_SIZE) / 2;
  state.ball.y = PADDLE_Y - BALL_SIZE;
  state.ball.vx = BASE_BALL_VX * speed;
  state.ball.vy = BASE_BALL_VY * speed;
}

export function loadLevel(state: GameState, level: number): void {
  state.level = level;
  state.blocks = LEVELS[level - 1].blocks.map((b) => ({
    x: BLOCKS_ORIGIN_X + b.col * BLOCK_W,
    y: BLOCKS_ORIGIN_Y + b.row * BLOCK_H,
    color: b.color,
    alive: true,
  }));
  state.explosions = [];
  launch(state);
}

export function createState(): GameState {
  const state: GameState = {
    paddleX: (WIDTH - PADDLE_W) / 2,
    ball: { x: 0, y: 0, vx: 0, vy: 0 },
    blocks: [],
    explosions: [],
    score: 0,
    lives: 3,
    level: 1,
    outcome: "playing",
  };
  loadLevel(state, 1);
  return state;
}

function movePaddle(
  state: GameState,
  dt: number,
  isDown: (code: string) => boolean,
) {
  if (isDown("ArrowLeft"))
    state.paddleX = Math.max(0, state.paddleX - PADDLE_SPEED * dt);
  if (isDown("ArrowRight"))
    state.paddleX = Math.min(
      WIDTH - PADDLE_W,
      state.paddleX + PADDLE_SPEED * dt,
    );
}

function moveBall(state: GameState, dt: number) {
  const { ball } = state;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Paredes laterales y techo
  if (ball.x <= 0) {
    ball.x = 0;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x + BALL_SIZE >= WIDTH) {
    ball.x = WIDTH - BALL_SIZE;
    ball.vx = -Math.abs(ball.vx);
  }
  if (ball.y <= 0) {
    ball.y = 0;
    ball.vy = Math.abs(ball.vy);
  }
}

// El rebote solo invierte la dirección vertical, como en el original.
function bounceOnPaddle(state: GameState) {
  const { ball, paddleX } = state;
  const bottom = ball.y + BALL_SIZE;
  if (
    ball.vy > 0 &&
    ball.x + BALL_SIZE > paddleX &&
    ball.x < paddleX + PADDLE_W &&
    bottom >= PADDLE_Y &&
    bottom <= PADDLE_Y + PADDLE_H + 8
  ) {
    ball.y = PADDLE_Y - BALL_SIZE;
    ball.vy = -Math.abs(ball.vy);
  }
}

// Como mucho un bloque por frame.
function hitBlocks(state: GameState) {
  const { ball } = state;
  const block = state.blocks.find(
    (b) =>
      b.alive &&
      ball.x < b.x + BLOCK_W &&
      ball.x + BALL_SIZE > b.x &&
      ball.y < b.y + BLOCK_H &&
      ball.y + BALL_SIZE > b.y,
  );
  if (!block) return;
  block.alive = false;
  state.explosions.push({
    x: block.x,
    y: block.y,
    color: block.color,
    elapsed: 0,
  });
  state.score += BLOCK_POINTS;
  ball.vy = -ball.vy;
  if (state.blocks.some((b) => b.alive)) return;
  if (state.level < LEVELS.length) loadLevel(state, state.level + 1);
  else state.outcome = "won";
}

function ageExplosions(state: GameState, dt: number) {
  for (const explosion of state.explosions) explosion.elapsed += dt * 1000;
  state.explosions = state.explosions.filter(
    (e) => e.elapsed < EXPLOSION_DURATION,
  );
}

function loseBall(state: GameState) {
  if (state.ball.y <= HEIGHT) return;
  state.lives--;
  if (state.lives <= 0) {
    state.lives = 0;
    state.outcome = "lost";
  } else {
    launch(state);
  }
}

/** Avanza la partida `dt` segundos. */
export function step(
  state: GameState,
  dt: number,
  isDown: (code: string) => boolean,
): void {
  if (state.outcome !== "playing") return;
  movePaddle(state, dt, isDown);
  moveBall(state, dt);
  bounceOnPaddle(state);
  hitBlocks(state);
  ageExplosions(state, dt);
  loseBall(state);
}
