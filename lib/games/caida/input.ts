const GAME_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyX",
  "Space",
]);

export interface GameInput {
  destroy(): void;
}

/**
 * Entrega cada pulsación de las teclas del juego, incluidas las repeticiones
 * del navegador al mantenerlas. Solo las atiende (y evita el scroll de la
 * página) mientras `isActive()` sea cierto.
 */
export function createInput(
  isActive: () => boolean,
  onKey: (code: string) => void,
): GameInput {
  const handles = (e: KeyboardEvent) =>
    GAME_KEYS.has(e.code) &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    isActive();

  const onKeyDown = (e: KeyboardEvent) => {
    if (!handles(e)) return;
    e.preventDefault();
    onKey(e.code);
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
