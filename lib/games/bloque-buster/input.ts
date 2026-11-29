// Solo las flechas izquierda y derecha mueven la paleta; las demás se atienden
// para que la página no se desplace mientras se juega.
const GAME_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
]);

export interface GameInput {
  isDown(code: string): boolean; // tecla mantenida
  clear(): void;
  destroy(): void;
}

/** Solo atiende las teclas mientras `isActive()` sea cierto. */
export function createInput(isActive: () => boolean): GameInput {
  const held = new Set<string>();

  const onKeyDown = (e: KeyboardEvent) => {
    if (!GAME_KEYS.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!isActive()) return;
    e.preventDefault();
    held.add(e.code);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    if (!GAME_KEYS.has(e.code)) return;
    if (isActive()) e.preventDefault();
    held.delete(e.code);
  };

  const clear = () => held.clear();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clear);

  return {
    isDown: (code) => held.has(code),
    clear,
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      clear();
    },
  };
}
