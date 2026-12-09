export interface FroggerPalette {
  background: string; // margen alrededor del tablero
  hedge: string; // fila de metas
  mouth: string;
  mouthEdge: string;
  river: string;
  riverWave: string;
  safe: string;
  safeSpot: string;
  road: string;
  roadLine: string;
  cars: readonly string[];
  carGlass: string;
  wheel: string;
  truckBox: string;
  truckCab: string;
  log: string;
  logLine: string;
  turtle: string;
  turtleShell: string;
  turtleGhost: string;
  frog: string;
  frogDark: string;
  eye: string;
  pupil: string;
  dead: string;
  hud: string;
  timeOk: string;
  timeWarn: string;
  timeLow: string;
}

// Colores del tema (app/globals.css). El canvas no resuelve var(), así que se
// repiten aquí.
export const FROGGER_PALETTE: FroggerPalette = {
  background: "#000",
  hedge: "#0b2a12",
  mouth: "#04170a",
  mouthEdge: "#f5c518",
  river: "#06243d",
  riverWave: "rgba(0, 245, 255, 0.14)",
  safe: "#103a1a",
  safeSpot: "rgba(0, 255, 136, 0.12)",
  road: "#0a0a12",
  roadLine: "rgba(245, 255, 0, 0.35)",
  cars: ["#ff3b30", "#f5ff00", "#00b4ff"],
  carGlass: "#bfeaff",
  wheel: "#05060f",
  truckBox: "#8c93a3",
  truckCab: "#ff8c1a",
  log: "#7a4a1c",
  logLine: "#4d2b0e",
  turtle: "#00c46a",
  turtleShell: "#007a44",
  turtleGhost: "rgba(0, 255, 136, 0.28)",
  frog: "#00ff88",
  frogDark: "#00a85a",
  eye: "#ffffff",
  pupil: "#02130c",
  dead: "#ff006e",
  hud: "#ffffff",
  timeOk: "#00ff88",
  timeWarn: "#f5ff00",
  timeLow: "#ff3b30",
};
