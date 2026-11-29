"use server";

import { parseScoreInput, type ScoreInput } from "@/lib/scores";
import { createPublicClient } from "@/lib/supabase/public";

export type SaveScoreResult =
  { ok: true } | { ok: false; error: "invalid" | "unavailable" };

// Se puede llamar con una petición directa: valida todo lo que recibe. La base
// de datos repite los límites, porque la clave pública permite insertar sin
// pasar por aquí.
export async function saveScore(input: ScoreInput): Promise<SaveScoreResult> {
  const entry = parseScoreInput(input);
  if (!entry) return { ok: false, error: "invalid" };

  try {
    const { error } = await createPublicClient().from("scores").insert({
      game_id: entry.gameId,
      player_name: entry.name,
      score: entry.score,
    });
    if (!error) return { ok: true };
    // Clases 22 (datos) y 23 (restricciones, p. ej. un juego inexistente).
    const invalid = /^2[23]/.test(error.code);
    return { ok: false, error: invalid ? "invalid" : "unavailable" };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}
