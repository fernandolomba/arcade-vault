import type { GameEngineFactory } from "./engine";
import { createRocasEngine } from "./rocas/engine";

const ENGINES: Record<string, GameEngineFactory> = {
  rocas: createRocasEngine,
};

export function getEngine(gameId: string): GameEngineFactory | undefined {
  return Object.hasOwn(ENGINES, gameId) ? ENGINES[gameId] : undefined;
}
