// Port de references/started-games/04-arkanoid/levels.js
export type BlockColor =
  "red" | "yellow" | "cyan" | "magenta" | "hotpink" | "green" | "gray";

export interface LevelBlock {
  col: number;
  row: number;
  color: BlockColor;
}

export interface Level {
  speed: number; // factor sobre la velocidad base de la pelota
  blocks: LevelBlock[];
}

const ROWS = 6;
const COLS = 10;

/** Recorre la rejilla por filas; `pick` devuelve el color o `null` (hueco). */
function grid(
  pick: (col: number, row: number) => BlockColor | null,
): LevelBlock[] {
  const blocks: LevelBlock[] = [];
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const color = pick(col, row);
      if (color) blocks.push({ col, row, color });
    }
  return blocks;
}

const ROW_COLORS_1: BlockColor[] = [
  "red",
  "yellow",
  "cyan",
  "magenta",
  "hotpink",
  "green",
];
const ROW_COLORS_2: BlockColor[] = [
  "gray",
  "cyan",
  "hotpink",
  "yellow",
  "magenta",
  "green",
];
const ROW_COLORS_4: BlockColor[] = [
  "cyan",
  "magenta",
  "green",
  "yellow",
  "hotpink",
  "red",
];
const PYRAMID_START = [4, 3, 2, 1, 0, 0];
const PYRAMID_END = [5, 6, 7, 8, 9, 9];
const GAPS_4 = [
  [2, 5, 8],
  [0, 4, 7, 9],
  [1, 3, 6],
  [2, 5, 8, 9],
  [0, 4, 7],
  [1, 3, 6, 9],
];

export const LEVELS: Level[] = [
  // 1: rejilla completa
  { speed: 1.0, blocks: grid((_, row) => ROW_COLORS_1[row]) },
  // 2: pirámide
  {
    speed: 1.1,
    blocks: grid((col, row) =>
      col >= PYRAMID_START[row] && col <= PYRAMID_END[row]
        ? ROW_COLORS_2[row]
        : null,
    ),
  },
  // 3: ajedrez
  {
    speed: 1.21,
    blocks: grid((col, row) =>
      (col + row) % 2 === 0 ? (row < 3 ? "yellow" : "magenta") : null,
    ),
  },
  // 4: filas con huecos
  {
    speed: 1.33,
    blocks: grid((col, row) =>
      GAPS_4[row].includes(col) ? null : ROW_COLORS_4[row],
    ),
  },
  // 5: marco y cruz
  {
    speed: 1.46,
    blocks: grid((col, row) => {
      const frame = col === 0 || col === 9 || row === 0 || row === 5;
      const cross = col === 4 || row === 2;
      if (!frame && !cross) return null;
      return cross && !frame ? "hotpink" : "cyan";
    }),
  },
];
