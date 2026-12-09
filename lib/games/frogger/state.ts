// Reglas de FROGGER, sin canvas ni DOM. Tiempos en ms; velocidades en celdas/s.
export const COLS = 16;
export const ROWS = 14;
export const CELL = 40;

// Zonas del mapa (fila 0 = arriba)
export const ROW_GOALS = 0;
export const ROW_RIVER_TOP = 1;
export const ROW_RIVER_BOT = 6;
export const ROW_SAFE_MID = 7;
export const ROW_ROAD_TOP = 8;
export const ROW_ROAD_BOT = 12;
export const ROW_START = 13;

export const START_COL = (COLS - 1) / 2; // centrada
export const START_LIVES = 3;
export const JUMP_MS = 120;
export const DEATH_MS = 600;

export const MOUTH_COUNT = 5;
export const MOUTH_WIDTH = 2;
export const mouthStart = (index: number) => 1 + index * 3; // columnas 1-2, 4-5…

// Tortugas: ciclo de 4,5 s con 1,5 s bajo el agua (se avisa 0,5 s antes).
export const TURTLE_CYCLE_MS = 4500;
export const TURTLE_VISIBLE_MS = 3000;
export const TURTLE_WARN_MS = 500;

const BASE_ROUND_MS = 15000;
const MIN_ROUND_MS = 8000;
const SPEED_PER_LEVEL = 0.15;
const FROG_HIT_MARGIN = 0.1; // la rana mide 0,8 celdas al chocar

const POINTS_ROW = 10;
const POINTS_MOUTH = 50;
const POINTS_ROUND = 200;
const POINTS_TIME = 10; // por segundo restante

export type Direction = "up" | "down" | "left" | "right";
export type EntityType = "car" | "truck" | "log" | "turtle";
export type DeathKind = "road" | "water" | "time" | "edge" | "goal";
export type Outcome = "playing" | "dying" | "lost";

export interface Entity {
  col: number; // borde izquierdo, en celdas
  width: number;
  type: EntityType;
  variant: number; // para variar colores
  phase: number; // desfase del ciclo de inmersión (ms)
  submerged: boolean;
  warning: boolean; // a punto de sumergirse
}

export interface Lane {
  row: number;
  speed: number; // celdas/s, siempre positiva
  dir: 1 | -1;
  span: number; // longitud del bucle de la fila, en celdas
  entities: Entity[];
}

export interface Frog {
  col: number;
  row: number;
  animating: boolean;
  animT: number;
  fromCol: number;
  fromRow: number;
  targetCol: number;
  targetRow: number;
  facing: Direction;
}

export interface State {
  lanes: Lane[];
  frog: Frog;
  level: number;
  score: number;
  lives: number;
  mouths: boolean[];
  time: number; // ms que quedan a la ronda
  maxRow: number; // fila más alta alcanzada en la ronda
  clock: number;
  outcome: Outcome;
  deathKind: DeathKind | null;
  dyingMs: number;
  pending: Direction | null;
}

interface LaneDef {
  row: number;
  type: EntityType;
  dir: 1 | -1;
  speed: number;
  pattern: [width: number, gap: number][];
}

// Velocidades de partida: carretera 2,25–6 celdas/s; río 1,5–4,5 celdas/s.
const LANE_DEFS: LaneDef[] = [
  // río
  { row: 1, type: "log", dir: 1, speed: 3, pattern: [[3, 4]] },
  { row: 2, type: "turtle", dir: -1, speed: 2.2, pattern: [[3, 3]] },
  { row: 3, type: "log", dir: 1, speed: 1.5, pattern: [[2, 3]] },
  { row: 4, type: "log", dir: 1, speed: 3.5, pattern: [[4, 3]] },
  { row: 5, type: "turtle", dir: -1, speed: 2.5, pattern: [[2, 3]] },
  { row: 6, type: "log", dir: 1, speed: 2, pattern: [[3, 3]] },
  // carretera
  { row: 8, type: "car", dir: 1, speed: 5.5, pattern: [[1, 5]] },
  { row: 9, type: "truck", dir: -1, speed: 2.25, pattern: [[2, 4]] },
  { row: 10, type: "truck", dir: 1, speed: 4.5, pattern: [[3, 5]] },
  {
    row: 11,
    type: "car",
    dir: -1,
    speed: 3,
    pattern: [
      [1, 3],
      [1, 4],
    ],
  },
  { row: 12, type: "car", dir: 1, speed: 2.5, pattern: [[1, 3]] },
];

export function buildLanes(level: number): Lane[] {
  const factor = 1 + SPEED_PER_LEVEL * (level - 1);
  return LANE_DEFS.map((def) => {
    const entities: Entity[] = [];
    let cursor = (def.row * 3) % 5; // desfasa unas filas de otras
    let index = 0;
    // Se repite el patrón hasta que el bucle cubra la fila entera y sobre.
    while (cursor < COLS + 6 || entities.length < 2) {
      const [width, gap] = def.pattern[index % def.pattern.length];
      entities.push({
        col: cursor,
        width,
        type: def.type,
        variant: index,
        phase: index * 1300 + def.row * 400,
        submerged: false,
        warning: false,
      });
      cursor += width + gap;
      index++;
    }
    const lane: Lane = {
      row: def.row,
      speed: def.speed * factor,
      dir: def.dir,
      span: cursor,
      entities,
    };
    for (const entity of entities) wrap(lane, entity);
    return lane;
  });
}

// Una entidad que sale por un lado reaparece por el otro.
function wrap(lane: Lane, entity: Entity) {
  if (lane.dir === 1 && entity.col >= COLS) entity.col -= lane.span;
  else if (lane.dir === -1 && entity.col + entity.width <= 0)
    entity.col += lane.span;
}

export const roundMs = (level: number) =>
  Math.max(MIN_ROUND_MS, BASE_ROUND_MS - (level - 1) * 1000);

function newFrog(): Frog {
  return {
    col: START_COL,
    row: ROW_START,
    animating: false,
    animT: 0,
    fromCol: START_COL,
    fromRow: ROW_START,
    targetCol: START_COL,
    targetRow: ROW_START,
    facing: "up",
  };
}

export function createState(): State {
  return {
    lanes: buildLanes(1),
    frog: newFrog(),
    level: 1,
    score: 0,
    lives: START_LIVES,
    mouths: Array.from({ length: MOUTH_COUNT }, () => false),
    time: roundMs(1),
    maxRow: ROW_START,
    clock: 0,
    outcome: "playing",
    deathKind: null,
    dyingMs: 0,
    pending: null,
  };
}

export function queueMove(state: State, direction: Direction) {
  state.pending = direction;
}

/** Posición visible de la rana: col y fila, con el salto interpolado. */
export function frogPosition(frog: Frog): {
  col: number;
  row: number;
  t: number;
} {
  if (!frog.animating) return { col: frog.col, row: frog.row, t: 0 };
  const t = Math.min(1, frog.animT / JUMP_MS);
  return {
    col: frog.fromCol + (frog.targetCol - frog.fromCol) * t,
    row: frog.fromRow + (frog.targetRow - frog.fromRow) * t,
    t,
  };
}

const laneAt = (state: State, row: number) =>
  state.lanes.find((lane) => lane.row === row);

const isRiver = (row: number) => row >= ROW_RIVER_TOP && row <= ROW_RIVER_BOT;
const isRoad = (row: number) => row >= ROW_ROAD_TOP && row <= ROW_ROAD_BOT;

/** Entidad del río que sostiene a la rana (su centro dentro), o `null`. */
export function getSupport(state: State, col: number, row: number) {
  const lane = laneAt(state, row);
  if (!lane || !isRiver(row)) return null;
  const centre = col + 0.5;
  for (const entity of lane.entities) {
    if (entity.submerged) continue; // bajo el agua no sostiene
    if (centre >= entity.col && centre < entity.col + entity.width)
      return entity;
  }
  return null;
}

function hitsVehicle(state: State, col: number, row: number) {
  const lane = laneAt(state, row);
  if (!lane || !isRoad(row)) return false;
  const left = col + FROG_HIT_MARGIN;
  const right = col + 1 - FROG_HIT_MARGIN;
  return lane.entities.some(
    (entity) => left < entity.col + entity.width && right > entity.col,
  );
}

/** Índice de la boca que cubre ese centro, o -1 (muro entre bocas). */
function mouthAt(col: number) {
  const centre = col + 0.5;
  for (let i = 0; i < MOUTH_COUNT; i++)
    if (centre >= mouthStart(i) && centre < mouthStart(i) + MOUTH_WIDTH)
      return i;
  return -1;
}

function kill(state: State, kind: DeathKind) {
  state.lives -= 1;
  state.deathKind = kind;
  state.outcome = "dying";
  state.dyingMs = 0;
  state.pending = null;
  state.frog.animating = false;
  const { col, row } = frogPosition(state.frog);
  state.frog.col = col;
  state.frog.row = Math.round(row);
}

function respawn(state: State) {
  state.frog = newFrog();
  state.time = roundMs(state.level);
  state.pending = null;
  state.outcome = "playing";
  state.deathKind = null;
}

function completeRound(state: State) {
  state.level += 1;
  state.lanes = buildLanes(state.level);
  state.mouths = state.mouths.map(() => false);
  state.maxRow = ROW_START;
  respawn(state);
}

function moveLanes(state: State, dt: number) {
  for (const lane of state.lanes) {
    for (const entity of lane.entities) {
      entity.col += (lane.dir * lane.speed * dt) / 1000;
      wrap(lane, entity);
      if (entity.type === "turtle") {
        const at = (state.clock + entity.phase) % TURTLE_CYCLE_MS;
        entity.submerged = at >= TURTLE_VISIBLE_MS;
        entity.warning =
          !entity.submerged && at >= TURTLE_VISIBLE_MS - TURTLE_WARN_MS;
      }
    }
  }
}

function startMove(state: State) {
  const direction = state.pending;
  state.pending = null;
  if (!direction) return;
  const { frog } = state;
  let col = frog.col;
  let row = frog.row;
  if (direction === "up") row -= 1;
  else if (direction === "down") row += 1;
  else if (direction === "left") col -= 1;
  else col += 1;
  frog.facing = direction;
  // no se sale por abajo, por arriba ni por los lados
  if (row < 0 || row > ROW_START || col < 0 || col > COLS - 1) return;
  frog.animating = true;
  frog.animT = 0;
  frog.fromCol = frog.col;
  frog.fromRow = frog.row;
  frog.targetCol = col;
  frog.targetRow = row;
}

function land(state: State) {
  const { frog } = state;
  frog.col = frog.targetCol;
  frog.row = frog.targetRow;
  frog.animating = false;

  if (frog.row < state.maxRow) {
    state.score += (state.maxRow - frog.row) * POINTS_ROW;
    state.maxRow = frog.row;
  }

  if (frog.row === ROW_GOALS) {
    const mouth = mouthAt(frog.col);
    if (mouth < 0 || state.mouths[mouth]) {
      kill(state, "goal");
      return;
    }
    state.mouths[mouth] = true;
    state.score += POINTS_MOUTH + Math.floor(state.time / 1000) * POINTS_TIME;
    if (state.mouths.every(Boolean)) {
      state.score += POINTS_ROUND;
      completeRound(state);
    } else respawn(state);
    return;
  }

  if (isRiver(frog.row) && !getSupport(state, frog.col, frog.row))
    kill(state, "water");
}

export function update(state: State, dt: number) {
  state.clock += dt;
  moveLanes(state, dt);

  if (state.outcome === "dying") {
    state.dyingMs += dt;
    if (state.dyingMs >= DEATH_MS) {
      if (state.lives <= 0) state.outcome = "lost";
      else respawn(state);
    }
    return;
  }
  if (state.outcome !== "playing") return;

  state.time -= dt;
  if (state.time <= 0) {
    state.time = 0;
    kill(state, "time");
    return;
  }

  const { frog } = state;
  if (frog.animating) {
    frog.animT += dt;
    // en el aire solo cuenta la carretera, y en la fila donde está más cerca
    const nearRow = frog.animT < JUMP_MS / 2 ? frog.fromRow : frog.targetRow;
    const { col } = frogPosition(frog);
    if (hitsVehicle(state, col, nearRow)) {
      kill(state, "road");
      return;
    }
    if (frog.animT >= JUMP_MS) land(state);
    return;
  }

  // sobre el suelo: el río la arrastra o la ahoga; la carretera la atropella
  if (isRiver(frog.row)) {
    const support = getSupport(state, frog.col, frog.row);
    const lane = laneAt(state, frog.row);
    if (!support || !lane) {
      kill(state, "water");
      return;
    }
    frog.col += (lane.dir * lane.speed * dt) / 1000;
    if (frog.col + 0.5 < 0 || frog.col + 0.5 > COLS) {
      kill(state, "edge");
      return;
    }
  } else if (hitsVehicle(state, frog.col, frog.row)) {
    kill(state, "road");
    return;
  }

  startMove(state);
}
