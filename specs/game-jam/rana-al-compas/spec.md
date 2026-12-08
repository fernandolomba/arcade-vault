# SPEC — JUEGO: RANA AL COMPÁS (Frogger)

> **Estado:** Borrador (propuesta game jam)
> **Tema:** Frogger: cruzar la carretera y el río sin acabar hecho papilla ni ahogado · **Enfoque:** B, reinterpretación con mecánica propia (ritmo + patrones aprendibles + riesgo-recompensa)
> **Fecha:** 2026-12-08
> **Objetivo:** Un Frogger por turnos al ritmo de un metrónomo visual, determinista y aprendible, cuya puntuación premia la precisión rítmica, la constancia y el riesgo.

---

## 1. Pitch

La rana cruza 5 carriles de carretera y 4 de río hasta 4 nenúfares, como en el clásico, pero el mundo **solo se mueve en cada compás** de un metrónomo de neón. Cada compás exige una acción: saltar (flechas) o esperar (Espacio). Los coches, troncos y tortugas siguen **patrones fijos de 16 celdas** que se repiten y se pueden aprender: no hay azar.

El tema es la mecánica: cruzar es un puzle de tiempos (qué hueco llega en qué compás) y la puntuación sale de cruzar **al ritmo**. Saltar a tiempo encadena combo (hasta ×8). Perder un compás o pulsar fuera de él rompe el combo. Pasar rozando un coche da puntos extra. Si te equivocas, acabas hecho papilla o ahogado igual que en el original.

Diferencias con el clásico (y con la propuesta A): movimiento discreto por compases en lugar de tiempo continuo, entrada obligatoria en cada compás, tráfico 100 % determinista y multiplicador de combo con bonus de roce.

---

## 2. Alcance

**Dentro:**

- Motor nuevo en `lib/games/rana-compas/` que cumple `GameEngineFactory`.
- Reloj de compases, ventanas de acierto, cuenta de entrada de 4 compases y metrónomo visual (sin sonido).
- Tablero de 16×12 celdas: acera, 5 carriles de carretera, mediana, 4 carriles de río y orilla con 4 nenúfares.
- 3 juegos de carriles (A: niveles 1-3, B: 4-6, C: 7+) definidos en código.
- Tortugas que se sumergen en un ciclo fijo de 8 compases.
- Combo, multiplicador, bonus de perfecto, roce, nenúfar, mosca y nivel.
- 3 vidas, temporizador de 40 compases por rana, niveles infinitos con BPM creciente hasta 160.
- Registro `rana-compas` en `lib/games/registry.ts`.
- Fila nueva en `public.games` (migración) y en `games-catalog.md`, con portada CSS nueva `cover-compas` en `app/globals.css`.
- Paleta neón y gráficos dibujados en código, diseñados con `/frontend-design`.

**Fuera de alcance:**

- Sonido o música (el ritmo es solo visual).
- Ratón, táctil o gamepad.
- Calibración de latencia por el usuario.
- Vidas extra, editor de patrones, modo práctica.
- Validación de la puntuación en el servidor (ver Decisiones: el diseño lo permite en una spec futura).
- Cambios en `ranaria` (sigue siendo la maqueta del Frogger clásico) y en otros juegos.
- Nuevos campos en `GameStats`.
- Tests automatizados en el repositorio (la verificación del paso 4 se hace con un script temporal fuera del repo).

---

## 3. Reglas y mecánicas

### 3.1 Tablero

Rejilla de 16 columnas (0-15, de izquierda a derecha) × 12 filas (0-11, de arriba abajo).

| Fila | Zona            | Contenido                                                      |
| ---- | --------------- | -------------------------------------------------------------- |
| 0    | Orilla          | Nenúfares en las columnas 2, 6, 9 y 13. El resto es seto.      |
| 1-4  | Río             | Troncos (`=`) y tortugas (`T`). El agua sin nada encima ahoga. |
| 5    | Mediana         | Segura.                                                        |
| 6-10 | Carretera       | Vehículos (`#`). Las celdas `.` son asfalto seguro.            |
| 11   | Acera de salida | Segura. La rana aparece en (fila 11, columna 7).               |

### 3.2 Carriles

Cada carril se define por `dir` (+1 derecha, −1 izquierda), `period` (compases entre desplazamientos) y un `pattern` de 16 caracteres que se repite en bucle (envuelve por los bordes). Con `n` = compases resueltos en el nivel, una celda está ocupada si:

```
shift(n)   = floor(n / period)
occupied   = pattern[mod(col − dir × shift(n), 16)] !== "."
```

El carril avanza 1 celda en el compás `n` si `shift(n) !== shift(n − 1)`.

**Juego A (niveles 1-3)**

| Fila | Dir | Period | Pattern            |
| ---- | --- | ------ | ------------------ |
| 10   | ←   | 2      | `#...#.....#.....` |
| 9    | →   | 2      | `##......##......` |
| 8    | ←   | 1      | `#.......#.......` |
| 7    | →   | 3      | `###.......###...` |
| 6    | ←   | 1      | `##.....##.......` |
| 4    | →   | 2      | `====....====....` |
| 3    | ←   | 2      | `TTT..TTT..TTT...` |
| 2    | →   | 1      | `=====.....=====.` |
| 1    | ←   | 3      | `===...===...===.` |

**Juego B (niveles 4-6)**

| Fila | Dir | Period | Pattern            |
| ---- | --- | ------ | ------------------ |
| 10   | ←   | 1      | `#....#....#.....` |
| 9    | →   | 2      | `##...##.....##..` |
| 8    | ←   | 1      | `#...#.......#...` |
| 7    | →   | 2      | `####......###...` |
| 6    | ←   | 1      | `##....##....##..` |
| 4    | →   | 2      | `===....===......` |
| 3    | ←   | 1      | `TT...TTT...TT...` |
| 2    | →   | 1      | `====......====..` |
| 1    | ←   | 2      | `==....==....===.` |

**Juego C (niveles 7+)**

| Fila | Dir | Period | Pattern            |
| ---- | --- | ------ | ------------------ |
| 10   | ←   | 1      | `#..#.....#..#...` |
| 9    | →   | 1      | `##....##....##..` |
| 8    | ←   | 1      | `#..#...#..#.....` |
| 7    | →   | 2      | `#####.....####..` |
| 6    | ←   | 1      | `##...##...##....` |
| 4    | →   | 1      | `===.....==......` |
| 3    | ←   | 1      | `TT....TT....TT..` |
| 2    | →   | 1      | `===.......===...` |
| 1    | ←   | 1      | `==.....==.......` |

Los grupos de `#` contiguos se dibujan como un solo vehículo: 1 celda = coche, 2 = furgoneta, 3+ = camión.

**Tortugas:** todas las `T` se sumergen a la vez según `n mod 8`:

| Juego | Avisan (parpadean) | Sumergidas |
| ----- | ------------------ | ---------- |
| A     | 5                  | 6, 7       |
| B, C  | 4                  | 5, 6, 7    |

Una tortuga sumergida cuenta como agua.

Todo el estado de los carriles es función de `(juego de carriles, n)`. El ciclo completo se repite cada 48 compases (mcm de 16×{1,2,3} y 8). `n` vuelve a 0 al empezar cada nivel y **no** se reinicia al morir.

### 3.3 Ritmo

| Nivel | BPM | `beatMs` | Ventana `W` (±ms) |
| ----- | --- | -------- | ----------------- |
| 1     | 100 | 600      | 150               |
| 2     | 108 | 556      | 139               |
| 3     | 116 | 517      | 129               |
| 4     | 124 | 484      | 121               |
| 5     | 132 | 455      | 114               |
| 6     | 140 | 429      | 107               |
| 7     | 148 | 405      | 101               |
| 8     | 156 | 385      | 96                |
| 9+    | 160 | 375      | 94                |

- `bpm(level) = min(160, 100 + 8 × (level − 1))`, `beatMs = round(60000 / bpm)`, `W = round(beatMs × 0.25)`.
- **Perfecto:** `|desfase| ≤ 40 ms`.
- Reloj `T` (ms de juego) que avanza con `dt` solo en partida activa y sin pausa. Los compases caen en `T_b = b × beatMs`, con `b ≥ 0` desde el inicio del nivel (`T = 0` al empezar cada nivel).
- **Cuenta de entrada:** los compases `b = 0..3` no tienen ventana ni se resuelven (se muestra "3 · 2 · 1 · ¡YA!"). El primer compás jugable es `b = 4`.
- **Ventana del compás `b`:** `[T_b − W, T_b + W]`. El compás se resuelve con la **primera** acción válida dentro de la ventana o, si no llega ninguna, en `T_b + W` con la acción `none`.
- Una pulsación de juego fuera de toda ventana es **"FUERA"**: combo a 0, la rana no se mueve y no se consume ningún compás.
- Una segunda pulsación en una ventana ya resuelta se ignora sin penalizar.
- El desfase de una pulsación se calcula con el reloj del juego: `T_tecla = T + (event.timeStamp − timestampDelÚltimoFrame)`, limitado a `[T, T + 50]`.

### 3.4 Resolución de un compás (función pura)

`resolveBeat(state, action, perfect)` con `action ∈ up | down | left | right | wait | none`:

1. Si la rana está muerta: `respawnIn −= 1`; si llega a 0, reaparece en (11, 7), `bestRow = 11`, `beatsLeft = 40`. Ir al paso 6.
2. **Combo:** `none` → `combo = 0`. `up` → `combo += 1`. `left`, `right`, `down`, `wait` → sin cambios.
3. **Movimiento** (configuración `n`, antes de desplazar): la rana se mueve 1 celda. Si saldría de la rejilla (columna < 0 o > 15, fila > 11) no se mueve, pero la acción sigue contando como válida.
   - Fila 0: si la columna es un nenúfar vacío → **nenúfar** (ver 3.5) y fin del compás. Si no → muere ("SETO").
   - Carretera: si la celda está ocupada → muere ("PAPILLA").
   - Río: si la celda no tiene tronco ni tortuga a flote → muere ("AHOGADA").
4. **Desplazamiento:** `n += 1`. Si la rana está en el río y su carril avanza este compás, se mueve con él (`col += dir`); si sale de 0-15 → muere ("ARRASTRADA").
5. **Comprobación** con la configuración `n`: carretera ocupada → "PAPILLA"; río sin apoyo (incluida tortuga sumergida) → "AHOGADA".
6. Si la rana sigue viva: `beatsLeft −= 1`; si llega a 0 → muere ("TIEMPO").
7. Puntos del compás (3.5) si la rana sigue viva.

**Muerte:** `lives −= 1`, `combo = 0`, `respawnIn = 2` (la rana falta 2 compases; en ellos no hay penalización por `none`). Con `lives = 0` termina la partida.

### 3.5 Puntuación

`mult = min(8, 1 + floor(combo / 5))`, calculado tras actualizar el combo del compás.

| Evento                                                                                                                                        | Puntos                       |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `up` a una fila con índice menor que `bestRow` (filas 1-10), luego `bestRow = fila`                                                           | `10 × mult`                  |
| Movimiento (no `wait`) con desfase ≤ 40 ms                                                                                                    | `+5 × mult` ("PERFECTO")     |
| Roce: tras el paso 5, rana en carretera con un vehículo en la columna ±1 de su fila, solo si la acción fue un movimiento; máximo 1 por compás | `+20 × mult` ("ROCE")        |
| Nenúfar                                                                                                                                       | `100 × mult + 5 × beatsLeft` |
| Mosca en ese nenúfar                                                                                                                          | `+200 × mult`                |
| Nivel completado (4 nenúfares)                                                                                                                | `500 × nivel completado`     |

- Al entrar en un nenúfar: se marca lleno, la rana vuelve a (11, 7), `bestRow = 11`, `beatsLeft = 40`. El combo **se conserva**.
- **Mosca:** si `n mod 24 < 12` hay una mosca en el nenúfar vacío `vacíos[floor(n / 24) mod vacíos.length]` (vacíos ordenados por columna).
- **Nivel completado:** `level += 1`, nenúfares vacíos, `n = 0`, `T = 0`, juego de carriles y BPM del nuevo nivel, nueva cuenta de entrada de 4 compases. Vidas y combo se conservan.
- La partida no tiene victoria: los niveles son infinitos y desde el 9 la dificultad es constante.

Ejemplo verificable (tablero sin obstáculos inyectado, todo `up` a tiempo sin perfectos ni roces, desde combo 0): filas 10-1 dan `4×10 + 5×20 + 1×30 = 170`; el nenúfar con combo 11 (×3) y `beatsLeft = 29` da `300 + 145 = 445`. Total **615**.

### 3.6 Derrota y duración

- Derrota: `lives = 0`. Causas: papilla, ahogada, arrastrada, seto/nenúfar lleno, tiempo.
- Un cruce limpio son 11 compases (6,6 s en nivel 1). Un nivel cuesta 40-90 s. Una partida media de 3 vidas dura 1-5 min.

---

## 4. Controles

| Tecla             | Acción                                | ¿Se repite al mantenerla?     |
| ----------------- | ------------------------------------- | ----------------------------- |
| `↑` o `W`         | Saltar hacia arriba (suma combo)      | No (`event.repeat` se ignora) |
| `↓` o `S`         | Saltar hacia abajo                    | No                            |
| `←` `→` o `A` `D` | Saltar a un lado                      | No                            |
| `Espacio`         | Esperar un compás (mantiene el combo) | No                            |

El motor lee `event.code` solo con la partida en curso y sin pausa, llama a `preventDefault` en esas teclas e ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`. Durante la cuenta de entrada y con la rana muerta las teclas no tienen efecto ni penalizan.

---

## 5. Modelo de datos

```ts
// lib/games/rana-compas/lanes.ts
export type LaneSet = "A" | "B" | "C";
export interface Lane {
  row: number; // 1-4 río, 6-10 carretera
  kind: "road" | "river";
  dir: 1 | -1;
  period: 1 | 2 | 3;
  pattern: string; // 16 caracteres: "#", "=", "T" o "."
}
export const HOMES = [2, 6, 9, 13] as const;
export function laneSetFor(level: number): LaneSet; // 1-3 A, 4-6 B, 7+ C
export function lanesFor(set: LaneSet): Lane[];
export function cellAt(lane: Lane, col: number, n: number): string; // "." si libre
export function turtlesState(set: LaneSet, n: number): "up" | "warn" | "down";
```

```ts
// lib/games/rana-compas/state.ts
export type Action = "up" | "down" | "left" | "right" | "wait" | "none";
export type BeatEvent =
  | "perfect"
  | "roce"
  | "advance"
  | "home"
  | "fly"
  | "level"
  | "papilla"
  | "ahogada"
  | "arrastrada"
  | "seto"
  | "tiempo"
  | "miss";

export interface GameState {
  level: number;
  lives: number; // empieza en 3
  score: number;
  combo: number;
  n: number; // compases resueltos en el nivel
  frog: { row: number; col: number };
  alive: boolean;
  respawnIn: number;
  bestRow: number; // fila más alta (menor índice) de este cruce
  beatsLeft: number; // 40 al aparecer
  homes: [boolean, boolean, boolean, boolean];
  outcome: "playing" | "lost";
  lanes: Lane[]; // inyectables para pruebas
}
export function createState(options?: { lanes?: Lane[] }): GameState;
export function resolveBeat(
  state: GameState,
  action: Action,
  perfect: boolean,
): BeatEvent[];
export function registerOffBeat(state: GameState): BeatEvent[]; // combo = 0, ["miss"]
export function multiplier(combo: number): number;
export function flyHome(state: GameState): number | null; // columna o null
```

```ts
// lib/games/rana-compas/rhythm.ts
export function bpm(level: number): number;
export function beatMs(level: number): number;
export function windowMs(level: number): number;
export const COUNT_IN = 4;
export const PERFECT_MS = 40;
```

Registro:

| Id            | `initialStats`                     | `controls`                                                                        |
| ------------- | ---------------------------------- | --------------------------------------------------------------------------------- |
| `rana-compas` | `{ score: 0, lives: 3, level: 1 }` | "Salta al ritmo con las flechas o con W, A, S y D. Espera un compás con Espacio." |

**`GameStats`:** se usan `score`, `level` y `lives`. No se añade ningún campo: el combo y el multiplicador cambian en cada compás y se leen mejor junto a la rana, en la franja superior del canvas. `lines` y `length` quedan ausentes.

Ficheros:

| Fichero                            | Contenido                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------- |
| `lib/games/rana-compas/lanes.ts`   | Tablas A/B/C, nenúfares, ocupación y tortugas                               |
| `lib/games/rana-compas/rhythm.ts`  | BPM, `beatMs`, ventana, constantes de ritmo                                 |
| `lib/games/rana-compas/state.ts`   | Estado y reglas puras (`resolveBeat`, puntuación)                           |
| `lib/games/rana-compas/input.ts`   | Listener `keydown` con `timeStamp`, `preventDefault`, `destroy` idempotente |
| `lib/games/rana-compas/palette.ts` | Colores y brillos                                                           |
| `lib/games/rana-compas/engine.ts`  | `createRanaCompasEngine`: reloj, ventanas, bucle, dibujo, callbacks         |
| `lib/games/registry.ts`            | Definición `rana-compas`                                                    |
| `app/globals.css`                  | Portada `.cover-compas`                                                     |
| `supabase/migrations/`             | `add_rana_compas`, con la versión que asigne el MCP                         |
| `games-catalog.md`                 | Fila nueva                                                                  |

---

## 6. Motor y presentación

**Bucle**

- `requestAnimationFrame`. `dt` limitado a 50 ms. El primer frame y el primero tras reanudar usan `dt = 0`.
- Cada frame: `T += dt`; si hay un compás pendiente con `T ≥ T_b + W`, se resuelve con `none`. Las teclas resuelven en el `keydown` si caen en la ventana abierta.
- La partida empieza al crear el motor, con la cuenta de entrada de 4 compases.

**Pausa / reanudar**

- `pause()` congela `T` y las animaciones.
- `resume()` retrocede el reloj para dar otra cuenta de entrada: con `b*` = siguiente compás sin resolver, `T = T_b* − 4 × beatMs`; los compases anteriores a `b*` no abren ventana. Así nadie pierde combo por la pausa.
- `destroy()` idempotente: cancela el bucle y quita listeners.

**Callbacks**

- `onStats({ score, lives, level })` al empezar y cada vez que cambia alguno.
- Al llegar a `lives = 0`: animación de muerte de 1000 ms de juego (la pausa la detiene), sin atender teclas; después `onGameOver(score)` una sola vez (sin `result`, derrota) y se detiene el bucle. `resume` no lo reinicia; un cambio de tamaño redibuja el último fotograma.

**Lienzo 800×600**

- Franja superior `y 0-48`: a la izquierda `×M` y `COMBO N`; en el centro el metrónomo (4 puntos, se ilumina el del compás actual `b mod 4`); a la derecha la barra de tiempo de 40 compases. No se repiten puntuación, vidas ni nivel.
- Tablero de 16×12 celdas de 44 px (704×528) en `x 48, y 48`. Margen inferior 24 px para el marco CRT.
- Posiciones lógicas instantáneas; el dibujo interpola: salto de la rana en 90 ms y desplazamiento de carriles en `min(100, beatMs × 0.25)` ms desde la resolución.

**Ritmo visible (sin sonido)**

- Anillo alrededor de la rana que se cierra de 30 a 12 px durante el último `beatMs` y coincide con el compás; dentro de la ventana se dibuja en verde.
- El borde del tablero destella en cada compás (alfa 1 → 0,3 en 150 ms).
- Textos flotantes de 500 ms: "PERFECTO" (amarillo), "ROCE +N" (magenta), "FUERA" (rojo), y la causa de muerte ("¡PAPILLA!", "¡AHOGADA!", "¡ARRASTRADA!", "¡SETO!", "¡TIEMPO!").
- Con `prefers-reduced-motion` no hay destello del borde ni sacudida; el anillo se mantiene porque es información de juego.

**Paleta neón** (fondo `#0a0a18`)

| Elemento            | Color                                                                            |
| ------------------- | -------------------------------------------------------------------------------- |
| Rana                | verde `#00ff88`                                                                  |
| Coches / furgonetas | magenta `#ff2bd6`                                                                |
| Camiones            | amarillo `#ffe600`                                                               |
| Troncos             | cian `#00f5ff` sobre agua `#06203a`                                              |
| Tortugas            | verde lima `#9dff00`; aviso parpadeando a 8 Hz; sumergidas como contorno al 25 % |
| Nenúfares / mosca   | verde `#00ff88` / amarillo `#ffe600`                                             |
| Asfalto, aceras     | `#14142a` con líneas discontinuas `#2a2a4a`                                      |

`shadowBlur` máximo 12, aplicado por grupo (vehículo, tronco), no por celda.

---

## 7. Catálogo

Fila para `games-catalog.md`:

| id            | Título         | Categoría | Color   | Descripción                               |
| ------------- | -------------- | --------- | ------- | ----------------------------------------- |
| `rana-compas` | RANA AL COMPÁS | ARCADE    | magenta | Cruza carretera y río saltando al compás. |

- **Descripción larga:** "Una rana cruza la carretera y el río al ritmo de un metrónomo de neón. Todo se mueve en cada compás siguiendo patrones fijos que puedes aprender. Salta a tiempo para encadenar combos hasta ×8, roza los coches para sumar más y no acabes hecho papilla ni ahogado."
- **Portada:** clase nueva `cover-compas` (carriles horizontales, una rana verde y un anillo de compás magenta), diseñada con `/frontend-design`.

Migración `add_rana_compas`:

```sql
-- Game jam: RANA AL COMPÁS.
insert into public.games
  (id, title, short_description, long_description, category, cover, color, sort_order)
values
  ('rana-compas', 'RANA AL COMPÁS',
   'Cruza carretera y río saltando al compás.',
   'Una rana cruza la carretera y el río al ritmo de un metrónomo de neón. Todo se mueve en cada compás siguiendo patrones fijos que puedes aprender. Salta a tiempo para encadenar combos hasta ×8, roza los coches para sumar más y no acabes hecho papilla ni ahogado.',
   'ARCADE', 'cover-compas', 'magenta',
   (select coalesce(max(sort_order), 0) + 1 from public.games));
```

No cambia el esquema. Las puntuaciones usan la tabla `scores` existente.

---

## 8. Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Client Components y de `cacheComponents` (Next 16).

1. Crear `lanes.ts` y `rhythm.ts` con las tablas y fórmulas. Verificación: `npx tsc --noEmit` sin errores; los 27 patrones miden 16 caracteres (comprobación con `console.assert` temporal).
2. Crear `state.ts` con `createState`, `resolveBeat`, `registerOffBeat`, `multiplier` y `flyHome`. Verificación: `npx tsc --noEmit` sin errores.
3. Script temporal fuera del repo: con carriles vacíos inyectados y 11 `up` sin perfecto, la puntuación es 615 y el combo 11. Con `none` el combo vuelve a 0. Verificación: salida esperada.
4. Script temporal: BFS sobre `(fila, columna, n mod 48)` para cada juego A, B y C. Verificación: desde cada uno de los 48 valores de `n` existe un camino de (11, 7) a cada nenúfar en ≤ 40 compases. Si no, ajustar el patrón afectado y repetir.
5. Crear `input.ts`. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
6. Crear `engine.ts` con reloj, cuenta de entrada, ventanas, resolución, callbacks, pausa/reanudar y dibujo con rectángulos simples. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
7. Registrar `rana-compas` en `lib/games/registry.ts`. Verificación: se juega en `/juegos/rana-compas/jugar` tras aplicar el paso 9 (o con la fila insertada en local).
8. Con `/frontend-design`: rana, vehículos, troncos, tortugas, nenúfares, metrónomo, anillo, textos flotantes y portada `cover-compas`. Verificación: captura en `.playwright-screenshots/` donde se distinguen vehículos, troncos, tortugas en aviso y el anillo.
9. Escribir y aplicar la migración `add_rana_compas` con el MCP de Supabase y añadir la fila a `games-catalog.md`. Verificación: la biblioteca y `/juegos/rana-compas` muestran título, textos y portada tras reiniciar el servidor.

---

## 9. Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores, también con las variables de Supabase vacías.
- [ ] `npx tsc --noEmit` sin errores y `npm run lint` sin errores ni avisos nuevos.

**Juego**

- [ ] Al entrar se ve "3 · 2 · 1 · ¡YA!" durante 4 compases (2,4 s) y la barra muestra 0 puntos, 3 vidas y nivel 01.
- [ ] Durante la cuenta de entrada los carriles no se mueven y las teclas no hacen nada.
- [ ] Los carriles solo se mueven en los compases y repiten el mismo patrón en cada partida.
- [ ] Pulsar `↑` dentro de ±150 ms del compás en el nivel 1 mueve la rana y sube el combo; fuera, muestra "FUERA", no la mueve y pone el combo a 0.
- [ ] Dejar pasar un compás sin tecla pone el combo a 0 y no mueve la rana (salvo arrastre del tronco).
- [ ] `Espacio` en la ventana mantiene el combo sin moverse.
- [ ] El multiplicador es ×1 con combo 0-4, ×2 con 5-9 y ×8 desde 35.
- [ ] Saltar sobre un vehículo o quedarse donde llega uno termina en "¡PAPILLA!".
- [ ] Caer al agua, quedarse en una tortuga sumergida o salir del tablero sobre un tronco termina en ahogada o arrastrada.
- [ ] Saltar al seto o a un nenúfar lleno pierde una vida.
- [ ] Agotar los 40 compases pierde una vida.
- [ ] Tras morir, la rana falta 2 compases y reaparece en (11, 7) con 40 compases.
- [ ] Llenar los 4 nenúfares sube de nivel, suma `500 × nivel`, vacía los nenúfares y aumenta el BPM (108 en el nivel 2).
- [ ] Los niveles 4 y 7 usan los juegos de carriles B y C; desde el nivel 9 el BPM se queda en 160.
- [ ] Las tortugas parpadean un compás antes de sumergirse.
- [ ] La mosca aparece y desaparece cada 12 compases y suma `200 × mult`.
- [ ] Rozar un coche al moverse muestra "ROCE" y suma `20 × mult`; esperar al lado de un coche no lo suma.
- [ ] Con 0 vidas, tras 1 s de animación, se abre "FIN DEL JUEGO" con la puntuación final.
- [ ] El navegador no pide ninguna imagen ni audio para el juego.

**Plataforma**

- [ ] La barra muestra Jugador, Puntuación, Vidas y Nivel, sin Líneas ni Largo; el canvas no repite esos valores.
- [ ] "GUARDAR PUNTUACIÓN" crea una fila en `scores` con `game_id` `rana-compas`.
- [ ] PAUSA, `P`, `Escape`, ocultar la pestaña y cambiar de ventana pausan; al reanudar hay una cuenta de entrada de 4 compases y no se pierde el combo.
- [ ] "JUGAR DE NUEVO" empieza con `n = 0`, combo 0 y una sola instancia del bucle.
- [ ] Las flechas y Espacio no desplazan la página al jugar y funcionan con normalidad fuera.
- [ ] En el campo de iniciales se puede escribir cualquier letra, incluidas W, A, S y D, y espacios.

**Presentación**

- [ ] El canvas llena la pantalla a 375, 768 y 1280 px sin desbordar el ancho.
- [ ] Las celdas de las esquinas se ven enteras dentro del marco CRT.
- [ ] La biblioteca, el detalle y `games-catalog.md` muestran `rana-compas` con su portada.
- [ ] `rocas`, `caida`, `bloque-buster`, `serpentina` y la maqueta `ranaria` siguen igual.
- [ ] La consola no muestra errores ni warnings de React o de hidratación.

---

## 10. Decisiones y riesgos

### Decisiones

- **Sí:** mundo por compases y acción obligatoria en cada compás. Es lo que separa este juego del Frogger clásico y de la propuesta A.
- **Sí:** tráfico 100 % determinista (sin `Math.random`). Los patrones se aprenden y la puntuación es reproducible: con la lista de acciones y perfectos por compás se podría revalidar en el servidor en una spec futura.
- **Sí:** el resultado de un compás depende solo de la acción, no del instante dentro de la ventana. El instante solo decide "perfecto". Así la tolerancia no cambia quién vive o muere.
- **Sí:** solo `up` suma combo. Moverse de lado o esperar lo mantienen. Evita inflar el combo bailando en la acera.
- **Sí:** el roce solo cuenta en movimientos. Evita sumar puntos esperando junto a un coche.
- **Sí:** el combo sobrevive al nenúfar y al cambio de nivel. Premia la constancia de toda la partida.
- **Sí:** cuenta de entrada de 4 compases al empezar, en cada nivel y al reanudar. Sin sonido, el jugador necesita coger el ritmo.
- **Sí:** id nuevo `rana-compas`. **No:** reutilizar `ranaria`, que es el Frogger clásico.
- **No:** campo `combo` en `GameStats`. Cambia demasiado rápido para la barra y obligaría a tocar el reproductor.
- **No:** sonido. La plataforma no lo usa; el ritmo se comunica con anillo, metrónomo y destello.
- **Sí:** categoría ARCADE. La tabla `games` solo admite ARCADE, PUZZLE, SHOOTER y VERSUS.

### Riesgos

| Riesgo                                                                             | Mitigación                                                                                                            |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| El ritmo sin sonido cuesta de seguir y el juego se siente injusto                  | Anillo que se cierra, metrónomo, destello y ventana de ±150 ms en el nivel 1. Probar con 3 personas antes de aprobar. |
| Algún juego de carriles es imposible de cruzar en ciertos `n`                      | BFS del paso 4 sobre los 48 estados del ciclo; ajustar patrones hasta que pase.                                       |
| La latencia del teclado/pantalla desplaza los aciertos                             | Ventanas amplias y desfase calculado con `event.timeStamp`. Calibración fuera de alcance.                             |
| `dt` limitado a 50 ms hace que el reloj vaya más lento que el real tras un tirón   | Aceptado: el reloj de juego manda y el anillo se dibuja con ese mismo reloj.                                          |
| La propuesta A del mismo tema también añade una fila con el siguiente `sort_order` | La migración calcula `max(sort_order) + 1` al aplicarse.                                                              |
| Dos juegos de ranas en el catálogo confunden                                       | Color magenta, título y portada distintos y descripción centrada en el ritmo.                                         |
| `shadowBlur` reduce los FPS con muchos vehículos                                   | Brillo por grupo, máximo 12.                                                                                          |
| La caché sigue sin mostrar el juego nuevo                                          | Reiniciar en desarrollo. En producción puede tardar 1 h.                                                              |
