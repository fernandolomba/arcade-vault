import type { Metadata } from "next";
import { Suspense } from "react";
import { HallOfFame } from "@/components/hall-of-fame";
import { LoadingBlock } from "@/components/loading-block";
import { UnavailableNotice } from "@/components/unavailable-notice";
import { getGames } from "@/lib/games-data";

export const metadata: Metadata = {
  title: "Salón de la Fama · Arcade Vault",
  description: "Las mejores puntuaciones de cada juego del Vault.",
};

async function HallCatalog() {
  const games = await getGames();
  if (!games.ok) return <UnavailableNotice />;
  return <HallOfFame games={games.data} />;
}

export default function SalonPage() {
  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>
      <Suspense fallback={<LoadingBlock minHeight={480} />}>
        <HallCatalog />
      </Suspense>
    </div>
  );
}
