# SPEC 08 — Juego real: BLOQUE BUSTER (Arkanoid)

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 05, SPEC 06, SPEC 07
> **Fecha:** 2026-11-29
> **Objetivo:** Portar `references/started-games/04-arkanoid/` a TypeScript y hacerlo jugable en `/juegos/bloque-buster/jugar`, integrado con la plataforma.

---

## Por qué existe esta spec

El original se puede ganar. La plataforma solo sabe terminar una partida con "FIN DEL JUEGO".

El original usa sprites, sonidos, ratón y un selector de nivel en la pausa. La plataforma no tiene nada de eso y esta spec no lo añade.

Es el tercer juego real. Fija cómo avisa un motor de que se ha ganado.

---

## Alcance

**Dentro:**

- Port de `game.js` y `levels.js` a `lib/games/bloque-buster/`.
- Física, niveles, velocidades, puntos y vidas idénticos al original.
- Resultado de la partida en `onGameOver`: derrota o victoria.
- Título "¡COMPLETASTE EL JUEGO!" en el modal cuando se gana.
- Bloques, paleta, pelota y explosión dibujados en el canvas con la paleta neón, diseñados con `/frontend-design`.
- Control con las flechas izquierda y derecha.
- Definición `bloque-buster` en `lib/games/registry.ts`.
- Catálogo: reutilizar la entrada `bloque-buster` sin cambios.

**Fuera de alcance (para otras specs):**

- Control con ratón, táctil o gamepad.
- Sonido y control de silencio.
- Carga de imágenes y uso de la hoja de sprites del original.
- Selector de nivel.
- Dirigir la pelota según dónde golpea en la paleta, y cualquier mecánica que no esté en el original.
- Cambiar los textos, el color o la portada de `bloque-buster`.
- Otros juegos.
- Autenticación y protección contra trampas.
- Modificar los ficheros de `references/`.
- Tests automatizados.

---

## Modelo de datos

Cambio del contrato:

```ts
// lib/games/engine.ts
export type GameResult = "lost" | "won";

export interface GameEngineCallbacks {
  onStats: (stats: GameStats) => void;
  onGameOver: (finalScore: number, result?: GameResult) => void; // sin valor: derrota
}
```

`GameStats`, `GameEngine` y `GameEngineFactory` no cambian. Los motores de `rocas` y `caida` no se tocan.

Estado del juego, separado del dibujo:

```ts
// lib/games/bloque-buster/state.ts
export interface GameState {
  paddleX: number;
  ball: { x: number; y: number; vx: number; vy: number };
  blocks: Block[]; // { x, y, color, alive }
  explosions: Explosion[]; // { x, y, color, elapsed }
  score: number;
  lives: number;
  level: number; // 1 a 5
  outcome: "playing" | GameResult;
}
export function createState(): GameState;
export function step(
  state: GameState,
  dt: number, // segundos
  isDown: (code: string) => boolean,
): void;
```

Definición en el registro:

| Id              | `initialStats`                     | `controls`                                             |
| --------------- | ---------------------------------- | ------------------------------------------------------ |
| `bloque-buster` | `{ score: 0, lives: 3, level: 1 }` | "Mueve la paleta con las flechas izquierda y derecha." |

El catálogo no cambia y esta spec no tiene migraciones. Las puntuaciones usan la tabla `scores` existente. El 2026-11-29 no había ninguna fila con `game_id` `bloque-buster`.

Ficheros:

| Fichero                              | Contenido                                               |
| ------------------------------------ | ------------------------------------------------------- |
| `lib/games/engine.ts`                | `GameResult` y segundo argumento de `onGameOver`        |
| `lib/games/bloque-buster/levels.ts`  | Los 5 niveles de `levels.js`                            |
| `lib/games/bloque-buster/state.ts`   | Constantes, estado, carga de nivel, colisiones y reglas |
| `lib/games/bloque-buster/input.ts`   | Flechas mantenidas                                      |
| `lib/games/bloque-buster/palette.ts` | Colores y brillo                                        |
| `lib/games/bloque-buster/engine.ts`  | `createBloqueBusterEngine`: bucle, dibujo y callbacks   |
| `lib/games/registry.ts`              | Definición `bloque-buster`                              |
| `components/game-canvas.tsx`         | Reenvía el resultado de `onGameOver`                    |
| `components/game-player.tsx`         | Título del modal según el resultado                     |
| `app/globals.css`                    | Ajuste del título largo del modal                       |

Convenciones:

**Medidas, tomadas de `game.js`**

- El espacio de juego coincide con el del original: 800×600.
- La paleta mide 81×14, está en y=560 y se mueve a 400 unidades por segundo sin salir del espacio. El `CLAUDE.md` del juego dice 162 de ancho, pero manda el código.
- La pelota mide 16×16.
- Hay una rejilla de 10×6 bloques de 64×24, con origen en (80, 80).
- La velocidad base de la pelota es (200, −300), multiplicada por 1.00, 1.10, 1.21, 1.33 y 1.46 en los niveles 1 a 5.
- Los niveles 1 a 5 tienen 60, 40, 30, 39 y 39 bloques.

**Reglas**

- Cada frame se aplica en este orden: paleta, movimiento de la pelota, paredes, paleta contra pelota, bloques, explosiones y pelota perdida.
- Con las dos flechas pulsadas se aplica primero la izquierda y después la derecha.
- La pelota rebota en los lados y arriba.
- El rebote en la paleta solo invierte la velocidad vertical. Ocurre si la pelota baja, solapa en horizontal y su borde inferior está entre y=560 e y=582.
- Se rompe como mucho un bloque por frame, el primero que solape en el orden de `levels.js`. Suma 10 puntos e invierte la velocidad vertical.
- Al romper el último bloque de los niveles 1 a 4 se carga el siguiente. La paleta no se mueve, la pelota sale de ella y las explosiones se borran.
- Al romper el último bloque del nivel 5 la partida se gana. La puntuación es entonces 2080.
- La pelota se pierde cuando su borde superior pasa de y=600. Quita una vida y sale de nuevo desde la paleta sin pulsar nada.
- Al perder la tercera vida la partida termina en derrota.
- La explosión dura 150 ms y avanza en 4 fotogramas.

**Motor y plataforma**

- El bucle limita `dt` a 50 ms. El primer frame y el primero tras reanudar usan `dt` 0.
- La partida empieza con la paleta centrada y la pelota saliendo de ella hacia arriba y a la derecha.
- `onStats` se llama al empezar y cuando cambia `score`, `lives` o `level`.
- Al terminar se llama primero a `onStats` con los valores finales y después a `onGameOver` con el resultado, una sola vez.
- Al terminar se detiene el bucle y queda el último fotograma, con las explosiones quietas. `resume` no reinicia el bucle y un cambio de tamaño lo redibuja.
- El botón FIN muestra el modal de derrota.
- Se eliminan los textos del canvas, los overlays de fin, victoria y pausa, el selector de nivel, el ratón, los sonidos, la hoja de sprites y la tecla `P`.

Controles:

| Tecla   | Acción          | ¿Se repite al mantenerla?          |
| ------- | --------------- | ---------------------------------- |
| `←` `→` | Mover la paleta | Actúa mientras se mantiene pulsada |

El motor lee las teclas por `event.code`, solo con la partida en curso y sin pausa. Llama a `preventDefault` en las flechas y Espacio para que la página no se desplace. Ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`. Las teclas mantenidas se vacían al perder el foco la ventana.

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Client Components y de `cacheComponents` (Next 16).

1. Añadir `GameResult` en `lib/games/engine.ts`, reenviarlo en `components/game-canvas.tsx` y cambiar el título del modal en `components/game-player.tsx`. "JUGAR DE NUEVO" y salir de la ruta borran el resultado. Verificación: `rocas`, `caida` y una maqueta terminan con "FIN DEL JUEGO".
2. Crear `levels.ts` y `palette.ts`, esta con un color plano por cada nombre de bloque, y en `state.ts` las constantes, los tipos, `createState` y la carga de nivel. Verificación: `npx tsc --noEmit` sin errores.
3. Crear `input.ts` con las flechas mantenidas y `destroy` idempotente. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
4. Añadir `step` a `state.ts` con las reglas en el orden indicado. Verificación: `npx tsc --noEmit` sin errores.
5. Crear `engine.ts` con el dibujo, el ajuste de resolución, el bucle, los callbacks, `pause`, `resume` y `destroy`. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
6. Comparar `state.ts` con el original fuera del repositorio, con las mismas entradas y los mismos `dt` de 50 ms como máximo. Se comparan en cada frame paleta, pelota, bloques vivos, explosiones, puntos, vidas, nivel y resultado. Un jugador automático sigue la pelota. Si no alcanza los niveles altos o la victoria, ambos parten del mismo estado preparado. Verificación: no hay diferencias.
7. Añadir la definición `bloque-buster` en `lib/games/registry.ts`. Verificación: se juega en `/juegos/bloque-buster/jugar`.
8. Con `/frontend-design`, dibujar bloques, paleta, pelota y explosión con la paleta neón y brillo suave, y ajustar el título de victoria en `app/globals.css`. La caja de colisión no cambia. Verificación: captura en `.playwright-screenshots/` y modal de victoria sin desbordar a 375 px.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores, también con las variables de Supabase vacías.
- [ ] `npx tsc --noEmit` termina sin errores y `npm run lint` no añade errores ni avisos.

**Juego**

- [ ] Al entrar, la partida empieza sola con 60 bloques, la pelota saliendo de la paleta centrada, 0 puntos, 3 vidas y nivel 01.
- [ ] `←` y `→` mueven la paleta mientras se mantienen y no la sacan del espacio.
- [ ] Mover el ratón sobre el juego no mueve la paleta.
- [ ] La pelota rebota en los lados, arriba y en la paleta.
- [ ] El rebote en la paleta no cambia la dirección horizontal.
- [ ] Cada bloque roto suma 10 puntos, rebota la pelota y muestra la explosión.
- [ ] En un frame se rompe como mucho un bloque.
- [ ] Los niveles 1 a 5 tienen los patrones y las cantidades de `levels.js`.
- [ ] La velocidad de la pelota aumenta en cada nivel con los factores indicados.
- [ ] Perder la pelota quita una vida y la pelota vuelve a salir de la paleta.
- [ ] Al romper el último bloque del nivel 5 la puntuación es 2080.
- [ ] No suena nada.
- [ ] La comparación con el original no muestra diferencias.

**Plataforma**

- [ ] La barra muestra Jugador, Puntuación, Vidas y Nivel, y el canvas no repite esos valores.
- [ ] El puntaje solo cambia al romper bloques.
- [ ] Al perder la tercera vida se abre "FIN DEL JUEGO" con la puntuación de la partida y la barra muestra "—" en vidas.
- [ ] Al ganar se abre el modal con "¡COMPLETASTE EL JUEGO!" y la puntuación 2080.
- [ ] El botón FIN congela el juego y abre el modal con "FIN DEL JUEGO" y la puntuación del momento.
- [ ] El canvas no muestra textos y ninguna tecla reinicia la partida.
- [ ] "GUARDAR PUNTUACIÓN" crea una fila en `scores` con `game_id` `bloque-buster` y los puntos de la partida, tanto al perder como al ganar.
- [ ] La marca aparece en el salón, el detalle, la biblioteca y la home sin recargar.
- [ ] "JUGAR DE NUEVO" inicia una partida limpia en el nivel 1 y el modal siguiente ya no dice que se ha ganado.
- [ ] PAUSA, `P` y `Escape` congelan y reanudan, y ocultar la pestaña pausa. La pausa no ofrece elegir nivel.
- [ ] Al reanudar, la pelota no salta.
- [ ] Las flechas y Espacio no desplazan la página al jugar y funcionan normal fuera.
- [ ] En el campo de iniciales se puede escribir cualquier letra, incluida la P, y espacios.
- [ ] Tras salir y volver tres veces hay partida nueva, un solo bucle y la misma velocidad.
- [ ] No quedan en `scores` puntuaciones de prueba con prefijo `QA`.

**Presentación y resto de la app**

- [ ] El canvas llena la pantalla a 375, 768 y 1280 px, sin elementos fuera del ancho.
- [ ] A 1280×800, sin desplazar la página, se ven la barra de la partida y la pantalla entera.
- [ ] Los siete colores de bloque se distinguen entre sí.
- [ ] El título de victoria cabe en el modal a 375 px.
- [ ] `/juegos/bloque-buster` muestra la etiqueta "TECLADO".
- [ ] Al emular un dispositivo táctil se ve "Mueve la paleta con las flechas izquierda y derecha."
- [ ] `rocas` y `caida` funcionan como antes, y también la maqueta de `serpentina`.
- [ ] La consola no muestra errores ni warnings de React o de hidratación.

---

## Decisiones

- **Sí:** reutilizar la entrada `bloque-buster`. Es el juego de romper bloques y las URL no cambian.
- **No:** crear una entrada `arkanoid`. Habría un duplicado.
- **Sí:** textos, color y portada sin cambios. No prometen nada que falte.
- **Sí:** solo teclado. **No:** ratón ni táctil, aunque el original admite ratón.
- **Sí:** dibujo neón en el canvas. **No:** hoja de sprites. Así no hay carga de ficheros ni dudas de licencia.
- **No:** sonido. El original lo tiene, pero los ficheros no indican autor y la plataforma no tiene control de sonido.
- **No:** selector de nivel. Permitía repetir niveles y puntuar sin límite.
- **Sí:** modal de victoria mediante `onGameOver`. Servirá a otros juegos con final.
- **No:** repetir los niveles tras el quinto. Cambia la jugabilidad.
- **Sí:** segundo argumento opcional. `rocas` y `caida` no cambian.
- **Sí:** estado separado del dibujo. Permite comparar con el original sin depender de cómo se pinta.
- **Sí:** bloquear también Espacio y las flechas verticales, aunque no hacen nada, para que la página no se mueva al jugar.
- **Sí:** el último fotograma conserva las explosiones quietas, como el original.
- **Sí:** el rebote en la paleta se mantiene sin control de ángulo.

Esta spec sustituye de SPEC 01, solo para `bloque-buster`, el puntaje simulado y la arena decorativa. Sustituye los criterios de SPEC 07 que usaban `bloque-buster` como ejemplo de maqueta.

---

## Riesgos

| Riesgo                                                                                            | Mitigación                                                                                |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| El jugador no puede apuntar y la pelota repite una trayectoria que no alcanza los últimos bloques | Aceptado, es el original. Medirlo en la comparación y avisar si impide ganar.             |
| La victoria es difícil de alcanzar al probar en el navegador                                      | Usar un jugador automático o una copia temporal que arranque en el último bloque.         |
| El resultado de victoria queda guardado al volver a la ruta                                       | Borrarlo al reiniciar y al ocultar la ruta. Criterio específico.                          |
| La pelota atraviesa la paleta con frames largos                                                   | `dt` limitado a 50 ms; en el nivel 5 avanza menos de 22 unidades, el margen de la paleta. |
| El título de victoria desborda el modal                                                           | Ajustar su tamaño y revisarlo a 375 px.                                                   |
| La maqueta de `main` guarda marcas simuladas de `bloque-buster` antes de fusionar                 | Contar sus filas al terminar. Borrarlas solo con confirmación explícita.                  |

---

## Qué **no** está en esta spec

- Ratón, táctil o gamepad.
- Sonido.
- Sprites e imágenes.
- Selector de nivel y mecánicas nuevas.
- Cambios en el catálogo o en la base de datos.
- Otros juegos.
- Autenticación y protección contra trampas.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
