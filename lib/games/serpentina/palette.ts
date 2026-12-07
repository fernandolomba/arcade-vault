export interface SerpentinaPalette {
  background: string; // margen alrededor del tablero
  boardA: string;
  boardB: string;
  wall: string; // borde que marca el muro
  body: string;
  edge: string;
  spot: string;
  dead: string;
  deadEdge: string;
  deadSpot: string;
  eye: string;
  pupil: string;
  halo: readonly [string, string]; // centro y borde del halo de la fruta
  fruit: Record<string, string>; // por letra de fruits.ts
  glow: number; // radio del brillo, en unidades del espacio de juego
}

// Colores del tema (app/globals.css) y los tonos extra de CAÍDA. El canvas no
// resuelve var(), así que se repiten aquí. La serpiente es un tubo de luz: el
// borde brilla y el interior queda en penumbra.
export const SERPENTINA_PALETTE: SerpentinaPalette = {
  background: "#000",
  boardA: "#05060f",
  boardB: "#0b1020",
  wall: "#ff006e",
  body: "#05452c",
  edge: "#00ff88",
  spot: "#00ff88",
  dead: "#4a0626",
  deadEdge: "#ff006e",
  deadSpot: "#ff006e",
  eye: "#ffffff",
  pupil: "#02130c",
  halo: ["rgba(0, 245, 255, 0.34)", "rgba(0, 245, 255, 0)"],
  fruit: {
    r: "#ff3b30",
    c: "#ff006e",
    o: "#ff8c1a",
    p: "#b14dff",
    y: "#f5ff00",
    m: "#ff4d8d",
    d: "#00c46a",
    g: "#7dff4d",
    s: "#d99a5b",
    k: "#16041c",
    w: "#ffffff",
  },
  glow: 10,
};
