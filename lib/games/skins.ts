// Identificadores de skin comunes a todos los juegos que tienen skins.
export type SkinId = "clasico" | "neon" | "retro";

export const DEFAULT_SKIN: SkinId = "clasico";

export const SKIN_LABELS: Record<SkinId, string> = {
  clasico: "Clásico",
  neon: "Neon",
  retro: "Retro",
};

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === "string" && Object.hasOwn(SKIN_LABELS, value);
}
