export interface CaidaPalette {
  background: string; // fuera del tablero y de la vista siguiente
  board: string;
  grid: string;
  frame: string; // marco del tablero y de la vista siguiente
  pieces: readonly string[]; // por tipo de pieza (1 a 8); el 0 no se usa
  highlight: string; // franja superior de cada celda
  label: string;
  glow: number; // radio del brillo, en unidades del espacio de juego
}

// Colores del tema (app/globals.css) y tres tonos propios para completar las
// ocho piezas. El canvas no resuelve var(), así que se repiten aquí.
export const CAIDA_PALETTE: CaidaPalette = {
  background: "#000",
  board: "#07070f",
  grid: "rgba(0, 245, 255, 0.14)",
  frame: "rgba(0, 245, 255, 0.55)",
  pieces: [
    "",
    "#00f5ff", // I: cian
    "#f5ff00", // O: amarillo
    "#b14dff", // T: violeta
    "#00ff88", // S: verde
    "#ff006e", // Z: magenta
    "#3d7bff", // J: azul
    "#ff8c1a", // L: naranja
    "#c7d0e0", // tuerca: plata
  ],
  highlight: "rgba(255,255,255,0.12)",
  label: "#8a8fb5",
  glow: 8,
};
