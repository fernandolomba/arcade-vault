// Acceso al catálogo (tabla public.games). Solo para el servidor.
import { cacheLife } from "next/cache";
import type { DataResult } from "@/lib/data-result";
import type { AccentColor, Category, Game } from "@/lib/games";
import type { Tables } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

// Los `check` de la tabla garantizan los valores de `category` y `color`.
function toGame(row: Tables<"games">): Game {
  return {
    id: row.id,
    title: row.title,
    short: row.short_description,
    long: row.long_description,
    cat: row.category as Category,
    cover: row.cover,
    color: row.color as AccentColor,
    best: row.best,
    plays: row.plays,
  };
}

export async function getGames(): Promise<DataResult<Game[]>> {
  "use cache";
  try {
    const { data, error } = await createPublicClient()
      .from("games")
      .select("*")
      .order("sort_order");
    if (!error && data.length > 0) {
      cacheLife("hours");
      return { ok: true, data: data.map(toGame) };
    }
  } catch {
    // Sin configuración o sin conexión: se trata como no disponible.
  }
  // Un fallo dura segundos, para que un corte breve no quede fijado.
  cacheLife("seconds");
  return { ok: false };
}

export async function getGame(id: string): Promise<DataResult<Game | null>> {
  const games = await getGames();
  if (!games.ok) return games;
  return { ok: true, data: games.data.find((g) => g.id === id) ?? null };
}
