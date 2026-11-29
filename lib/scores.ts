// Tipos, validación y formato de puntuaciones. Importable desde el cliente.
import type { Tables } from "@/lib/supabase/database.types";

export interface ScoreRow {
  id: number;
  rank: number;
  gameId: string;
  name: string;
  score: number;
  createdAt: string; // ISO 8601
}

export interface GameScoreStats {
  plays: number;
  best: number | null;
}

export interface ScoreInput {
  gameId: string;
  name: string;
  score: number;
}

// Los mismos límites que los `check` de la tabla public.scores.
export const MAX_NAME_LENGTH = 10;
export const MAX_SCORE = 10_000_000;

export function normalizePlayerName(raw: string): string {
  // Array.from cuenta caracteres igual que la base de datos (no parte emojis).
  return Array.from(raw.trim().toUpperCase())
    .slice(0, MAX_NAME_LENGTH)
    .join("")
    .trim();
}

/** Devuelve la entrada normalizada, o `null` si no se puede guardar. */
export function parseScoreInput(input: ScoreInput): ScoreInput | null {
  // Llega por la red a una Server Action: los tipos no garantizan nada.
  if (
    typeof input?.gameId !== "string" ||
    typeof input.name !== "string" ||
    !Number.isInteger(input.score)
  )
    return null;
  const name = normalizePlayerName(input.name);
  if (!input.gameId || !name) return null;
  if (input.score < 0 || input.score > MAX_SCORE) return null;
  return { gameId: input.gameId, name, score: input.score };
}

export function toScoreRow(row: Tables<"scores">, rank: number): ScoreRow {
  return {
    id: row.id,
    rank,
    gameId: row.game_id,
    name: row.player_name,
    score: row.score,
    createdAt: row.created_at,
  };
}

/** `dd/mm/aaaa` en UTC. */
export function formatScoreDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatTimeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  if (seconds < 60) return "ahora";
  if (seconds < 3600) return `hace ${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `hace ${Math.floor(seconds / 3600)} h`;
  return `hace ${Math.floor(seconds / 86400)} d`;
}
