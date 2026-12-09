import type { Direction } from "./state";

const KEYS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

export interface GameInput {
  destroy(): void;
}

/**
 * Entrega la dirección de cada pulsación. Solo atiende el teclado (y evita el
 * scroll de la página, también con Espacio) mientras `isActive()` sea cierto.
 */
export function createInput(
  isActive: () => boolean,
  onMove: (direction: Direction) => void,
): GameInput {
  const handles = (e: KeyboardEvent) =>
    (Object.hasOwn(KEYS, e.code) || e.code === "Space") &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    isActive();

  const onKeyDown = (e: KeyboardEvent) => {
    if (!handles(e)) return;
    e.preventDefault();
    if (Object.hasOwn(KEYS, e.code)) onMove(KEYS[e.code]);
  };

  // Algunos navegadores pulsan el botón enfocado al soltar Espacio.
  const onKeyUp = (e: KeyboardEvent) => {
    if (handles(e)) e.preventDefault();
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  return {
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}
