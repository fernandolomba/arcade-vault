// Lecturas de puntuaciones. Solo para el servidor y nunca cacheadas: quien las
// use debe estar dentro de <Suspense>.
import { connection } from "next/server";
import { cache } from "react";
import type { DataResult } from "@/lib/data-result";
import { toScoreRow, type GameScoreStats, type ScoreRow } from "@/lib/scores";
import type { Tables } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

type Client = ReturnType<typeof createPublicClient>;

async function readScores(
  query: (
    db: Client,
  ) => PromiseLike<{ data: Tables<"scores">[] | null; error: unknown }>,
): Promise<DataResult<ScoreRow[]>> {
  try {
    const { data, error } = await query(createPublicClient());
    if (error || !data) return { ok: false };
    return { ok: true, data: data.map((row, i) => toScoreRow(row, i + 1)) };
  } catch {
    return { ok: false }; // sin configuración o sin conexión
  }
}

// A igualdad de puntos gana la marca más antigua.
const ranked = (db: Client) => db.from("scores").select("*");

export async function getTopScores(
  gameId: string,
  limit: number,
): Promise<DataResult<ScoreRow[]>> {
  await connection();
  return readScores((db) =>
    ranked(db)
      .eq("game_id", gameId)
      .order("score", { ascending: false })
      .order("created_at")
      .order("id")
      .limit(limit),
  );
}

export async function getBestScores(
  limit: number,
): Promise<DataResult<ScoreRow[]>> {
  await connection();
  return readScores((db) =>
    ranked(db)
      .order("score", { ascending: false })
      .order("created_at")
      .order("id")
      .limit(limit),
  );
}

export async function getRecentScores(
  limit: number,
): Promise<DataResult<ScoreRow[]>> {
  await connection();
  return readScores((db) =>
    ranked(db)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit),
  );
}

// `cache` comparte la consulta entre los bloques de una misma petición.
const readGameStats = cache(
  async (): Promise<DataResult<Record<string, GameScoreStats>>> => {
    try {
      const { data, error } = await createPublicClient()
        .from("game_stats")
        .select("*");
      if (error) return { ok: false };
      const stats: Record<string, GameScoreStats> = {};
      for (const row of data) {
        if (row.game_id)
          stats[row.game_id] = { plays: row.plays ?? 0, best: row.best };
      }
      return { ok: true, data: stats };
    } catch {
      return { ok: false };
    }
  },
);

export async function getGameStats(): Promise<
  DataResult<Record<string, GameScoreStats>>
> {
  await connection();
  return readGameStats();
}
