import type { BlockColor } from "./levels";

export interface BloqueBusterPalette {
  background: string;
  paddle: string;
  paddleCap: string; // extremos de la paleta
  ball: string;
  ballGlow: string;
  blocks: Record<BlockColor, string>;
  glow: number; // radio del brillo, en unidades del espacio de juego
}

// Colores del tema (app/globals.css) y los tonos extra de CAÍDA. El canvas no
// resuelve var(), así que se repiten aquí.
export const BLOQUE_BUSTER_PALETTE: BloqueBusterPalette = {
  background: "#000",
  paddle: "#00f5ff",
  paddleCap: "#ff006e",
  ball: "#fff",
  ballGlow: "#00f5ff",
  blocks: {
    red: "#ff8c1a", // naranja: se distingue del rosa en una pantalla neón
    yellow: "#f5ff00",
    cyan: "#00f5ff",
    magenta: "#b14dff", // violeta, como el sprite del original
    hotpink: "#ff006e",
    green: "#00ff88",
    gray: "#c7d0e0",
  },
  glow: 8,
};
