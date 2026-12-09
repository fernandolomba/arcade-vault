import { createBloqueBusterEngine } from "./bloque-buster/engine";
import { createCaidaEngine } from "./caida/engine";
import type { GameEngineFactory, GameStats } from "./engine";
import { createFroggerEngine } from "./frogger/engine";
import { FROGGER_SKINS } from "./frogger/palette";
import { createRocasEngine } from "./rocas/engine";
import { ROCAS_SKINS } from "./rocas/palette";
import { createSerpentinaEngine } from "./serpentina/engine";
import { DEFAULT_SKIN, SKIN_LABELS, type SkinId } from "./skins";

export interface SkinOption {
  id: string;
  label: string;
  swatches: string[]; // muestra de color: fondo, nave, asteroide
}

export interface TouchButton {
  code: string; // KeyboardEvent.code que se emite: "ArrowLeft", "Space"...
  label: string; // texto o símbolo visible: "A", "FUEGO"
  ariaLabel: string; // "Disparar"
  repeat?: boolean; // true: mientras se mantiene, repite el keydown
}

export type ArrowCode = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

// El mando es el mismo en todos los juegos: D-pad de 4 flechas + botones A y B.
// Cada juego solo declara qué usa; lo demás se ve atenuado y desactivado.
export interface TouchLayout {
  /** Flechas con función en este juego. Las demás se ven desactivadas. */
  arrows: ArrowCode[];
  /** Botón A. Ausente: desactivado. */
  a?: Omit<TouchButton, "repeat">;
  /** Botón B. Ausente: desactivado. */
  b?: Omit<TouchButton, "repeat">;
  /** true: las flechas repiten el keydown al mantenerlas (`caida`). */
  repeatArrows?: boolean;
}

export interface GameDefinition {
  createEngine: GameEngineFactory;
  initialStats: GameStats;
  controls: string; // texto del aviso de teclado
  touch?: TouchLayout; // ausente: el juego no muestra mando
  skins?: SkinOption[]; // ausente: el juego no tiene selector de skin
  defaultSkin?: string;
}

const ROCAS_SKIN_OPTIONS: SkinOption[] = (
  Object.keys(ROCAS_SKINS) as SkinId[]
).map((id) => ({
  id,
  label: SKIN_LABELS[id],
  swatches: [
    ROCAS_SKINS[id].background,
    ROCAS_SKINS[id].ship,
    ROCAS_SKINS[id].asteroid,
  ],
}));

const FROGGER_SKIN_OPTIONS: SkinOption[] = (
  Object.keys(FROGGER_SKINS) as SkinId[]
).map((id) => ({
  id,
  label: SKIN_LABELS[id],
  swatches: [
    FROGGER_SKINS[id].road,
    FROGGER_SKINS[id].frog,
    FROGGER_SKINS[id].cars[0],
  ],
}));

// Constantes del módulo: el reproductor compara estas referencias.
const DEFINITIONS: Record<string, GameDefinition> = {
  "bloque-buster": {
    createEngine: createBloqueBusterEngine,
    initialStats: { score: 0, lives: 3, level: 1 },
    controls: "Mueve la paleta con las flechas izquierda y derecha.",
    touch: { arrows: ["ArrowLeft", "ArrowRight"] },
  },
  caida: {
    createEngine: createCaidaEngine,
    initialStats: { score: 0, lines: 0, level: 1 },
    controls:
      "Mueve con las flechas izquierda y derecha, gira con la flecha arriba o X, baja con la flecha abajo y suelta la pieza con Espacio.",
    touch: {
      arrows: ["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"],
      repeatArrows: true,
      a: { code: "Space", label: "A", ariaLabel: "Soltar la pieza" },
      b: { code: "KeyX", label: "B", ariaLabel: "Girar la pieza" },
    },
  },
  frogger: {
    createEngine: createFroggerEngine,
    initialStats: { score: 0, lives: 3, level: 1 },
    controls: "Salta de celda en celda con las flechas o con W, A, S y D.",
    touch: { arrows: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] },
    skins: FROGGER_SKIN_OPTIONS,
    defaultSkin: DEFAULT_SKIN,
  },
  rocas: {
    createEngine: createRocasEngine,
    initialStats: { score: 0, lives: 3, level: 1 },
    controls:
      "Gira con las flechas izquierda y derecha, avanza con la flecha arriba y dispara con Espacio.",
    touch: {
      arrows: ["ArrowLeft", "ArrowRight", "ArrowUp"],
      a: { code: "Space", label: "A", ariaLabel: "Disparar" },
      b: { code: "ArrowUp", label: "B", ariaLabel: "Impulso" },
    },
    skins: ROCAS_SKIN_OPTIONS,
    defaultSkin: DEFAULT_SKIN,
  },
  serpentina: {
    createEngine: createSerpentinaEngine,
    initialStats: { score: 0, length: 3, level: 1 },
    controls: "Gira con las flechas o con W, A, S y D.",
    touch: { arrows: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] },
  },
};

export function getGameDefinition(gameId: string): GameDefinition | undefined {
  return Object.hasOwn(DEFINITIONS, gameId) ? DEFINITIONS[gameId] : undefined;
}
