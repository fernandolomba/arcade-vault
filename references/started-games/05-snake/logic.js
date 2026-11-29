// Reglas de Snake: estado y movimiento, sin dibujo ni acceso al navegador.
(function (root) {
  "use strict";

  const COLS = 20;
  const ROWS = 15;
  const START_LENGTH = 3;
  const FRUITS_PER_LEVEL = 5;
  const POINTS_PER_FRUIT = 10; // se multiplica por el nivel
  const BASE_TICK_MS = 150; // duración de un paso en el nivel 1
  const TICK_STEP_MS = 8; // se resta en cada nivel
  const MIN_TICK_MS = 70;
  const MAX_QUEUED_TURNS = 2;

  const DIRECTIONS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };
  const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };

  const sameCell = (a, b) => a.x === b.x && a.y === b.y;
  const tickMs = (level) =>
    Math.max(MIN_TICK_MS, BASE_TICK_MS - (level - 1) * TICK_STEP_MS);

  /** Pone una fruta en una celda libre. Sin celdas libres, la partida se gana. */
  function placeFruit(state) {
    const taken = new Set(state.snake.map((c) => c.y * COLS + c.x));
    const free = [];
    for (let i = 0; i < COLS * ROWS; i++) if (!taken.has(i)) free.push(i);
    if (free.length === 0) {
      state.fruit = null;
      state.outcome = "won";
      return;
    }
    const cell = free[Math.floor(state.random() * free.length)];
    // No repite la fruta anterior.
    const previous = state.fruit ? state.fruit.kind : -1;
    const options = previous < 0 ? state.fruitKinds : state.fruitKinds - 1;
    let kind = Math.floor(state.random() * options);
    if (previous >= 0 && kind >= previous) kind++;
    state.fruit = { x: cell % COLS, y: Math.floor(cell / COLS), kind };
  }

  function createState(fruitKinds, random = Math.random) {
    const row = Math.floor(ROWS / 2);
    const state = {
      // la cabeza es el primer elemento
      snake: Array.from({ length: START_LENGTH }, (_, i) => ({
        x: 5 - i,
        y: row,
      })),
      direction: "right",
      queue: [], // giros pendientes, uno por paso
      removedTail: null, // celda que dejó la cola en el último paso
      fruit: null,
      score: 0,
      eaten: 0,
      level: 1,
      outcome: "playing", // "playing" | "lost" | "won"
      fruitKinds,
      random,
    };
    placeFruit(state);
    return state;
  }

  /** Anota un giro. Ignora la misma dirección y la contraria. */
  function turn(state, direction) {
    if (state.outcome !== "playing") return false;
    if (state.queue.length >= MAX_QUEUED_TURNS) return false;
    const last = state.queue.length
      ? state.queue[state.queue.length - 1]
      : state.direction;
    if (direction === last || direction === OPPOSITE[last]) return false;
    state.queue.push(direction);
    return true;
  }

  /** Avanza un paso. Devuelve la fruta comida, o `null`. */
  function step(state) {
    if (state.outcome !== "playing") return null;
    if (state.queue.length) state.direction = state.queue.shift();
    const delta = DIRECTIONS[state.direction];
    const head = {
      x: state.snake[0].x + delta.x,
      y: state.snake[0].y + delta.y,
    };

    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
      state.outcome = "lost";
      return null;
    }
    const eats = state.fruit !== null && sameCell(head, state.fruit);
    // Si no come, la cola se aparta en este mismo paso y su celda queda libre.
    const body = eats ? state.snake : state.snake.slice(0, -1);
    if (body.some((cell) => sameCell(cell, head))) {
      state.outcome = "lost";
      return null;
    }

    state.snake.unshift(head);
    if (!eats) {
      state.removedTail = state.snake.pop();
      return null;
    }
    const eaten = state.fruit.kind;
    state.removedTail = null;
    state.score += POINTS_PER_FRUIT * state.level;
    state.eaten++;
    state.level = 1 + Math.floor(state.eaten / FRUITS_PER_LEVEL);
    placeFruit(state);
    return eaten;
  }

  const api = {
    COLS,
    ROWS,
    DIRECTIONS,
    OPPOSITE,
    tickMs,
    createState,
    turn,
    step,
  };
  if (typeof module !== "undefined") module.exports = api;
  else root.SnakeLogic = api;
})(this);
