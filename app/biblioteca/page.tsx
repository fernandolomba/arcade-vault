import type { Metadata } from "next";
import { Suspense } from "react";
import { Library } from "@/components/library";
import { LoadingBlock } from "@/components/loading-block";
import { UnavailableNotice } from "@/components/unavailable-notice";
import { getGames } from "@/lib/games-data";
import { getGameStats } from "@/lib/scores-data";

export const metadata: Metadata = {
  title: "Biblioteca · Arcade Vault",
  description:
    "Explora los juegos del Vault y compite por la puntuación más alta.",
};

async function LibraryCatalog() {
  const games = await getGames();
  if (!games.ok) return <UnavailableNotice />;
  const stats = await getGameStats();
  // Sin estadísticas, las tarjetas muestran "—" y el catálogo se ve igual.
  return <Library games={games.data} stats={stats.ok ? stats.data : {}} />;
}

export default function LibraryPage() {
  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>
      <Suspense fallback={<LoadingBlock label="CARGANDO CATÁLOGO" />}>
        <LibraryCatalog />
      </Suspense>
    </div>
  );
}
