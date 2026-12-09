# SPEC 11 — Controles táctiles para los juegos con motor

> **Estado:** Implementado
> **Depende de:** SPEC 04 (rocas), SPEC 07 (caida), SPEC 08 (bloque-buster), SPEC 09 (serpentina), SPEC 10 (selector de skin y reproductor)
> **Fecha:** 2026-12-08
> **Objetivo:** Que `rocas`, `caida`, `bloque-buster` y `serpentina` se puedan jugar en un móvil o tableta sin teclado, con un mando en pantalla que emite las mismas teclas que ya leen los motores.

---

## Por qué existe esta spec

Los cuatro motores solo leen `keydown` / `keyup` de `window`. En un dispositivo táctil no hay forma de moverse, girar ni disparar.

`components/game-player.tsx` muestra hoy "NECESITAS UN TECLADO" en pantallas táctiles (`(hover: none) and (pointer: coarse)`), y `/juegos/[id]` etiqueta los juegos con motor como "TECLADO". Eso era un aviso honesto; esta spec lo reemplaza por un mando.

El reproductor tampoco está pensado para un móvil en vertical. La pantalla CRT se dimensiona con `100svh - 224px`, sin hueco para controles. Además, `touch-action` y la selección de texto no están tratados.

---

## Auditoría (estado actual)

| Juego           | Entrada que lee el motor                                                                       | Particularidad                                                                |
| --------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `rocas`         | `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Space` (mantenida y `pressed`)             | Necesita mantener giro, impulso y disparo a la vez. Usa estado "tecla abajo". |
| `bloque-buster` | `ArrowLeft`, `ArrowRight` (mantenida); las demás solo evitan el scroll                         | Estado "tecla abajo".                                                         |
| `caida`         | `ArrowLeft/Right/Up/Down`, `KeyX`, `Space`. Entrega cada `keydown`, **repeticiones incluidas** | Mover y bajar dependen de la repetición automática del navegador al mantener. |
| `serpentina`    | `ArrowUp/Down/Left/Right`, `KeyW/A/S/D` por `event.code`; un giro por `keydown`                | Un toque = un giro. Sin repetición.                                           |

Los cuatro comprueban `e.code` y descartan `Ctrl`/`Meta`/`Alt`, y solo atienden la tecla mientras la partida está en curso y sin pausa (`isActive()`). Pausa (`P`/`Escape`) ya tiene botón en la barra del reproductor (`PAUSA`), y el reproductor ya pausa con `blur` y con `visibilitychange`.

---

## Alcance

**Dentro:**

- Componente `TouchControls`: un mando en pantalla, bajo la pantalla CRT, visible solo en dispositivos táctiles.
- El mando emite `KeyboardEvent` sintéticos (`keydown` / `keyup` con `code` y `key`) en `window`. Los cuatro motores no cambian y el contrato `GameEngineFactory` tampoco.
- Un único mando para todos los juegos: D-pad de 4 flechas a la izquierda y dos botones, A y B, a la derecha. Cada juego declara en `GameDefinition` (`touch`) qué flechas y botones usa; los que no usa se ven desactivados.
- Repetición automática en los botones que lo necesitan (`caida`), para igualar el comportamiento del teclado.
- Retirar el aviso "NECESITAS UN TECLADO" en táctil y sustituir la etiqueta "TECLADO" de `/juegos/[id]` por "TECLADO / TÁCTIL" en los juegos con motor.
- Layout del reproductor en móvil: vertical sin desplazamiento de página (pantalla 4:3 arriba, mando abajo) y una disposición lateral en horizontal.
- `touch-action: none` y sin selección ni menú contextual en el mando y en el canvas, sin deshabilitar el zoom de la página.
- Pausa al rotar el dispositivo o al cambiar el tamaño del viewport de forma que cambie la orientación, solo en juegos con motor.
- Diseño visual del mando con `/frontend-design`, con los tokens neón de la plataforma.

**Fuera de alcance (para otras specs):**

- Gestos (deslizar, arrastrar la paleta, tocar el canvas).
- Vibración háptica.
- Giroscopio y gamepad.
- Cambiar la jugabilidad, la velocidad o las reglas de cualquier juego por ser táctil.
- Un mando configurable o reordenable por el jugador.
- Modo de pantalla completa de la API Fullscreen, o bloquear la orientación con `screen.orientation.lock`.
- Sonido.
- Juegos sin motor (las maquetas, p. ej. `gloton`): siguen igual.
- Cambios en base de datos, `scores` o autenticación.
- Tests automatizados.

---

## Modelo de datos

No hay datos persistentes ni cambios de esquema. Sí cambia el registro de juegos:

```ts
// lib/games/registry.ts
export interface TouchButton {
  code: string; // KeyboardEvent.code que se emite: "ArrowLeft", "Space"...
  label: string; // texto o símbolo visible: "◀", "FUEGO"
  ariaLabel: string; // "Girar a la izquierda"
  repeat?: boolean; // true: mientras se mantiene, repite el keydown
}

// El mando es el mismo en todos los juegos: D-pad de 4 flechas + botones A y B.
// Cada juego solo declara qué usa; lo demás se ve atenuado y desactivado.
export interface TouchLayout {
  /** Flechas con función en este juego. Las demás se ven desactivadas. */
  arrows: ("ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight")[];
  /** Botón A (derecha-abajo). Ausente: desactivado. */
  a?: Omit<TouchButton, "repeat">;
  /** Botón B (derecha-arriba). Ausente: desactivado. */
  b?: Omit<TouchButton, "repeat">;
  /** true: las flechas repiten el keydown al mantenerlas (`caida`). */
  repeatArrows?: boolean;
}

export interface GameDefinition {
  // ...campos existentes
  touch?: TouchLayout; // ausente: el juego no muestra mando
}
```

Disposición por juego:

El mando siempre muestra el mismo D-pad de 4 flechas y los botones A y B, en la misma posición en los cuatro juegos. Lo que cambia es qué teclas tienen función:

| Juego           | Flechas activas          | Botón A          | Botón B             | Repetición   |
| --------------- | ------------------------ | ---------------- | ------------------- | ------------ |
| `rocas`         | ◀ ▶ (girar), ▲ (impulso) | `Space` "FUEGO"  | `ArrowUp` "IMPULSO" | no           |
| `caida`         | ◀ ▶ ▼, ▲ (girar)         | `Space` "SOLTAR" | `KeyX` "GIRAR"      | sí (flechas) |
| `bloque-buster` | ◀ ▶                      | desactivado      | desactivado         | no           |
| `serpentina`    | ◀ ▶ ▲ ▼                  | desactivado      | desactivado         | no           |

En `rocas`, B repite el impulso de ▲ para que el pulgar derecho pueda impulsar y disparar sin soltar el D-pad, que queda para girar.

Ficheros:

| Fichero                         | Contenido                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| `lib/games/touch-keys.ts`       | `pressKey(code)`, `releaseKey(code)`: lanzan `KeyboardEvent` sintéticos en `window`                |
| `components/touch-controls.tsx` | Mando: botones con `pointerdown` / `pointerup` / `pointercancel`, repetición y accesibilidad       |
| `lib/games/registry.ts`         | `TouchButton`, `TouchLayout`, `touch` en cada definición                                           |
| `components/game-player.tsx`    | Monta `TouchControls`, retira el aviso de teclado en táctil, pausa al rotar                        |
| `app/juegos/[id]/page.tsx`      | Etiqueta "TECLADO / TÁCTIL" para los juegos con motor                                              |
| `app/globals.css`               | Estilos del mando, layout vertical y horizontal, `touch-action`, ajuste de `.crt:has(.has-engine)` |

Convenciones:

**Eventos sintéticos**

- `pressKey(code)` lanza `new KeyboardEvent("keydown", { code, key, bubbles: true, cancelable: true })` en `window`. `releaseKey(code)` lanza el `keyup` equivalente. `key` se deduce de `code` (`"ArrowLeft"` → `"ArrowLeft"`, `"Space"` → `" "`).
- `repeat` queda en `false` en el primer `keydown`. Los `keydown` repetidos de un botón con `repeat: true` llevan `repeat: false` también, porque `caida` los usa como pulsaciones independientes.
- Los motores siguen decidiendo con `isActive()`: con la partida en pausa o terminada, el evento llega y se ignora, sin lógica nueva.
- No se emiten `KeyP` ni `Escape`: la pausa sigue en el botón `PAUSA` de la barra.

**Pulsación**

- Cada botón usa Pointer Events (`pointerdown`, `pointerup`, `pointercancel`, `pointerleave`) con `setPointerCapture`, para que soltar el dedo fuera del botón siempre emita `keyup`.
- Se admite multitoque: dos botones a la vez (p. ej. girar y disparar en `rocas`) funcionan de forma independiente, cada uno con su `pointerId`.
- `pointerdown` llama a `preventDefault` para que no haya foco ni clic fantasma, y no se llama a `focus()` en el botón.
- Al desmontar el mando, al pausar, al terminar la partida y cuando la ventana pierde el foco o se oculta, se emite `keyup` de todo lo pulsado y se cancelan las repeticiones, para que no quede ninguna tecla "pegada".

**Repetición (`repeat: true`)**

- Primer `keydown` inmediato. A los 250 ms comienza a repetir cada 70 ms, como el teclado de escritorio.
- Solo `caida` la usa. En `rocas` y `bloque-buster` el motor lee "tecla mantenida" y no necesita repetición.

**Visibilidad**

- El mando se renderiza solo en dispositivos con `(hover: none) and (pointer: coarse)` y solo si la definición tiene `touch`. Se oculta con CSS, no con detección en JavaScript, para evitar un desajuste de hidratación.
- En escritorio el reproductor queda igual que hoy.
- El aviso `.keyboard-notice` deja de mostrarse en táctil para los juegos con motor, porque el mando lo sustituye. Los controles de teclado siguen disponibles como texto accesible en el mando (`aria-describedby`) y en escritorio no cambian.

**Layout**

- **Vertical (móvil, `orientation: portrait`):** barra de la partida, pantalla CRT 4:3 a ancho completo, mando bajo la pantalla. Sin desplazamiento de página a 375×667 y 390×844. El cálculo de `.crt:has(.has-engine)` descuenta el alto del mando.
- **Horizontal (`orientation: landscape` y alto ≤ 500 px):** pantalla CRT en el centro, D-pad a su izquierda y botones A y B a su derecha. Si no cabe, la página puede desplazarse en horizontal; no se exige sin scroll.
- El selector de skin y el aviso del CRT siguen donde están. En vertical, el selector pasa bajo el mando.

**Rotación**

- El reproductor pausa la partida al cambiar la orientación (`orientationchange`, o el cambio de `window.matchMedia("(orientation: portrait)")`), en juegos con motor y sin modal abierto. Al volver, la partida sigue en pausa hasta pulsar REANUDAR, igual que el `blur` de SPEC 09.

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` la guía de Client Components (Next 16).

1. Crear `lib/games/touch-keys.ts` con `pressKey` / `releaseKey`. Verificación: `npx tsc --noEmit` sin errores.
2. Añadir `TouchButton`, `TouchLayout` y `touch` en `lib/games/registry.ts` con la tabla de teclas por juego. Verificación: `npx tsc --noEmit` sin errores.
3. Crear `components/touch-controls.tsx`: botones, Pointer Events con captura, multitoque, repetición y liberación de teclas al desmontar, pausar o perder el foco. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
4. Montar el mando en `components/game-player.tsx` bajo la pantalla CRT, pasándole `paused` y `over` para soltar teclas. Verificación: en una ventana de escritorio no se ve; con emulación táctil (Playwright o DevTools) se ve en los cuatro juegos y no en `gloton`.
5. Con `/frontend-design`, estilar el mando (D-pad, botones A y B y su estado desactivado) con los tokens neón y estados `:active`, y añadir `touch-action: none`, `user-select: none` y `-webkit-touch-callout: none` al mando y al canvas. Verificación: captura en `.playwright-screenshots/` a 375×667 y 844×390.
6. Ajustar `.crt:has(.has-engine)` y el layout vertical/horizontal para que el mando quepa sin desplazar la página en vertical. Verificación: a 375×667 y 390×844 no hay scroll vertical ni elementos fuera del ancho.
7. Retirar el aviso "NECESITAS UN TECLADO" en táctil y cambiar la etiqueta de `/juegos/[id]` a "TECLADO / TÁCTIL" para los juegos con motor. Verificación: ambas cosas, con emulación táctil y sin ella.
8. Pausar al rotar el dispositivo en `components/game-player.tsx`. Verificación: al cambiar de vertical a horizontal con la emulación, la partida queda en pausa.
9. Probar cada juego con emulación táctil de principio a fin: jugar, perder, guardar la puntuación y volver a jugar. Verificación: criterios de aceptación.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores, también con las variables de Supabase vacías.
- [ ] `npx tsc --noEmit` termina sin errores y `npm run lint` no añade errores ni avisos.

**Mando**

- [ ] Con emulación táctil, `rocas`, `caida`, `bloque-buster` y `serpentina` muestran el mismo mando (D-pad y botones A y B) bajo la pantalla, con las flechas y botones activos de la tabla y el resto desactivados (`aria-disabled`, atenuados, sin emitir teclas).
- [ ] En escritorio (con ratón) ningún juego muestra el mando y el reproductor queda igual que antes.
- [ ] La maqueta de `gloton` no muestra mando y conserva su puntaje simulado, las 3 vidas, el modal y el guardado.
- [ ] No hay aviso "NECESITAS UN TECLADO" en táctil para los juegos con motor.
- [ ] `/juegos/[id]` muestra "TECLADO / TÁCTIL" en los cuatro juegos con motor (hoy muestran "TECLADO"); las maquetas conservan "TECLADO / TÁCTIL".

**Juego**

- [ ] `rocas`: la nave gira, avanza y dispara con el mando; mantener ◀ y A (FUEGO) a la vez funciona (multitoque).
- [ ] `caida`: ◀, ▶ y ▼ se repiten al mantenerlos igual que con el teclado; GIRAR rota y SOLTAR deja caer la pieza al instante.
- [ ] `bloque-buster`: la paleta se mueve a izquierda y derecha mientras se mantiene el botón y se detiene al soltarlo.
- [ ] `serpentina`: cada toque de la cruceta gira la serpiente; pedir la dirección contraria no hace nada.
- [ ] Soltar el dedo fuera del botón libera la tecla: la nave, la paleta o la pieza no siguen moviéndose.
- [ ] En pausa o tras terminar la partida, tocar el mando no cambia nada y, al reanudar, no queda ninguna tecla pegada.
- [ ] Al desmontar el reproductor (SALIR) y volver, no quedan teclas pegadas ni dos bucles de repetición.
- [ ] La puntuación se guarda con el mando igual que con el teclado, en los cuatro juegos.

**Presentación**

- [ ] A 375×667 y 390×844 (vertical) no hay scroll vertical ni elementos fuera del ancho: se ven la barra, la pantalla entera y el mando.
- [ ] A 844×390 (horizontal) el mando queda a los lados de la pantalla y se puede jugar.
- [ ] Los botones miden al menos 48×48 px de área táctil y el D-pad y los botones A y B son operables con un pulgar cada uno.
- [ ] Tocar el mando o el canvas no hace zoom, no selecciona texto, no abre menú contextual y no desplaza la página.
- [ ] El zoom de la página con dos dedos fuera del mando sigue funcionando.
- [ ] Cada botón tiene `aria-label` y el mando es accesible por lector de pantalla.
- [ ] La consola no muestra errores ni warnings de React o de hidratación.

**Plataforma**

- [ ] Rotar el dispositivo pausa la partida en los cuatro juegos y no en `gloton`.
- [ ] Tras rotar, la partida sigue en pausa hasta pulsar REANUDAR.
- [ ] `PAUSA`, `P` y `Escape` siguen funcionando igual con teclado.
- [ ] Los juegos siguen funcionando con teclado físico en escritorio sin cambios, incluido `rocas` con su selector de skin.
- [ ] No quedan puntuaciones de prueba en `scores` con prefijo `QA`.

---

## Decisiones

- **Sí:** un único mando (D-pad de 4 flechas + A y B) idéntico en los cuatro juegos, con lo no usado desactivado. El jugador aprende un solo mando y se evita un layout distinto por juego. **No:** disposiciones específicas por juego.
- **Sí:** botones en pantalla. `rocas` necesita giro, impulso y disparo a la vez, y los gestos no lo resuelven.
- **No:** gestos (deslizar, arrastrar la paleta, tocar el canvas). Cada juego necesitaría un mapeo propio y duplicaría las pruebas. Si se quiere, va en una spec aparte.
- **No:** híbrido de gestos y botones. El doble de superficie por poca ganancia.
- **Sí:** eventos de teclado sintéticos. Los cuatro motores y el contrato `GameEngineFactory` no cambian, y el mando se prueba con los mismos `input.ts` que el teclado.
- **No:** una fuente de entrada compartida pasada por el contrato. Tocaría los cuatro motores sin aportar nada hoy.
- **Sí:** repetición en el mando para `caida`. Sus motores esperan la repetición del navegador y los eventos sintéticos no la generan.
- **Sí:** mando solo en táctil, por CSS `(hover: none) and (pointer: coarse)`. Evita desajuste de hidratación y no ensucia la pantalla en escritorio.
- **Sí:** retirar el aviso de teclado en táctil. Con mando ya no es verdad.
- **Sí:** Pointer Events con captura. Un dedo que se sale del botón libera la tecla y el multitoque es independiente.
- **Sí:** liberar todas las teclas al pausar, terminar, perder el foco y desmontar. Una tecla pegada es peor que un toque perdido.
- **Sí:** `touch-action: none` solo en el mando y el canvas. El zoom de la página no se deshabilita, por accesibilidad.
- **Sí:** pausar al rotar. Al cambiar la proporción, el canvas se redimensiona y el jugador no está mirando.
- **No:** vibración háptica ni bloqueo de orientación. No son necesarios para poder jugar.
- **No:** emitir `KeyP` / `Escape` desde el mando. `PAUSA` ya existe en la barra.

---

## Riesgos

| Riesgo                                                                                   | Mitigación                                                                                                 |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `serpentina` pierde la partida a los 2,25 s sin tocar nada (norma de inicio de SPEC 09)  | Aceptado. Comprobar en el móvil que el mando da tiempo de reaccionar.                                      |
| Un `pointerup` perdido deja la tecla "pegada" (nave acelerando sola)                     | Captura de puntero, `pointercancel`, y liberación en pausa, fin, `blur`, `visibilitychange` y desmontaje.  |
| Los eventos sintéticos no los reconoce algún motor por su `isTrusted`                    | Los motores no comprueban `isTrusted`; verificado en la auditoría. Probar los cuatro con emulación táctil. |
| La emulación táctil de DevTools no equivale a un móvil real (multitoque, `touch-action`) | Verificar al menos en un dispositivo real con iOS o Android antes de marcar la spec como Implementada.     |
| iOS Safari ignora parte de `touch-action: none` y puede hacer zoom por doble toque       | `user-select: none` y `-webkit-touch-callout: none`; probar a mano en iOS.                                 |
| El layout horizontal queda apretado en móviles pequeños                                  | No se exige sin scroll en horizontal; el criterio es que se pueda jugar.                                   |
| Cambiar `.crt:has(.has-engine)` rompe el tamaño de la pantalla en escritorio             | Criterios de presentación en 1280×800 y comparación con la captura de antes.                               |
| La repetición de `caida` se siente más rápida o lenta que la del teclado                 | Valores 250 ms / 70 ms como punto de partida; ajustar al probar en el móvil.                               |

---

## Qué **no** está en esta spec

- Gestos (deslizar, arrastrar, tocar el canvas).
- Vibración háptica.
- Giroscopio y gamepad.
- Mando configurable.
- API Fullscreen y bloqueo de orientación.
- Cambios de jugabilidad por ser táctil.
- Sonido.
- Juegos sin motor.
- Cambios en base de datos o autenticación.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
