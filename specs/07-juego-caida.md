# SPEC 07 — Juego real: CAÍDA (Tetris)

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 05, SPEC 06
> **Fecha:** 2026-11-29
> **Objetivo:** Portar `references/started-games/03-tetris/` a TypeScript y hacerlo jugable en `/juegos/caida/jugar`, integrado con la plataforma.

---

## Por qué existe esta spec

El original no tiene vidas y cuenta líneas. La barra actual exige vidas y no sabe mostrar líneas.

El aviso de teclado y los valores iniciales del reproductor están fijos para Rocas.

El original actúa con cada pulsación y depende de la repetición de tecla del navegador. La entrada de Rocas no sirve.

El tablero es vertical y ocupa todo el alto del canvas. La pantalla actual no cabe entera en una ventana de 1280×800.

Es el segundo juego real. Fija cómo declara cada juego sus contadores y su texto de controles.

---

## Alcance

**Dentro:**

- Port de `references/started-games/03-tetris/game.js` a `lib/games/caida/`.
- Jugabilidad idéntica al original, incluida la pieza "tuerca", la pieza fantasma, la vista de la siguiente pieza, los desplazamientos al rotar y la repetición de teclas.
- `lives` pasa a ser opcional en `GameStats` y se añade `lines` opcional.
- La barra muestra solo los contadores que declara cada juego.
- El registro declara por juego el motor, los valores iniciales y el texto de controles.
- La pantalla de los juegos con motor se ajusta al alto de la ventana.
- Puntuación topada en `MAX_SCORE`.
- Registro del motor `caida` en `lib/games/registry.ts`.
- Catálogo: reutilizar la entrada `caida` sin cambios.
- Paleta neón del tema para las 8 piezas, diseñada con `/frontend-design`.

**Fuera de alcance (para otras specs):**

- Sonido.
- Controles táctiles, ratón o gamepad.
- Reserva de pieza, bolsa de piezas, retardo de fijado, giro antihorario y cola de varias piezas.
- Tema claro y su selector.
- Cambiar los textos, el color o la portada de `caida`.
- Subir el límite de puntuación de la base de datos.
- Otros juegos.
- Autenticación y protección contra trampas.
- Modificar los ficheros de `references/`.
- Tests automatizados.

---

## Modelo de datos

Cambios del contrato y del registro:

```ts
// lib/games/engine.ts
export interface GameStats {
  score: number;
  level: number;
  lives?: number; // ausente: la barra no muestra "Vidas"
  lines?: number; // ausente: la barra no muestra "Líneas"
}

// lib/games/registry.ts
export interface GameDefinition {
  createEngine: GameEngineFactory;
  initialStats: GameStats;
  controls: string; // texto del aviso de teclado
}
export function getGameDefinition(gameId: string): GameDefinition | undefined;
```

`GameEngine`, `GameEngineCallbacks` y `GameEngineFactory` no cambian. `getGameDefinition` sustituye a `getEngine`.

| Id      | `initialStats`                     | `controls`                                                                                                                          |
| ------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `rocas` | `{ score: 0, lives: 3, level: 1 }` | "Gira con las flechas izquierda y derecha, avanza con la flecha arriba y dispara con Espacio."                                      |
| `caida` | `{ score: 0, lines: 0, level: 1 }` | "Mueve con las flechas izquierda y derecha, gira con la flecha arriba o X, baja con la flecha abajo y suelta la pieza con Espacio." |

El catálogo no cambia y esta spec no tiene migraciones. Las puntuaciones usan la tabla `scores` existente. El 2026-11-29 no había ninguna fila con `game_id` `caida`.

Ficheros:

| Fichero                      | Contenido                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `lib/games/engine.ts`        | `lives` opcional y `lines` opcional                                                             |
| `lib/games/registry.ts`      | `GameDefinition` y las entradas `rocas` y `caida`                                               |
| `lib/games/caida/board.ts`   | Constantes, piezas, tablero, colisión, rotación, fijado, limpieza de líneas y posición fantasma |
| `lib/games/caida/input.ts`   | Listener que entrega cada `keydown` del juego, también los repetidos                            |
| `lib/games/caida/palette.ts` | Colores y brillo                                                                                |
| `lib/games/caida/engine.ts`  | `createCaidaEngine`: estado, reglas, bucle y dibujo                                             |
| `components/game-player.tsx` | Barra, valores iniciales y aviso según la definición del juego                                  |
| `app/juegos/[id]/page.tsx`   | Usa `getGameDefinition` para la etiqueta de controles                                           |
| `app/globals.css`            | Contador de líneas y límite de tamaño de la pantalla                                            |

Convenciones:

**Espacio de 800×600**

- El tablero ocupa de x=250 a x=550 y de y=0 a y=600.
- La vista de la siguiente pieza es un cuadro de 120×120 con origen en (570, 40).
- Sobre ese cuadro se dibuja el rótulo "SIGUIENTE".
- La pieza se centra en la vista con los desplazamientos de `drawNext`.

**Reglas, tomadas de `game.js`**

- Se copian sin cambios `COLS` 10, `ROWS` 20, `BLOCK` 30, `PIECES`, `LINE_SCORES` `[0, 100, 300, 500, 800]` y los desplazamientos de rotación `[0, -1, 1, -2, 2]`.
- `randomPiece` elige entre 8 tipos con `Math.random`. El tipo 8 es la tuerca, un cuadrado de 3×3 con el centro vacío.
- Una pieza nueva aparece en la fila 0 y en la columna `floor(10 / 2) - floor(ancho / 2)`.
- Al empezar se llama a `randomPiece` dos veces, para la pieza actual y la siguiente.
- Una limpieza suma `LINE_SCORES[n]` por el nivel anterior a esa limpieza.
- El nivel es `floor(líneas / 10) + 1`.
- El intervalo de caída empieza en 1000 ms y tras cada limpieza vale `max(100, 1000 - (level - 1) * 90)`.
- Al alcanzar el intervalo, el acumulador de caída vuelve a 0 y el sobrante se descarta.
- Mover, rotar, bajar y soltar no reinician el acumulador de caída.
- Cada suma de puntos se limita a `MAX_SCORE` de `lib/scores.ts`.

**Dibujo**

- El orden es fondo, rejilla, tablero, fantasma, pieza actual y vista siguiente.
- Cada celda deja 1 px de margen y lleva una franja superior de 4 px en `rgba(255,255,255,0.12)`.
- La pieza fantasma se dibuja con opacidad 0,2.
- Los colores de rejilla y fondo van en `palette.ts`. El original los lee de CSS.

**Motor y plataforma**

- El bucle limita `dt` a 50 ms. El primer frame y el primero tras reanudar usan `dt` 0.
- La pausa conserva el acumulador de caída.
- Cada pulsación se aplica al recibirla y se ve en el siguiente frame.
- `onStats` se llama al empezar y cuando cambia `score`, `lines` o `level`, también desde una pulsación.
- La partida termina solo cuando una pieza nueva choca al aparecer.
- Puede terminar por la caída automática o por una pulsación de ↓ o Espacio.
- En ambos casos se llama primero a `onStats` con los valores finales y después a `onGameOver`, una sola vez.
- El orden importa porque el reproductor toma la puntuación de `onStats` e ignora el argumento de `onGameOver`.
- Al terminar se detiene el bucle y se dibuja el tablero fijado y la siguiente pieza, sin pieza actual ni fantasma.
- Tras el final, `resume` no reinicia el bucle y un cambio de tamaño redibuja ese fotograma.
- Se eliminan el HUD, la lista de controles, los dos overlays, el botón "Reiniciar", la tecla `P`, el selector de tema y `localStorage`.

Controles:

| Tecla     | Acción                                                           | ¿Se repite al mantenerla? |
| --------- | ---------------------------------------------------------------- | ------------------------- |
| `←` `→`   | Mover una columna                                                | Sí                        |
| `↑` o `X` | Rotar en sentido horario                                         | Sí                        |
| `↓`       | Bajar una fila y sumar 1 punto, o fijar si no se puede bajar     | Sí                        |
| `Espacio` | Soltar hasta el fondo, sumar 2 puntos por fila recorrida y fijar | Sí                        |

El motor lee las teclas por `event.code`, solo con la partida en curso y sin pausa, y llama a `preventDefault`. Ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`. `P` y `Escape` son de la plataforma.

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Client Components y de `cacheComponents`, incluida la conservación del estado de rutas ocultas (Next 16).

1. En `lib/games/engine.ts`, hacer `lives` opcional y añadir `lines`. Adaptar la barra de `components/game-player.tsx` y diseñar el contador de líneas con `/frontend-design`. Verificación: Rocas y la maqueta muestran la misma barra que antes.
2. Cambiar `lib/games/registry.ts` a `getGameDefinition` y usarlo en el reproductor y el detalle para el motor, los valores iniciales y el aviso. Verificación: Rocas se juega igual y muestra el mismo aviso.
3. Crear `lib/games/caida/palette.ts` con los colores originales y `lib/games/caida/board.ts` con constantes, piezas y funciones del tablero. Verificación: `npx tsc --noEmit` sin errores.
4. Crear `lib/games/caida/input.ts` con las seis teclas, `preventDefault` solo en partida activa y `destroy` idempotente. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
5. Crear `lib/games/caida/engine.ts` con el estado y las reglas: aparición, movimiento, rotación, bajada, fijado, puntos, niveles y final. Verificación: `npx tsc --noEmit` sin errores.
6. Añadir al motor el dibujo, el ajuste de resolución, el bucle, los callbacks, `pause`, `resume` y `destroy`. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
7. Comparar el port con el original fuera del repositorio, con la paleta original, la misma semilla y las mismas entradas. Los frames avanzan 50 ms como máximo y en el original `performance.now` devuelve al empezar la marca del primer frame. Se comparan en cada frame tablero, pieza actual, siguiente, puntos, líneas, nivel y celdas dibujadas respecto al origen de cada zona. El fotograma final se excluye del dibujo. Verificación: no hay diferencias hasta el final de la partida.
8. Registrar `caida` en `lib/games/registry.ts`. Verificación: se juega en `/juegos/caida/jugar` y el modal muestra la puntuación final.
9. Con `/frontend-design`, aplicar en `palette.ts` la paleta neón con brillo suave y estilizar el rótulo "SIGUIENTE". Las capas del CRT quedan por encima. Verificación: las 8 piezas se distinguen y hay captura en `.playwright-screenshots/`.
10. En `app/globals.css`, limitar el ancho de la pantalla de los juegos con motor según el alto de la ventana. Verificación: a 1280×800, sin desplazar la página, se ven la barra de la partida y la pantalla entera en `caida` y en `rocas`.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores, también con las variables de Supabase vacías.
- [ ] `npx tsc --noEmit` termina sin errores y `npm run lint` no añade errores ni avisos.

**Juego**

- [ ] Al entrar, la partida empieza sola con el tablero vacío, una pieza cayendo, la siguiente visible, 0 puntos, 0 líneas y nivel 01.
- [ ] Aparecen las 8 piezas, incluida la tuerca de 3×3 con el centro vacío.
- [ ] `←` y `→` mueven una columna y no atraviesan paredes ni bloques.
- [ ] `↑` y `X` rotan en sentido horario.
- [ ] Una rotación que choca prueba los desplazamientos 0, -1, +1, -2 y +2 columnas, y si todos chocan la pieza no cambia.
- [ ] `↓` baja una fila y suma 1 punto.
- [ ] `↓` con la pieza apoyada la fija al instante sin sumar puntos.
- [ ] `Espacio` lleva la pieza al fondo, suma 2 puntos por fila recorrida y la fija.
- [ ] Mantener pulsada cualquier tecla del juego repite su acción.
- [ ] La pieza fantasma marca dónde caerá la pieza actual.
- [ ] Limpiar 1, 2, 3 o 4 líneas suma 100, 300, 500 u 800 por el nivel anterior a la limpieza.
- [ ] El nivel sube cada 10 líneas.
- [ ] La caída tarda 1000 ms por fila en el nivel 1, 190 ms en el nivel 10 y 100 ms desde el nivel 11.
- [ ] La caída automática no suma puntos.
- [ ] Una pieza apoyada se fija en la siguiente caída automática, aunque se haya movido o rotado.
- [ ] La puntuación nunca pasa de 10.000.000.
- [ ] La comparación con el original, con la misma semilla y entradas, no muestra diferencias.

**Plataforma**

- [ ] La barra muestra Jugador, Puntuación, Líneas y Nivel, sin Vidas, y el canvas no repite esos valores.
- [ ] El puntaje solo cambia por `↓`, `Espacio` o al limpiar líneas.
- [ ] Si una pieza nueva choca tras la caída automática, se abre "FIN DEL JUEGO" con la puntuación de la partida.
- [ ] Si choca tras pulsar `Espacio`, el modal incluye los puntos de esa última caída.
- [ ] Con el modal abierto el tablero no cambia, no hay texto "GAME OVER" y ninguna tecla reinicia la partida.
- [ ] FIN congela el juego y abre el modal con la puntuación del momento.
- [ ] "GUARDAR PUNTUACIÓN" crea una fila en `scores` con `game_id` `caida` y los puntos de la partida.
- [ ] La marca aparece en el salón, el detalle, la biblioteca y la home sin recargar.
- [ ] "JUGAR DE NUEVO" inicia una partida limpia con 0 puntos, 0 líneas y nivel 01.
- [ ] PAUSA, `P` y `Escape` congelan y reanudan, y ocultar la pestaña pausa.
- [ ] En pausa ninguna tecla del juego mueve la pieza.
- [ ] Al reanudar, la pieza no avanza de golpe.
- [ ] Tras pulsar REANUDAR, `Espacio` suelta la pieza y no vuelve a pausar.
- [ ] Las teclas del juego no desplazan la página al jugar y funcionan normal fuera.
- [ ] En el campo de iniciales se puede escribir cualquier letra, incluidas P y X, y espacios.
- [ ] Tras salir y volver tres veces hay partida nueva, un solo bucle y una sola acción por pulsación.
- [ ] No quedan en `scores` puntuaciones de prueba con prefijo `QA`.

**Presentación y resto de la app**

- [ ] El canvas llena la pantalla a 375, 768 y 1280 px, con el tablero centrado y sin elementos fuera del ancho.
- [ ] A 1280×800, sin desplazar la página, se ven la barra de la partida y la pantalla entera.
- [ ] `/juegos/caida` muestra la etiqueta "TECLADO".
- [ ] Al emular un dispositivo táctil, `caida` y `rocas` muestran cada uno su texto de controles.
- [ ] Rocas muestra Vidas y Nivel y se juega como antes.
- [ ] La maqueta de `bloque-buster` conserva el puntaje simulado, las 3 vidas, el nivel, la pausa, el modal y el guardado.
- [ ] `/juegos/bloque-buster` sigue mostrando "TECLADO / TÁCTIL".
- [ ] La consola no muestra errores ni warnings de React o de hidratación.

---

## Decisiones

- **Sí:** reutilizar la entrada `caida`. Es el juego de piezas que caen y las URL no cambian.
- **No:** crear una entrada `tetris`. Habría un duplicado.
- **Sí:** textos, color y portada sin cambios. **No:** migración para mencionar la tuerca.
- **Sí:** `lives` y `lines` opcionales. **No:** contadores genéricos, porque ningún otro caso los pide todavía.
- **No:** dibujar las líneas en el canvas. Los contadores van en la barra.
- **Sí:** valores iniciales y texto de controles en el registro. **No:** columnas en `games`, porque dependen del código del motor.
- **Sí:** tablero centrado y siguiente pieza a la derecha. El tablero usa todo el alto sin cambiar sus constantes.
- **Sí:** ajustar la pantalla al alto de la ventana en todos los juegos con motor. En ventanas bajas Rocas se verá más pequeño.
- **No:** dejar que el jugador desplace la página.
- **Sí:** topar la puntuación en 10.000.000. Solo se alcanzaría con unas mil líneas o más.
- **No:** subir el límite en la base de datos para un caso extremo.
- **Sí:** conservar la repetición de todas las teclas, también `Espacio`. La jugabilidad es la del original.
- **Sí:** 8 piezas con la misma probabilidad. El `README.md` del juego cita 7, pero manda el código.
- **Sí:** ignorar las teclas con `Ctrl`, `Meta` o `Alt`, para no bloquear los atajos del navegador.
- **Sí:** fotograma final con el tablero fijado y sin la pieza que choca. El original se queda con el fotograma anterior, que no se puede redibujar tras un cambio de tamaño.
- **No:** sonido, controles táctiles ni mecánicas que no estén en `game.js`.

Esta spec sustituye de SPEC 01, solo para `caida`, el puntaje simulado y la arena decorativa. Sustituye los criterios de SPEC 04 que usaban `caida` como ejemplo de maqueta, y su `getEngine` por `getGameDefinition`.

---

## Riesgos

| Riesgo                                                                                | Mitigación                                                                          |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| La partida termina dentro de una pulsación y el modal muestra la puntuación anterior  | Llamar a `onStats` antes de `onGameOver`. Criterio específico con `Espacio`.        |
| El doble montaje en desarrollo deja dos listeners y cada pulsación actúa dos veces    | `destroy` idempotente y criterio de salir y volver.                                 |
| La entrada actúa en pausa o mientras se escriben las iniciales                        | El motor ignora las teclas en pausa y con la partida terminada.                     |
| La barra muestra "Vidas" un instante antes del primer `onStats`                       | El reproductor arranca con los `initialStats` del juego.                            |
| Crear la definición en cada render reinicia el motor                                  | Las definiciones son constantes del módulo.                                         |
| `shadowBlur` reduce los FPS con el tablero lleno                                      | Brillo suave y, si baja la fluidez, aplicarlo solo a la pieza actual.               |
| Por debajo de 20 FPS la caída va más lenta que en el original por el límite de `dt`   | Aceptado. Es la norma de los motores.                                               |
| El límite de alto deja la pantalla demasiado pequeña en ventanas muy bajas o en móvil | Fijar un ancho mínimo útil y revisar a 375, 768 y 1280 px.                          |
| La maqueta de `main` guarda marcas simuladas de `caida` antes de fusionar             | Contar las filas de `caida` al terminar. Borrarlas solo con confirmación explícita. |

---

## Qué **no** está en esta spec

- Sonido.
- Controles táctiles, ratón o gamepad.
- Mecánicas nuevas.
- Tema claro.
- Cambios en el catálogo o en la base de datos.
- Otros juegos.
- Autenticación y protección contra trampas.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
