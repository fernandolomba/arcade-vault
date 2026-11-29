import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { EmptyScores, ScoresUnavailable } from "@/components/empty-scores";
import { FeatureIcon } from "@/components/feature-icon";
import { FloatingSilhouettes } from "@/components/floating-silhouettes";
import { MiniCard } from "@/components/mini-card";
import { LoadingBlock } from "@/components/loading-block";
import { Reveal } from "@/components/reveal";
import { UnavailableNotice } from "@/components/unavailable-notice";
import { getGames } from "@/lib/games-data";
import { FAQ, FEATURES, HOME_STATS, PLAN_PERKS } from "@/lib/home";
import { formatTimeAgo, type ScoreRow } from "@/lib/scores";
import { getBestScores, getRecentScores } from "@/lib/scores-data";
import type { DataResult } from "@/lib/data-result";
import type { Game } from "@/lib/games";

export const metadata: Metadata = {
  title: "Arcade Vault · El arcade clásico está de vuelta",
  description:
    "Juega los mejores clásicos directamente en tu navegador. Sin descargas, sin costo.",
};

function SectionHead({
  kicker,
  tone,
  title,
}: {
  kicker: string;
  tone: string;
  title: string;
}) {
  return (
    <div className="section-head">
      <div className={`kicker pixel ${tone}`}>{kicker}</div>
      <h2 className="section-title">{title}</h2>
      <div className="section-rule"></div>
    </div>
  );
}

async function GamesRail() {
  const games = await getGames();
  if (!games.ok) return <UnavailableNotice />;
  return (
    <div className="mini-rail">
      {games.data.slice(0, 6).map((g) => (
        <MiniCard key={g.id} game={g} />
      ))}
    </div>
  );
}

const fmt = (n: number) => n.toLocaleString("es-ES");

// Un bloque de actividad necesita las marcas y el catálogo (título y color).
async function Activity({
  scores,
  children,
}: {
  scores: Promise<DataResult<ScoreRow[]>>;
  children: (
    rows: ScoreRow[],
    game: (id: string) => Game | undefined,
  ) => ReactNode;
}) {
  const [result, games] = await Promise.all([scores, getGames()]);
  if (!games.ok) return <UnavailableNotice />;
  if (!result.ok) return <ScoresUnavailable />;
  if (result.data.length === 0) return <EmptyScores />;
  return children(result.data, (id) => games.data.find((g) => g.id === id));
}

function RecentScores() {
  return (
    <Activity scores={getRecentScores(7)}>
      {(rows, game) => (
        <div className="ticker">
          {rows.map((r, i) => (
            <div
              key={r.id}
              className="tick-row"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span className={`tk-p neon-${game(r.gameId)?.color ?? "cyan"}`}>
                {r.name}
              </span>
              <span className="tk-mid">
                ▸ {game(r.gameId)?.title ?? r.gameId}
              </span>
              <span className="tk-s">+{fmt(r.score)}</span>
              <span className="tk-t">{formatTimeAgo(r.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
    </Activity>
  );
}

function TopScores() {
  return (
    <Activity scores={getBestScores(5)}>
      {(rows, game) => (
        <div className="top-list">
          {rows.map((r, i) => (
            <div
              key={r.id}
              className={"top-row" + (i < 3 ? ` top${i + 1}` : "")}
            >
              <span className="tp-rk">#{String(r.rank).padStart(2, "0")}</span>
              <span className="tp-p">
                {r.name}
                <span className="tp-game">
                  {game(r.gameId)?.title ?? r.gameId}
                </span>
              </span>
              <span className="tp-s">{fmt(r.score)}</span>
            </div>
          ))}
        </div>
      )}
    </Activity>
  );
}

export default function HomePage() {
  return (
    <div className="home fade-in">
      {/* HERO */}
      <section className="home-hero">
        <FloatingSilhouettes />
        <div className="home-hero-inner">
          <div className="hero-eyebrow pixel neon-yellow">
            ▸ INSERTA UNA MONEDA<span className="blink">_</span>
          </div>
          <h1 className="home-title">
            <span className="line-1">EL ARCADE</span>
            <span className="line-2">CLÁSICO ESTÁ</span>
            <span className="line-3">DE VUELTA</span>
          </h1>
          <p className="home-sub">
            Juega los mejores clásicos directamente en tu navegador.
            <br />
            Sin descargas. Sin costo. Solo diversión.
          </p>
          <div className="home-ctas">
            <Link href="/biblioteca" className="btn xl pulse">
              ▶ EXPLORAR JUEGOS
            </Link>
            <Link href="/acceso" className="btn xl magenta">
              ✦ CREAR CUENTA
            </Link>
          </div>
        </div>
        <div className="hero-scroll" aria-hidden="true">
          <span>DESLIZA</span>
          <span className="arrow">▼</span>
        </div>
      </section>

      {/* WHY */}
      <Reveal className="home-section">
        <SectionHead
          kicker="// 01"
          tone="neon-magenta"
          title="¿POR QUÉ ARCADE VAULT?"
        />
        <div className="feature-grid">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className={`feature-card ${f.color}`}
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              <FeatureIcon kind={f.icon} />
              <div className="ft-title pixel">{f.title}</div>
              <div className="ft-desc">{f.description}</div>
            </div>
          ))}
        </div>
      </Reveal>

      {/* GAMES PREVIEW */}
      <Reveal className="home-section">
        <SectionHead
          kicker="// 02"
          tone="neon-cyan"
          title="JUEGOS DISPONIBLES AHORA"
        />
        <Suspense
          fallback={<LoadingBlock label="CARGANDO CATÁLOGO" minHeight={200} />}
        >
          <GamesRail />
        </Suspense>
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <Link href="/biblioteca" className="btn lg">
            VER TODOS LOS JUEGOS →
          </Link>
        </div>
      </Reveal>

      {/* STATS */}
      <Reveal className="home-stats">
        <div className="stats-inner">
          {HOME_STATS.map((s, i) => (
            <div
              key={s.unit}
              className="stat-block"
              style={{ transitionDelay: `${i * 90}ms` }}
            >
              <div className="stat-n neon-yellow">{s.value}</div>
              <div className="stat-u pixel">{s.unit}</div>
              <div className="stat-s">{s.caption}</div>
            </div>
          ))}
        </div>
      </Reveal>

      {/* LIVE ACTIVITY */}
      <Reveal className="home-section">
        <SectionHead
          kicker="// 03"
          tone="neon-yellow"
          title="ACTIVIDAD EN VIVO"
        />
        <div className="activity-grid">
          <div className="activity-card">
            <div className="ac-head">
              <div className="ac-title pixel">▸ ÚLTIMAS PUNTUACIONES</div>
            </div>
            <Suspense fallback={<LoadingBlock minHeight={280} />}>
              <RecentScores />
            </Suspense>
          </div>

          <div className="activity-card">
            <div className="ac-head">
              <div className="ac-title pixel neon-magenta">▸ TOP 5 MARCAS</div>
              <Link href="/salon" className="lb-link">
                VER SALÓN →
              </Link>
            </div>
            <Suspense fallback={<LoadingBlock minHeight={280} />}>
              <TopScores />
            </Suspense>
          </div>
        </div>
      </Reveal>

      {/* PRICING */}
      <Reveal className="home-section">
        <SectionHead kicker="// 04" tone="neon-green" title="PRECIOS" />
        <div className="pricing-grid">
          <div className="price-card">
            <div className="pc-label pixel">PLAN ÚNICO</div>
            <div className="pc-name pixel">JUGADOR VAULT</div>
            <div className="pc-amount">
              <span className="pc-amount-n">$0</span>
              <span className="pc-amount-u">/ SIEMPRE</span>
            </div>
            <div className="pc-tag">SIN TRUCOS · SIN LETRA PEQUEÑA</div>
            <ul className="pc-list">
              {PLAN_PERKS.map((perk) => (
                <li key={perk}>✔ {perk}</li>
              ))}
            </ul>
            <Link
              href="/acceso"
              className="btn xl pulse"
              style={{ width: "100%" }}
            >
              EMPEZAR GRATIS →
            </Link>
            <div className="pc-foot">No pedimos tarjeta. Nunca lo haremos.</div>
            <div className="pc-stamp pixel">
              FREE
              <br />
              PLAY
            </div>
          </div>

          <div className="pricing-faq">
            {FAQ.map((item) => (
              <div key={item.question} className="faq-item">
                <div className="faq-q pixel">{item.question}</div>
                <div className="faq-a">{item.answer}</div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* FINAL CTA */}
      <Reveal className="home-final">
        <h2 className="final-title pixel">¿LISTO PARA JUGAR?</h2>
        <Link href="/biblioteca" className="btn xl pulse final-cta">
          INSERTAR MONEDA →
        </Link>
        <div className="final-tag">
          Gratis. Sin registro obligatorio. Empieza en segundos.
        </div>
      </Reveal>
    </div>
  );
}
