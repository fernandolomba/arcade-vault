"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyScores, ScoresUnavailable } from "@/components/empty-scores";
import { useSession } from "@/components/session-provider";
import type { DataResult } from "@/lib/data-result";
import type { Game } from "@/lib/games";
import { fetchPersonalBest } from "@/lib/personal-best";
import {
  formatScoreDate,
  normalizePlayerName,
  type ScoreRow,
} from "@/lib/scores";

const fmt = (n: number) => n.toLocaleString("es-ES");

const PLACES = [
  { rank: "02", medal: "silver", index: 1 },
  { rank: "01", medal: "gold", index: 0 },
  { rank: "03", medal: "bronze", index: 2 },
];

// Las 3 primeras marcas; los puestos libres quedan como huecos.
function Podium({ rows }: { rows: ScoreRow[] }) {
  return (
    <div className="podium">
      {PLACES.map(({ rank, medal, index }) => {
        const row = rows[index];
        const champion = index === 0;
        return (
          <div key={medal} className={`podium-slot ${medal}`}>
            {champion && (
              <div
                className="pixel"
                style={{
                  fontSize: 9,
                  color: "var(--gold)",
                  letterSpacing: "0.18em",
                }}
              >
                CAMPEÓN
              </div>
            )}
            <div
              className="rank-num"
              style={champion ? { fontSize: 36, marginTop: 4 } : undefined}
            >
              {rank}
            </div>
            <div className="name">{row?.name ?? "—"}</div>
            <div
              className="score"
              style={champion ? { fontSize: 20 } : undefined}
            >
              {row ? fmt(row.score) : "—"}
            </div>
            <div className="date">
              {row ? formatScoreDate(row.createdAt) : "—"}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Se consulta al cambiar de juego, de sesión o al llegar marcas nuevas.
function usePersonalBest(
  gameId: string,
  userName: string | undefined,
  version: unknown,
) {
  const name = userName ? normalizePlayerName(userName) : "";
  const key = `${gameId}|${name}`;
  const [found, setFound] = useState<{ key: string; row: ScoreRow | null }>();

  useEffect(() => {
    if (!name) return;
    let cancelled = false;
    fetchPersonalBest(gameId, name).then((row) => {
      if (!cancelled) setFound({ key: `${gameId}|${name}`, row });
    });
    return () => {
      cancelled = true;
    };
  }, [gameId, name, version]);

  // La respuesta de otra pestaña o de otra sesión no se muestra.
  return name && found?.key === key ? found.row : null;
}

export function HallOfFame({
  games,
  scores,
}: {
  games: Game[];
  scores: Record<string, DataResult<ScoreRow[]>>;
}) {
  const { user } = useSession();
  const [tab, setTab] = useState(games[0].id);
  const game = games.find((g) => g.id === tab) ?? games[0];
  const result = scores[game.id];
  const mine = usePersonalBest(game.id, user?.name, scores);

  return (
    <>
      <div className="hall-tabs">
        {games.map((g) => (
          <button
            key={g.id}
            type="button"
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {!result?.ok ? (
        <ScoresUnavailable />
      ) : (
        <>
          <Podium rows={result.data} />

          <div className="hall-table">
            <div className="th">
              <div>RANGO</div>
              <div>JUGADOR</div>
              <div>PUNTUACIÓN</div>
              <div>FECHA</div>
            </div>
            {result.data.length === 0 && <EmptyScores />}
            {result.data.map((r, i) => (
              <div
                key={r.id}
                className={
                  "tr" +
                  (i === 0
                    ? " top1"
                    : i === 1
                      ? " top2"
                      : i === 2
                        ? " top3"
                        : "")
                }
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
                <div className="pl">{r.name}</div>
                <div className="sc">{fmt(r.score)}</div>
                <div className="dt">{formatScoreDate(r.createdAt)}</div>
              </div>
            ))}
            {mine && (
              <>
                <div className="tr you-label">
                  ▸ TU MEJOR MARCA EN {game.title}
                </div>
                <div className="tr you">
                  <div className="rk" style={{ color: "var(--yellow)" }}>
                    #{String(mine.rank).padStart(2, "0")}
                  </div>
                  <div className="pl" style={{ color: "var(--yellow)" }}>
                    {mine.name}
                  </div>
                  <div
                    className="sc"
                    style={{
                      color: "var(--yellow)",
                      textShadow: "0 0 6px rgba(245,255,0,0.5)",
                    }}
                  >
                    {fmt(mine.score)}
                  </div>
                  <div className="dt">{formatScoreDate(mine.createdAt)}</div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/biblioteca" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </>
  );
}
