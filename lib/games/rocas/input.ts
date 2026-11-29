const GAME_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
]);

export interface GameInput {
  isDown(code: string): boolean; // tecla mantenida
  pressed(code: string): boolean; // pulsación de un solo frame; se consume al leer
  clear(): void;
  destroy(): void;
}

/**
 * Escucha las flechas y Espacio. Solo las atiende (y evita el scroll de la
 * página) mientras `isActive()` sea cierto.
 */
export function createInput(isActive: () => boolean): GameInput {
  const held = new Set<string>();
  const justPressed = new Set<string>();

  const onKeyDown = (e: KeyboardEvent) => {
    if (!GAME_KEYS.has(e.code) || !isActive()) return;
    e.preventDefault();
    if (!held.has(e.code)) justPressed.add(e.code);
    held.add(e.code);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (!GAME_KEYS.has(e.code)) return;
    if (isActive()) e.preventDefault();
    held.delete(e.code);
  };

  const clear = () => {
    held.clear();
    justPressed.clear();
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clear);

  return {
    isDown: (code) => held.has(code),
    pressed: (code) => justPressed.delete(code),
    clear,
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      clear();
    },
  };
}
