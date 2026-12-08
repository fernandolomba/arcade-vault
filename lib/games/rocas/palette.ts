export type SkinId = "clasico" | "neon" | "retro";
export const DEFAULT_SKIN: SkinId = "clasico";

export interface RocasPalette {
  background: string;
  ship: string;
  flame: string;
  bullet: string;
  asteroid: string;
  particle: string;
  powerUp: string;
  glow: number; // radio del brillo, en unidades del espacio de juego
  lineWidth: number; // multiplicador del grosor de trazo (1 = actual)
  fadeParticles: boolean; // false: visibles hasta el final, sin alfa gradual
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

const clasico: RocasPalette = {
  background: "#000000",
  ship: THEME.cyan,
  flame: THEME.yellow,
  bullet: THEME.ink,
  asteroid: THEME.magenta,
  particle: THEME.ink,
  powerUp: THEME.green,
  glow: 8,
  lineWidth: 1,
  fadeParticles: true,
};

const neon: RocasPalette = {
  background: "#05010f",
  ship: "#00f5ff",
  flame: "#f5ff00",
  bullet: "#ffffff",
  asteroid: "#ff2bd6",
  particle: "#b6ff00",
  powerUp: "#b6ff00",
  glow: 22,
  lineWidth: 1.6,
  fadeParticles: true,
};

const retro: RocasPalette = {
  background: "#001a00",
  ship: "#33ff33",
  flame: "#ffb000",
  bullet: "#ffb000",
  asteroid: "#33ff33",
  particle: "#33ff33",
  powerUp: "#ffb000",
  glow: 0,
  lineWidth: 2,
  fadeParticles: false,
};

export const ROCAS_SKINS: Record<SkinId, RocasPalette> = {
  clasico,
  neon,
  retro,
};

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === "string" && Object.hasOwn(ROCAS_SKINS, value);
}
