// Teclas sintéticas para el mando táctil: los motores leen `keydown` / `keyup`
// de `window` por `event.code`, así que el mando emite esos mismos eventos.

function keyFromCode(code: string): string {
  if (code === "Space") return " ";
  if (code.startsWith("Key")) return code.slice(3).toLowerCase();
  return code; // "ArrowLeft", "ArrowUp"...
}

function dispatch(type: "keydown" | "keyup", code: string) {
  window.dispatchEvent(
    new KeyboardEvent(type, {
      code,
      key: keyFromCode(code),
      bubbles: true,
      cancelable: true,
    }),
  );
}

export function pressKey(code: string) {
  dispatch("keydown", code);
}

export function releaseKey(code: string) {
  dispatch("keyup", code);
}
