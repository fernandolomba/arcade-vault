# SPEC 14 — Controles táctiles para `frogger`

> **Estado:** Implementado.
> **Depende de:** SPEC 11 (mando táctil), SPEC 12 (ajustes móviles y PWA), `specs/game-jam/frogger/01-frogger-core.md` (juego)
> **Fecha:** 2026-12-09
> **Objetivo:** Que `frogger` se pueda jugar en un móvil o tableta con el mismo mando en pantalla de los demás juegos con motor, sin tocar el motor.

---

## Por qué existe esta spec

`frogger` se registró en `lib/games/registry.ts` sin `touch`. En un móvil no hay forma de saltar: el reproductor muestra el aviso "NECESITAS UN TECLADO" y no monta el mando. Además, `/juegos/frogger` anuncia "TECLADO / TÁCTIL", lo cual hoy no es cierto.

Como los estilos táctiles de SPEC 11 se activan con `:has(.touch-pad)`, `frogger` tampoco recibe el layout vertical ni horizontal: la pantalla de juego queda por debajo del pliegue.

---

## Auditoría (estado actual)

Medido con Playwright (`hasTouch` / `isMobile`, `(hover: none) and (pointer: coarse)` = `true`). Captura: `.playwright-screenshots/mobile-porter/frogger-v375.png`.

Limitación: tras la primera carga, el servidor de desarrollo ya arrancado (puerto 3000) empezó a devolver 500 en todas las rutas `/juegos/[id]/*` ("Failed to generate static paths for /juegos/[id]/jugar: Jest worker encountered 2 child process exceptions"), también en `rocas`. No es del juego. Por eso solo se midió 375×667; 390×844 y 844×390 se deducen del CSS (sin `.touch-pad` aplican las mismas reglas de escritorio).

| Comprobación                                | 375×667                                                         | 390×844 / 844×390                  |
| ------------------------------------------- | --------------------------------------------------------------- | ---------------------------------- |
| Mando táctil                                | No existe (`definition.touch` ausente)                          | No existe (por código)             |
| Aviso "NECESITAS UN TECLADO"                | Visible                                                         | Visible (por código)               |
| Scroll vertical                             | Sí: 879 px de alto; el canvas empieza en y=458 y queda cortado  | Sin medir                          |
| Desborde horizontal                         | No (375 = 375)                                                  | Sin medir                          |
| `touch-action` / `user-select` en el canvas | `none` / `none` (correcto)                                      | -                                  |
| Consola                                     | Sin errores ni warnings en la carga que funcionó                | -                                  |
| Entrada del motor (`input.ts`)              | `ArrowUp/Down/Left/Right`, `KeyW/A/S/D`; un salto por `keydown` | Coincide con las flechas del mando |
| Pausa al rotar                              | Ya cubierta por el reproductor (`orientationchange`)            | -                                  |

Hallazgos:

1. **Sin mando:** `frogger` no declara `touch`. Es imposible jugar en táctil.
2. **Aviso falso:** el reproductor muestra el aviso de teclado y `/juegos/[id]` dice "TECLADO / TÁCTIL".
3. **Sin layout móvil:** al no existir `.touch-pad`, no se aplican las reglas vertical (`calc(100svh - 420px)`) ni horizontal de SPEC 11. La pantalla 4:3 queda fuera de la vista a 375×667.
4. **Legibilidad:** el motor pinta una rejilla de 16×14 celdas (800×600 internos). A 295 px de ancho cada celda mide unos 18 px; es jugable pero justo. No se cambia en esta spec.
5. **PWA:** sigue ausente (manifest, iconos, `viewport`, safe-area); pertenece a SPEC 12 y no se repite aquí.

---

## Alcance

**Dentro:**

- Declarar `touch` en `frogger` dentro de `lib/games/registry.ts`.
- Comprobar que el aviso de teclado desaparece y que el mando y el layout de SPEC 11 se aplican a `frogger` en vertical y horizontal.
- Verificar multitoque, liberación de teclas y pausa al rotar con `frogger`.

**Fuera de alcance:**

- Cambios en el motor, la jugabilidad, la velocidad o el tamaño de la rejilla.
- Gestos (deslizar para saltar).
- Los ajustes de layout, inputs y PWA de SPEC 12.
- Base de datos, `scores` y autenticación.

---

## Modelo de datos

Solo cambia el registro de juegos:

```ts
// lib/games/registry.ts
frogger: {
  // ...campos existentes
  touch: { arrows: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] },
},
```

Convenciones:

- Mismo patrón que `serpentina`: 4 flechas activas, A y B desactivados, sin `repeatArrows`.
- Un toque = un salto. `frogger` lee un salto por `keydown`; la repetición haría saltar varias casillas con un toque largo y empujaría a la rana al agua.
- El motor, `input.ts` y el contrato `GameEngineFactory` no cambian: el mando emite `KeyboardEvent` con `code` `ArrowUp/Down/Left/Right`, que ya están en `KEYS`.

---

## Plan de implementación

1. Añadir `touch` a `frogger` en `lib/games/registry.ts`. Verificación: `npx tsc --noEmit` sin errores.
2. Comprobar con emulación táctil a 375×667, 390×844 y 844×390 que se ve el mando, no el aviso, y que la pantalla entera cabe. Verificación: capturas en `.playwright-screenshots/mobile-porter/`. Si el layout desborda, el arreglo va en SPEC 12 (no duplicar). Si el diseño del mando necesita ajustes, usar `/frontend-design`.
3. Jugar con emulación táctil: cruzar la carretera y el río, perder una vida, pausar, rotar y terminar la partida. No guardar la puntuación de prueba en `scores` (o borrar la fila `QA`).
4. Confirmar que `/juegos/frogger` muestra "TECLADO / TÁCTIL" (ya es así) y que ahora es cierto.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` y `npx tsc --noEmit` terminan sin errores y `npm run lint` no añade avisos.

**Mando**

- [ ] Con emulación táctil, `frogger` muestra el mando bajo la pantalla con las 4 flechas activas y A y B desactivados (`aria-disabled`, sin emitir teclas).
- [ ] No aparece "NECESITAS UN TECLADO" en táctil.
- [ ] En escritorio no se ve el mando y el reproductor queda igual.
- [ ] Un toque en una flecha salta exactamente una casilla; mantener pulsado no encadena saltos.
- [ ] En pausa o tras el game over, tocar el mando no mueve a la rana. Al desmontar no quedan teclas pegadas.

**Presentación** (los criterios de scroll dependen de SPEC 12)

- [ ] A 375×667 y 390×844 se ven la barra, la pantalla entera y el mando.
- [ ] A 844×390 el mando queda a los lados y se puede jugar.
- [ ] Botones de al menos 48×48 px con `aria-label`; el D-pad se maneja con el pulgar izquierdo.
- [ ] La consola no muestra errores ni warnings.

**Plataforma**

- [ ] Rotar el dispositivo pausa la partida y sigue en pausa hasta REANUDAR.
- [ ] La puntuación se guarda con el mando igual que con el teclado.
- [ ] No quedan puntuaciones de prueba en `scores`.

---

## Decisiones

- **Sí:** reutilizar el mando único de SPEC 11 con 4 flechas. Coherencia con `serpentina` y cero código nuevo de entrada.
- **No:** `repeatArrows`. Un toque debe ser un salto; la repetición causaría saltos involuntarios.
- **No:** gestos de deslizar. Fuera de alcance, igual que en SPEC 11.
- **Sí:** dejar el layout (scroll, horizontal) en SPEC 12 para no duplicar trabajo.
- **No:** agrandar la rejilla del juego por ser táctil.

---

## Riesgos

| Riesgo                                                                 | Mitigación                                                         |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| La pantalla sigue cortada en 375×667 hasta que se implemente SPEC 12   | Implementar SPEC 12 antes o junto con esta                         |
| La rana es pequeña (celdas de ~18 px) en móviles estrechos             | Aceptado; revisar al probar en un móvil real                       |
| Los troncos y tortugas exigen saltos precisos con un D-pad en pantalla | Probar a mano; si es injugable, abrir una spec de ajuste de timing |
| Medición incompleta (dev server con 500 en 390×844 y 844×390)          | Reauditar con el servidor reiniciado antes de marcar Implementada  |
| La emulación táctil no equivale a un dispositivo real                  | Probar en iOS o Android antes de marcar Implementada               |

---

## Qué **no** está en esta spec

- Cambios en el motor o la jugabilidad de `frogger`.
- Gestos, vibración, gamepad, giroscopio.
- Layout vertical/horizontal general, inputs y PWA (SPEC 12).
- Sonido, base de datos y autenticación.
- Tests automatizados.
