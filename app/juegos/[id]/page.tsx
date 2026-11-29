import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyScores, ScoresUnavailable } from "@/components/empty-scores";
import { LoadingBlock } from "@/components/loading-block";
import { UnavailableNotice } from "@/components/unavailable-notice";
import { getGame } from "@/lib/games-data";
import { getGameDefinition } from "@/lib/games/registry";
import { formatScoreDate } from "@/lib/scores";
import { getGameStats, getTopScores } from "@/lib/scores-data";

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]">): Promise<Metadata> {
  const { id } = await params;
  const result = await getGame(id);
  if (!result.ok || !result.data) return {};
  const game = result.data;
  return { title: `${game.title} · Arcade Vault`, description: game.short };
}

export default function GameDetailPage({ params }: PageProps<"/juegos/[id]">) {
  return (
    <Suspense fallback={<LoadingBlock minHeight={480} />}>
      <GameDetail params={params} />
    </Suspense>
  );
}

const fmt = (n: number) => n.toLocaleString("es-ES");

async function Plays({ gameId }: { gameId: string }) {
  const stats = await getGameStats();
  return stats.ok ? fmt(stats.data[gameId]?.plays ?? 0) : "—";
}

async function BestScore({ gameId }: { gameId: string }) {
  const stats = await getGameStats();
  const best = stats.ok ? stats.data[gameId]?.best : null;
  return best == null ? "—" : fmt(best);
}

async function Leaderboard({ gameId }: { gameId: string }) {
  const scores = await getTopScores(gameId, 10);
  if (!scores.ok) return <ScoresUnavailable />;
  if (scores.data.length === 0) return <EmptyScores />;
  return scores.data.map((r, i) => (
    <div
      key={r.id}
      className={
        "lb-row" +
        (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")
      }
    >
      <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
      <div className="pl">
        {r.name}
        <div
          style={{
            fontSize: 10,
            color: "var(--ink-faint)",
            letterSpacing: "0.1em",
          }}
        >
          {formatScoreDate(r.createdAt)}
        </div>
      </div>
      <div className="sc">{fmt(r.score)}</div>
    </div>
  ));
}

async function GameDetail({
  params,
}: Pick<PageProps<"/juegos/[id]">, "params">) {
  const { id } = await params;
  const result = await getGame(id);
  if (!result.ok) return <UnavailableNotice />;
  const game = result.data;
  if (!game) notFound();

  return (
    <div className="av-detail fade-in">
      <div>
        <div className="detail-cover">
          <div className={"cover-bg " + game.cover}></div>
        </div>
        <div style={{ marginTop: 20 }} className="detail-info">
          <div className="detail-tags">
            <span>{game.cat}</span>
            <span>1 JUGADOR</span>
            <span>
              {getGameDefinition(game.id) ? "TECLADO" : "TECLADO / TÁCTIL"}
            </span>
            <span>RETRO 1985</span>
          </div>
          <h2 className="neon-cyan">{game.title}</h2>
          <p>{game.long}</p>
          <div className="stat-strip">
            <div>
              <div className="l">Partidas</div>
              <div className="v">
                <Suspense fallback="…">
                  <Plays gameId={game.id} />
                </Suspense>
              </div>
            </div>
            <div>
              <div className="l">Mejor global</div>
              <div
                className="v"
                style={{
                  color: "var(--magenta)",
                  textShadow: "0 0 6px rgba(255,0,110,0.5)",
                }}
              >
                <Suspense fallback="…">
                  <BestScore gameId={game.id} />
                </Suspense>
              </div>
            </div>
            <div>
              <div className="l">Dificultad</div>
              <div
                className="v"
                style={{
                  color: "var(--yellow)",
                  textShadow: "0 0 6px rgba(245,255,0,0.5)",
                }}
              >
                ★ ★ ★ ☆ ☆
              </div>
            </div>
          </div>
          <div className="detail-actions">
            <Link href={`/juegos/${game.id}/jugar`} className="btn xl pulse">
              ▶ JUGAR AHORA
            </Link>
            <Link href="/biblioteca" className="btn ghost lg">
              VOLVER AL VAULT
            </Link>
          </div>
        </div>
      </div>

      <aside>
        <div className="leaderboard">
          <h3>MEJORES PUNTUACIONES</h3>
          <Suspense fallback={<LoadingBlock minHeight={200} />}>
            <Leaderboard gameId={game.id} />
          </Suspense>
        </div>
      </aside>
    </div>
  );
}
