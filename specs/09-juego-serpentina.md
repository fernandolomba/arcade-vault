# SPEC 09 — Juego real: SERPENTINA (Snake)

> **Estado:** Implementado
> **Depende de:** SPEC 04, SPEC 05, SPEC 06, SPEC 07, SPEC 08
> **Fecha:** 2026-11-29
> **Objetivo:** Portar `references/started-games/05-snake/` a TypeScript y hacerlo jugable en `/juegos/serpentina/jugar`, integrado con la plataforma.

---

## Por qué existe esta spec

El original muestra el largo de la serpiente. La barra no tiene ese contador.

El original se pausa al cambiar de ventana. La plataforma solo pausa al ocultar la pestaña, y la serpiente chocaría sin que nadie mire.

Las frutas del original son gráficos de un juego de Google y no consta permiso para publicarlas.

El original espera una flecha para empezar. En la plataforma las partidas empiezan solas.

---

## Alcance

**Dentro:**

- Port de `logic.js` y `game.js` a `lib/games/serpentina/`.
- Jugabilidad idéntica al original: cola de dos giros, entrada en la celda que deja la cola, fruta distinta de la anterior, victoria al llenar el tablero y bulto de cada bocado.
- Contador opcional `length` en `GameStats`, visible en la barra como "Largo".
- Pausa al perder el foco la ventana en todos los juegos con motor.
- 6 frutas propias en pixel art, definidas en el código.
- Definición `serpentina` en `lib/games/registry.ts`.
- Catálogo: reutilizar la entrada `serpentina` y corregir sus dos descripciones con una migración.
- Tablero, serpiente y frutas con la paleta neón, diseñados con `/frontend-design`.

**Fuera de alcance (para otras specs):**

- Usar `fruits.png`, cargar imágenes o publicar gráficos de terceros.
- Sonido.
- Control con ratón, táctil o gamepad.
- Récord personal guardado en el navegador.
- Bordes que se atraviesan, frutas con distinto valor y cualquier mecánica que no esté en el original.
- Cambiar el título, el color o la portada de `serpentina`.
- Pausar la maqueta de los juegos sin motor al perder el foco.
- Otros juegos.
- Autenticación y protección contra trampas.
- Modificar los ficheros de `references/`.
- Tests automatizados.

---

## Modelo de datos

Cambio del contrato:

```ts
// lib/games/engine.ts
export interface GameStats {
  score: number;
  level: number;
  lives?: number;
  lines?: number;
  length?: number; // ausente: la barra no muestra "Largo"
}
```

`GameResult`, `GameEngineCallbacks`, `GameEngine` y `GameEngineFactory` no cambian.

Estado del juego, separado del dibujo:

```ts
// lib/games/serpentina/state.ts
export interface GameState {
  snake: Cell[]; // la cabeza es el primer elemento
  direction: Direction; // "up" | "down" | "left" | "right"
  queue: Direction[]; // giros pendientes
  removedTail: Cell | null;
  fruit: { x: number; y: number; kind: number } | null;
  score: number;
  eaten: number;
  level: number;
  outcome: "playing" | GameResult;
  fruitKinds: number;
  random: () => number;
}
export function createState(
  fruitKinds: number,
  random?: () => number,
): GameState;
export function turn(state: GameState, direction: Direction): boolean;
export function step(state: GameState): number | null; // fruta comida
export function tickMs(level: number): number;
```

Definición en el registro:

| Id           | `initialStats`                      | `controls`                                |
| ------------ | ----------------------------------- | ----------------------------------------- |
| `serpentina` | `{ score: 0, length: 3, level: 1 }` | "Gira con las flechas o con W, A, S y D." |

Textos nuevos del catálogo, en una migración `update_serpentina_texts`:

| Columna             | Texto                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `short_description` | "Crece sin morder tu cola ni tocar los bordes."                                                                                                                              |
| `long_description`  | "Una serpiente de luz recorre la grilla en busca de fruta de neón. Cada bocado la alarga y cada cinco sube el nivel y la velocidad. Si toca un borde o su cuerpo, se acabó." |

No cambia el esquema. Las puntuaciones usan la tabla `scores` existente. El 2026-11-29 no había ninguna fila con `game_id` `serpentina`.

Ficheros:

| Fichero                           | Contenido                                                   |
| --------------------------------- | ----------------------------------------------------------- |
| `lib/games/engine.ts`             | `length` opcional                                           |
| `lib/games/serpentina/state.ts`   | Port de `logic.js`: constantes, estado y reglas             |
| `lib/games/serpentina/input.ts`   | Listener que entrega cada `keydown` del juego               |
| `lib/games/serpentina/fruits.ts`  | Las 6 frutas como matrices de píxeles                       |
| `lib/games/serpentina/palette.ts` | Colores y brillo                                            |
| `lib/games/serpentina/engine.ts`  | `createSerpentinaEngine`: bucle, dibujo y callbacks         |
| `lib/games/registry.ts`           | Definición `serpentina`                                     |
| `components/game-player.tsx`      | Contador "Largo" y pausa al perder el foco                  |
| `app/globals.css`                 | Color del contador "Largo"                                  |
| `supabase/migrations/`            | `update_serpentina_texts`, con la versión que asigne el MCP |

Convenciones:

**Espacio de 800×600**

- La rejilla es de 20×15 celdas de 40 unidades.
- El tablero se dibuja centrado a escala 0,95, con un borde neón que marca el muro. El marco curvo del CRT no tapa así las celdas de las esquinas.

**Reglas, tomadas de `logic.js`**

- La serpiente empieza con 3 celdas, la cabeza en (5, 7), y se mueve hacia la derecha.
- Se guardan como mucho 2 giros y se aplica uno por paso.
- Se ignora un giro igual o contrario al último guardado, o a la dirección actual si no hay ninguno.
- Salir de la rejilla o chocar con el cuerpo es derrota.
- La celda que deja la cola en ese paso está libre, salvo si en ese paso se come.
- Cada fruta alarga la serpiente 1 celda y suma `10 × nivel`, con el nivel anterior a comer.
- El nivel es `1 + floor(frutas / 5)`.
- Un paso dura `max(70, 150 - (nivel - 1) × 8)` ms.
- La fruta nueva usa dos llamadas a `random`: primero la celda libre y después el tipo.
- El tipo nunca repite el anterior.
- Sin celdas libres la partida se gana. Son 297 frutas y 89.700 puntos.

**Motor, tomado de `game.js`**

- La partida empieza al crear el motor, sin esperar ninguna tecla.
- El bucle limita `dt` a 100 ms, como el original. El primer frame y el primero tras reanudar usan `dt` 0.
- Un frame puede avanzar varios pasos. El sobrante de tiempo se conserva.
- El cuerpo es continuo, con la cola afinada, y la cabeza y la cola se deslizan entre celdas.
- Cada bocado baja por el cuerpo como un bulto que encoge en la cola.
- La fruta se balancea y el balanceo se detiene en pausa.
- Con `prefers-reduced-motion` no hay balanceo ni sacudida.
- `onStats` se llama al empezar y cuando cambia `score`, `length` o `level`.
- Al terminar, el tablero se sacude 260 ms si hay derrota y la serpiente cambia de color.
- `onGameOver` se llama con el resultado a los 600 ms de juego, una sola vez y después de `onStats`.
- Durante esos 600 ms no se atiende el teclado del juego y la pausa detiene la cuenta.
- Después se detiene el bucle. `resume` no lo reinicia y un cambio de tamaño redibuja el último fotograma.
- Se eliminan el rótulo, el marcador, la ayuda, las tres pantallas, el récord, `localStorage`, la carga de `fruits.png` y las teclas `P`, `Escape` y `Enter`.

**Frutas**

- Son manzana, cerezas, naranja, uvas, limón y sandía.
- Son dibujos originales. No se calcan los de `fruits.png`.
- Cada una cabe en una celda y se distingue por forma y color.

**Pausa al perder el foco**

- El reproductor pausa con el evento `blur` de la ventana, solo en juegos con motor y sin el modal abierto.
- Al recuperar el foco la partida sigue en pausa hasta pulsar REANUDAR, `P` o `Escape`.

Controles:

| Tecla                             | Acción                 | ¿Se repite al mantenerla?    |
| --------------------------------- | ---------------------- | ---------------------------- |
| `←` `→` `↑` `↓` o `A` `D` `W` `S` | Girar en esa dirección | La repetición no cambia nada |

El motor lee las teclas por `event.code`, solo con la partida en curso y sin pausa. Llama a `preventDefault` en esas teclas y en Espacio. Ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`.

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Client Components y de `cacheComponents` (Next 16).

1. Añadir `length` en `lib/games/engine.ts`, el contador "Largo" en `components/game-player.tsx` y su color en `app/globals.css`. Verificación: `rocas`, `caida`, `bloque-buster` y una maqueta muestran la misma barra que antes.
2. En `components/game-player.tsx`, pausar al perder el foco la ventana. Verificación: los tres juegos con motor se pausan y una maqueta no.
3. Crear `lib/games/serpentina/state.ts` con el port de `logic.js`. Verificación: `npx tsc --noEmit` sin errores.
4. Crear `fruits.ts` con las 6 frutas y `palette.ts` con los colores del original. Verificación: `npx tsc --noEmit` sin errores.
5. Crear `input.ts` con las teclas, `preventDefault` solo en partida activa y `destroy` idempotente. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
6. Crear `engine.ts` con bucle, pasos, callbacks, final, ajuste de resolución, `pause`, `resume` y `destroy`, dibujando celdas simples. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
7. Añadir al motor el cuerpo continuo, los ojos, los bultos, el balanceo y la sacudida. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
8. Comparar `state.ts` con `logic.js` fuera del repositorio, con la misma semilla, 6 tipos de fruta y los mismos giros. Se comparan en cada paso serpiente, dirección, cola de giros, celda liberada, fruta, puntos, frutas comidas, nivel y resultado. Un jugador automático llega a los niveles altos y llena el tablero. Verificación: no hay diferencias.
9. Añadir la definición `serpentina` en `lib/games/registry.ts`. Verificación: se juega en `/juegos/serpentina/jugar`.
10. Con `/frontend-design`, aplicar la paleta neón con brillo suave a tablero, borde, serpiente y frutas. Verificación: captura en `.playwright-screenshots/` y las 6 frutas se distinguen.
11. Escribir y aplicar la migración `update_serpentina_texts`. Verificación: la biblioteca y el detalle muestran los textos nuevos tras reiniciar el servidor.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores, también con las variables de Supabase vacías.
- [ ] `npx tsc --noEmit` termina sin errores y `npm run lint` no añade errores ni avisos.

**Juego**

- [x] Al entrar, la serpiente ya avanza hacia la derecha con 3 celdas, hay una fruta, 0 puntos, largo 3 y nivel 01.
- [x] No hay pantalla de inicio.
- [x] Las flechas y `W` `A` `S` `D` giran la serpiente.
- [x] Pedir la dirección contraria no hace nada.
- [x] Dos giros pulsados seguidos se aplican uno en cada paso.
- [x] Comer alarga 1 celda y suma `10 × nivel`.
- [ ] La fruta nueva es de otro tipo y no aparece sobre la serpiente.
- [x] El nivel sube cada 5 frutas.
- [ ] Un paso dura 150 ms en el nivel 1, 142 ms en el nivel 2 y 70 ms desde el nivel 11.
- [ ] Tocar un borde o el propio cuerpo termina la partida.
- [ ] Entrar en la celda que deja la cola no termina la partida.
- [x] Llenar las 300 celdas gana la partida con 89.700 puntos.
- [ ] Aparecen las 6 frutas y cada bocado se ve bajar por el cuerpo.
- [x] El navegador no pide `fruits.png` ni ninguna otra imagen para el juego.
- [ ] La comparación con el original, con la misma semilla y los mismos giros, no muestra diferencias.

**Plataforma**

- [x] La barra muestra Jugador, Puntuación, Largo y Nivel, sin Vidas ni Líneas, y el canvas no repite esos valores.
- [x] El puntaje solo cambia al comer.
- [ ] Al chocar se ve la sacudida y después se abre "FIN DEL JUEGO" con la puntuación de la partida.
- [x] Al llenar el tablero se abre "¡COMPLETASTE EL JUEGO!" con 89.700.
- [x] FIN congela el juego y abre el modal con "FIN DEL JUEGO" y la puntuación del momento.
- [x] "GUARDAR PUNTUACIÓN" crea una fila en `scores` con `game_id` `serpentina`, tanto al perder como al ganar.
- [ ] La marca aparece en el salón, el detalle, la biblioteca y la home sin recargar.
- [x] "JUGAR DE NUEVO" inicia una partida limpia y el siguiente modal no arrastra la victoria.
- [x] PAUSA, `P` y `Escape` congelan y reanudan, y ocultar la pestaña pausa.
- [ ] Cambiar a otra ventana pausa `serpentina`, `rocas`, `caida` y `bloque-buster`.
- [x] Al volver a la ventana la partida sigue en pausa.
- [ ] Cambiar de ventana no pausa la maqueta de `gloton`.
- [x] Al reanudar, la serpiente no salta ninguna celda.
- [x] En pausa ninguna tecla cambia la dirección.
- [ ] Las flechas y Espacio no desplazan la página al jugar y funcionan normal fuera.
- [x] En el campo de iniciales se puede escribir cualquier letra, incluidas P, W, A, S y D, y espacios.
- [ ] Tras salir y volver tres veces hay partida nueva, un solo bucle y la misma velocidad.
- [x] No quedan en `scores` puntuaciones de prueba con prefijo `QA`.

**Presentación y resto de la app**

- [x] El canvas llena la pantalla a 375, 768 y 1280 px, sin elementos fuera del ancho.
- [x] A 1280×800, sin desplazar la página, se ven la barra de la partida y la pantalla entera.
- [ ] La serpiente y la fruta se distinguen en las cuatro celdas de las esquinas.
- [x] La biblioteca y `/juegos/serpentina` muestran los textos nuevos.
- [x] `/juegos/serpentina` muestra la etiqueta "TECLADO".
- [x] Al emular un dispositivo táctil se ve "Gira con las flechas o con W, A, S y D."
- [ ] `rocas`, `caida` y `bloque-buster` conservan su barra y se juegan como antes.
- [ ] La maqueta de `gloton` conserva el puntaje simulado, las 3 vidas, el modal y el guardado.
- [x] La consola no muestra errores ni warnings de React o de hidratación.

---

## Decisiones

- **Sí:** reutilizar la entrada `serpentina`. Es el juego de la serpiente y las URL no cambian.
- **No:** crear una entrada `snake`. Habría un duplicado.
- **Sí:** corregir las dos descripciones. Prometían "núcleos magenta", aceleraban "en cada bocado" y no avisaban de los bordes.
- **Sí:** frutas propias dibujadas en el código. No hay ficheros que cargar ni dudas de permisos.
- **No:** `fruits.png`. Procede de un sitio de terceros y no consta permiso.
- **No:** núcleos magenta. Se perdería la variedad de comida.
- **Sí:** 6 frutas en lugar de 22. El tipo no afecta a puntos ni velocidad.
- **Sí:** `length` opcional, declarado como los demás contadores. **No:** contadores genéricos.
- **Sí:** pausa al perder el foco en todos los juegos con motor. **No:** una opción por juego.
- **No:** récord en el navegador. La plataforma ya tiene rankings.
- **Sí:** la partida empieza sola. Es la norma de la plataforma, aunque el original espera una tecla.
- **Sí:** conservar la pausa de 600 ms antes del final para que se vea el choque.
- **Sí:** `dt` limitado a 100 ms. Es la constante del original, aunque otros motores usen 50.
- **Sí:** tablero a escala 0,95 dentro del canvas, por las esquinas curvas del CRT.
- **Sí:** estado separado del dibujo, para compararlo con el original.
- **No:** sonido, ratón, táctil ni mecánicas nuevas.

Esta spec sustituye de SPEC 01, solo para `serpentina`, el puntaje simulado y la arena decorativa. Sustituye los criterios de SPEC 08 que usaban `serpentina` como ejemplo de maqueta.

---

## Riesgos

| Riesgo                                                                                 | Mitigación                                                                       |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Sin tocar nada, la partida se pierde a los 2,25 s                                      | Aceptado por la norma de inicio. Comprobar al probar que da tiempo a reaccionar. |
| `references/started-games/05-snake/` aún no está en git y la comparación depende de él | Hacer su commit antes de ejecutar `/spec-impl`.                                  |
| La pausa al perder el foco rompe algo en los juegos ya subidos                         | Criterios específicos en los tres juegos y en la maqueta.                        |
| El botón FIN pulsado en los 600 ms tras ganar muestra "FIN DEL JUEGO"                  | Aceptado. La puntuación es la correcta.                                          |
| La victoria no es alcanzable al probar en el navegador                                 | Usar una copia temporal que arranque con el tablero casi lleno.                  |
| El brillo (`shadowBlur`) reduce los FPS con la serpiente larga                         | Aplicarlo al contorno del cuerpo y no a cada círculo de la cola.                 |
| Las capas del CRT oscurecen las esquinas                                               | Margen del tablero y criterio específico.                                        |
| La caché sigue mostrando los textos antiguos                                           | Reiniciar en desarrollo. En producción pueden tardar 1 h.                        |
| La maqueta de `main` guarda marcas simuladas de `serpentina` antes de fusionar         | Contar sus filas al terminar. Borrarlas solo con confirmación explícita.         |

---

## Qué **no** está en esta spec

- `fruits.png` y carga de imágenes.
- Sonido.
- Ratón, táctil o gamepad.
- Récord personal.
- Mecánicas nuevas.
- Cambios de esquema en la base de datos.
- Otros juegos.
- Autenticación y protección contra trampas.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
