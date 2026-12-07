import { createBloqueBusterEngine } from "./bloque-buster/engine";
import { createCaidaEngine } from "./caida/engine";
import type { GameEngineFactory, GameStats } from "./engine";
import { createRocasEngine } from "./rocas/engine";
import { createSerpentinaEngine } from "./serpentina/engine";

export interface GameDefinition {
  createEngine: GameEngineFactory;
  initialStats: GameStats;
  controls: string; // texto del aviso de teclado
}

// Constantes del módulo: el reproductor compara estas referencias.
const DEFINITIONS: Record<string, GameDefinition> = {
  "bloque-buster": {
    createEngine: createBloqueBusterEngine,
    initialStats: { score: 0, lives: 3, level: 1 },
    controls: "Mueve la paleta con las flechas izquierda y derecha.",
  },
  caida: {
    createEngine: createCaidaEngine,
    initialStats: { score: 0, lines: 0, level: 1 },
    controls:
      "Mueve con las flechas izquierda y derecha, gira con la flecha arriba o X, baja con la flecha abajo y suelta la pieza con Espacio.",
  },
  rocas: {
    createEngine: createRocasEngine,
    initialStats: { score: 0, lives: 3, level: 1 },
    controls:
      "Gira con las flechas izquierda y derecha, avanza con la flecha arriba y dispara con Espacio.",
  },
  serpentina: {
    createEngine: createSerpentinaEngine,
    initialStats: { score: 0, length: 3, level: 1 },
    controls: "Gira con las flechas o con W, A, S y D.",
  },
};

export function getGameDefinition(gameId: string): GameDefinition | undefined {
  return Object.hasOwn(DEFINITIONS, gameId) ? DEFINITIONS[gameId] : undefined;
}
