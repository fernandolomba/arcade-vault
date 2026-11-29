export interface RocasPalette {
  background: string;
  ship: string;
  flame: string;
  bullet: string;
  asteroid: string;
  particle: string;
  powerUp: string;
  glow: number; // radio del brillo, en unidades del espacio de juego
}

// Colores del tema (app/globals.css). El canvas no resuelve var(), así que se
// repiten aquí.
const THEME = {
  cyan: "#00f5ff",
  magenta: "#ff006e",
  yellow: "#f5ff00",
  green: "#00ff88",
  ink: "#e6e9ff",
};

export const ROCAS_PALETTE: RocasPalette = {
  background: "#000",
  ship: THEME.cyan,
  flame: THEME.yellow,
  bullet: THEME.ink,
  asteroid: THEME.magenta,
  particle: THEME.ink,
  powerUp: THEME.green,
  glow: 8,
};
