import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GamePlayer } from "@/components/game-player";
import { LoadingBlock } from "@/components/loading-block";
import { UnavailableNotice } from "@/components/unavailable-notice";
import { getGame } from "@/lib/games-data";

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]/jugar">): Promise<Metadata> {
  const { id } = await params;
  const result = await getGame(id);
  if (!result.ok || !result.data) return {};
  return { title: `Jugando ${result.data.title} · Arcade Vault` };
}

export default function JugarPage({ params }: PageProps<"/juegos/[id]/jugar">) {
  return (
    <Suspense fallback={<LoadingBlock minHeight={480} />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({
  params,
}: Pick<PageProps<"/juegos/[id]/jugar">, "params">) {
  const { id } = await params;
  const result = await getGame(id);
  if (!result.ok) return <UnavailableNotice />;
  if (!result.data) notFound();
  return <GamePlayer game={result.data} />;
}
