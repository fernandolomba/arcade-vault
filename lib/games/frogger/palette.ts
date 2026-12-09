import type { SkinId } from "../skins";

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
  glow: number; // radio de shadowBlur, 0 = sin brillo
  lineWidth: number; // multiplicador del grosor de trazo (1 = actual)
  softAlpha: boolean; // false: el parpadeo de las tortugas oculta/muestra
  blocky: boolean; // true: esquinas rectas en vez de redondeadas
}

// Colores del tema (app/globals.css). El canvas no resuelve var(), así que se
// repiten aquí.
const clasico: FroggerPalette = {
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
  glow: 0,
  lineWidth: 1,
  softAlpha: true,
  blocky: false,
};

const neon: FroggerPalette = {
  background: "#05010f",
  hedge: "#0a0420",
  mouth: "#02010a",
  mouthEdge: "#f5ff00",
  river: "#050a2a",
  riverWave: "rgba(0, 245, 255, 0.55)",
  safe: "#0d0524",
  safeSpot: "rgba(182, 255, 0, 0.25)",
  road: "#0a0618",
  roadLine: "rgba(245, 255, 0, 0.7)",
  cars: ["#ff2bd6", "#f5ff00", "#00f5ff"],
  carGlass: "#ffffff",
  wheel: "#05010f",
  truckBox: "#9d6bff",
  truckCab: "#ff8c1a",
  log: "#ff7a00",
  logLine: "#5c2a00",
  turtle: "#00ffa3",
  turtleShell: "#007a55",
  turtleGhost: "rgba(0, 255, 163, 0.4)",
  frog: "#b6ff00",
  frogDark: "#6a9900",
  eye: "#ffffff",
  pupil: "#05010f",
  dead: "#ff2bd6",
  hud: "#ffffff",
  timeOk: "#b6ff00",
  timeWarn: "#f5ff00",
  timeLow: "#ff2bd6",
  glow: 18,
  lineWidth: 1.6,
  softAlpha: true,
  blocky: false,
};

// Fósforo verde + ámbar. Ámbar = peligro; verde = seguro o jugador. Casi todo
// es verde, así que las zonas se distinguen también por patrón y por forma.
const retro: FroggerPalette = {
  background: "#001a00",
  hedge: "#0a3d0a",
  mouth: "#001a00",
  mouthEdge: "#ffb000",
  river: "#0a3d0a",
  riverWave: "#1fa81f",
  safe: "#001a00",
  safeSpot: "#1fa81f",
  road: "#001a00",
  roadLine: "#1fa81f",
  cars: ["#ffb000", "#ffb000", "#ffb000"],
  carGlass: "#001a00",
  wheel: "#1fa81f",
  truckBox: "#ffb000",
  truckCab: "#ffb000",
  log: "#1fa81f",
  logLine: "#0a3d0a",
  turtle: "#1fa81f",
  turtleShell: "#0a3d0a",
  turtleGhost: "#1fa81f",
  frog: "#33ff33",
  frogDark: "#33ff33",
  eye: "#001a00",
  pupil: "#33ff33",
  dead: "#ffb000",
  hud: "#33ff33",
  timeOk: "#33ff33",
  timeWarn: "#ffb000",
  timeLow: "#ffb000",
  glow: 0,
  lineWidth: 2,
  softAlpha: false,
  blocky: true,
};

export const FROGGER_SKINS: Record<SkinId, FroggerPalette> = {
  clasico,
  neon,
  retro,
};
