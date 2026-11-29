// "TU MEJOR MARCA": se consulta desde el navegador, con el nombre de la sesión
// local. Es aproximado hasta que haya autenticación.
import { toScoreRow, type ScoreRow } from "@/lib/scores";
import { createClient } from "@/lib/supabase/client";

/** Mejor marca de `name` en un juego, con su rango real, o `null`. */
export async function fetchPersonalBest(
  gameId: string,
  name: string,
): Promise<ScoreRow | null> {
  try {
    const db = createClient();
    const { data: best } = await db
      .from("scores")
      .select("*")
      .eq("game_id", gameId)
      .eq("player_name", name)
      .order("score", { ascending: false })
      .order("created_at")
      .order("id")
      .limit(1)
      .maybeSingle();
    if (!best) return null;

    // Marcas por delante en el mismo orden que el ranking.
    const { score, id } = best;
    const at = `"${best.created_at}"`;
    const { count, error } = await db
      .from("scores")
      .select("id", { count: "exact", head: true })
      .eq("game_id", gameId)
      .or(
        `score.gt.${score},` +
          `and(score.eq.${score},created_at.lt.${at}),` +
          `and(score.eq.${score},created_at.eq.${at},id.lt.${id})`,
      );
    if (error || count === null) return null;

    return toScoreRow(best, count + 1);
  } catch {
    return null; // sin configuración o sin conexión: la fila no se muestra
  }
}
