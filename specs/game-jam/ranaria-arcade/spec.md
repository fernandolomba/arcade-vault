# SPEC — JUEGO: RANARIA ARCADE (Frogger: cruzar la carretera y el río)

> **Estado:** Aprobado (propuesta game jam)
> **Tema:** un Frogger, cruzar la carretera y el río sin acabar hecho papilla ni ahogado · **Enfoque:** A, fiel al clásico, reflejos y arcade puro
> **Fecha:** 2026-12-08
> **Objetivo:** Dar motor real a la entrada `ranaria` del catálogo con un Frogger clásico por casillas, jugable en `/juegos/ranaria/jugar` y con puntuación comparable en el salón.

---

## 1. Pitch

Una rana de neón cruza 5 carriles de tráfico y 5 carriles de río para meterse en uno de los 5 nenúfares de la orilla. Avanza casilla a casilla. Los coches la dejan hecha papilla. En el río tiene que ir subida a troncos y tortugas, y si no, se ahoga. Cada salto hacia delante puntúa y el tiempo que sobra también. Al llenar los 5 nenúfares, la ronda vuelve a empezar más rápida.

El tema es la mecánica entera: cada carril es un problema de reflejos con huecos que se abren y se cierran, y en el río se invierte la regla (el agua mata y lo que se mueve te salva).

---

## 2. Alcance

**Dentro:**

- Motor nuevo en `lib/games/ranaria/` que cumple `GameEngineFactory`.
- Rejilla de 19×15 casillas de 40 unidades, con 5 carriles de carretera, una mediana, 5 carriles de río y una orilla con 5 nenúfares.
- Salto por casillas en 4 direcciones, arrastre sobre troncos y tortugas, tortugas que se sumergen y mosca de bonificación en los nenúfares.
- Puntuación clásica: avance, llegada, tiempo sobrante, ronda completa y mosca.
- 3 vidas, 1 vida extra a los 10.000 puntos y temporizador por rana.
- Curva de dificultad por rondas (velocidad, tiempo y tortugas que bucean).
- Simulación con paso fijo y azar inyectable, para que una partida se pueda reproducir.
- Definición `ranaria` en `lib/games/registry.ts` (`lives`, sin campos nuevos en `GameStats`).
- Catálogo: reutilizar la entrada `ranaria` (título, categoría, color y portada no cambian) y actualizar sus dos descripciones con una migración.
- Gráficos dibujados en código con la paleta neón, diseñados con `/frontend-design`.

**Fuera de alcance:**

- Cocodrilos, serpientes en la mediana, nutrias y la "rana dama" del arcade original.
- Pantalla de inicio, récord local y `localStorage`.
- Sonido, imágenes, fuentes o cualquier asset externo.
- Ratón, táctil o gamepad.
- Victoria final: la partida es infinita y solo termina al perder la última vida.
- Validación de puntuaciones en servidor y protección contra trampas.
- Tests automatizados.
- Modificar `references/` u otros juegos.

---

## 3. Reglas y mecánicas

### 3.1 Tablero

Espacio lógico del tablero: 760×600 unidades (19 columnas × 15 filas de 40). Se dibuja dentro del canvas de 800×600, centrado a escala 0,95, como `serpentina`, para que el marco CRT no tape las esquinas. La columna `c` tiene su centro en `x = 20 + 40·c`.

| Fila | Zona             | Contenido                                                    |
| ---- | ---------------- | ------------------------------------------------------------ |
| 0    | Cielo            | Decorativa, sin juego                                        |
| 1    | Orilla de metas  | Seto mortal con 5 nenúfares en las columnas 1, 5, 9, 13 y 17 |
| 2–6  | Río              | 5 carriles de troncos y tortugas. El agua mata               |
| 7    | Mediana          | Segura                                                       |
| 8–12 | Carretera        | 5 carriles de vehículos. El asfalto es seguro                |
| 13   | Acera de salida  | Segura. La rana aparece en la columna 9                      |
| 14   | Franja de tiempo | Barra de tiempo y 5 iconos con los nenúfares ocupados        |

Centros de los nenúfares: `x = 60, 220, 380, 540, 700`.

### 3.2 Carriles

Cada carril es un bucle. Un objeto con desfase `o` está en `x = mod(o + dir·shift, loop) − w`, donde `shift` es el desplazamiento acumulado del carril (`shift += speed · mult · dt`). `loop ≥ 760 + w` garantiza que ningún objeto aparece ni desaparece dentro del tablero. `dir` es `+1` hacia la derecha y `−1` hacia la izquierda. Velocidades en unidades/s a `mult = 1`.

| Fila | Objeto             | dir | Ancho `w` | Velocidad | Desfases `o`          | `loop` |
| ---- | ------------------ | --- | --------- | --------- | --------------------- | ------ |
| 2    | Tronco mediano     | +1  | 160       | 55        | 0, 300, 600           | 920    |
| 3    | Pareja de tortugas | −1  | 80        | 60        | 0, 180, 360, 540, 720 | 900    |
| 4    | Tronco largo       | +1  | 240       | 70        | 0, 500                | 1000   |
| 5    | Tronco corto       | +1  | 120       | 40        | 0, 280, 560           | 880    |
| 6    | Trío de tortugas   | −1  | 120       | 50        | 0, 200, 400, 600      | 880    |
| 8    | Camión             | −1  | 80        | 45        | 0, 300                | 880    |
| 9    | Bólido             | +1  | 40        | 160       | 0                     | 840    |
| 10   | Coche rosa         | −1  | 40        | 80        | 0, 210, 420           | 840    |
| 11   | Tractor            | +1  | 40        | 50        | 0, 280, 560           | 840    |
| 12   | Coche amarillo     | −1  | 40        | 60        | 0, 280, 560           | 840    |

Al empezar la partida `shift = 0` en todos los carriles. La tabla vive en `lib/games/ranaria/lanes.ts`.

**Tortugas que bucean** (filas 3 y 6). Un grupo buceador sigue un ciclo de 6 s, con su reloj propio que avanza con `dt`:

| Tramo del ciclo | Estado      | ¿Sostiene a la rana? | Dibujo                |
| --------------- | ----------- | -------------------- | --------------------- |
| 0–4,0 s         | Arriba      | Sí                   | Caparazón completo    |
| 4,0–5,0 s       | Hundiéndose | Sí                   | Parpadea cada 125 ms  |
| 5,0–6,0 s       | Sumergida   | No                   | Solo ondas en el agua |

- Rondas 1 y 2: bucea el grupo de índice 1 de cada carril de tortugas.
- Desde la ronda 3: bucean los grupos de índice 1 y 3.
- El grupo 1 empieza el ciclo en 0 s y el 3 en 3 s.

### 3.3 La rana

- Aparece en la fila 13, columna 9 (`x = 380`).
- Cada pulsación de dirección es un salto de 1 casilla (40 unidades) que dura 100 ms. La posición se interpola de forma lineal y el sprite crece un 15 % a mitad del salto.
- Durante un salto se guarda como mucho 1 dirección pendiente, que se ejecuta al aterrizar. Las siguientes se descartan.
- `event.repeat` se ignora: mantener una tecla no encadena saltos.
- Saltos imposibles que se ignoran (no gastan la dirección pendiente ni matan): bajar desde la fila 13 y salto lateral cuyo centro destino queda fuera de `[20, 740]`.
- Sobre el río, si no está saltando y tiene soporte, la rana se desplaza con él: `x += dir · speed · mult · dt`. Durante el salto no se arrastra.
- Al aterrizar en una fila de 7 a 13, `x` se ajusta al centro de columna más cercano (`col = clamp(round((x − 20) / 40), 0, 18)`). En el río conserva su `x` continua.

### 3.4 Muertes

Se comprueban en cada paso de simulación, en este orden. La primera que se cumple mata a la rana.

| Causa       | Condición                                                                                                                                                                                      | Animación                       |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Tiempo      | El temporizador llega a 0                                                                                                                                                                      | Rana gris que se encoge         |
| Atropello   | La caja de la rana (28×28 centrada) solapa la de un vehículo de su fila (ancho del vehículo menos 4 por lado, alto 28). La fila es la del centro dibujado de la rana, también a mitad de salto | Papilla: mancha verde y magenta |
| Ahogamiento | Fila 2–6, sin saltar, y el centro `x` no está dentro de ningún objeto que la sostenga                                                                                                          | Salpicadura: 3 anillos cian     |
| Arrastre    | Fila 2–6 y el centro sale de `[0, 760]`                                                                                                                                                        | Salpicadura                     |
| Seto        | Aterriza en la fila 1 a más de 16 unidades del centro de un nenúfar, o en un nenúfar ya ocupado                                                                                                | Papilla                         |

Al morir:

1. Se resta 1 a `lives` y se llama a `onStats`.
2. La animación dura 700 ms. El mundo sigue moviéndose, el temporizador está parado y el teclado no actúa.
3. Si quedan vidas, la rana reaparece en la salida con el temporizador lleno y la fila más alta alcanzada reiniciada.
4. Si `lives` es 0, se llama a `onGameOver(score)` sin `result` al acabar los 700 ms, una sola vez y después del último `onStats`. Después se detiene el bucle.

### 3.5 Metas y rondas

- Aterrizar en la fila 1 a 16 unidades o menos del centro de un nenúfar libre lo ocupa. La rana queda dibujada sentada en él y una rana nueva aparece en la salida con el temporizador lleno.
- **Mosca:** cada 7 s, si no hay mosca, aparece en un nenúfar libre elegido con `random()` (índice `floor(random() · libres)`) y dura 5 s. El reloj de la mosca se reinicia al aparecer y al desaparecer. Ocupar el nenúfar con mosca la consume.
- **Ronda completa:** al ocupar el quinto nenúfar se congela el teclado y el temporizador durante 1.000 ms con el rótulo `RONDA N+1` en el canvas. Después se vacían los nenúfares, se quita la mosca, sube `level` y se llama a `onStats`. Los carriles conservan su `shift`.

### 3.6 Puntuación

| Evento                                                                       | Puntos                             |
| ---------------------------------------------------------------------------- | ---------------------------------- |
| Salto que llega a una fila más alta que la mejor de esta rana (filas 12 a 2) | 10                                 |
| Ocupar un nenúfar                                                            | 50                                 |
| Tiempo sobrante al ocupar un nenúfar                                         | `10 · floor(tiempoRestante_s · 2)` |
| Mosca en el nenúfar ocupado                                                  | 200                                |
| Completar los 5 nenúfares                                                    | 1.000                              |

- La "mejor fila" es por rana: se reinicia al morir y al ocupar un nenúfar. Ir y volver no suma.
- Al llegar a 10.000 puntos se suma 1 vida, una sola vez por partida.
- El salto a la fila 1 no da los 10 del avance: da los 50 de la meta.
- Cota por rana: `110 + 50 + 10·floor(T·2) + 200`. Con `T = 30` son 960. Cota por ronda: `5 · 960 + 1.000 = 5.800`. Sirve para detectar marcas imposibles.

### 3.7 Dificultad

Con `n` = número de ronda (`level`, empieza en 1):

| Parámetro                                | Fórmula                    | n=1  | n=2  | n=3  | n=5  | n=9+ |
| ---------------------------------------- | -------------------------- | ---- | ---- | ---- | ---- | ---- |
| Multiplicador de velocidad `mult`        | `min(1 + 0,15·(n−1), 2,2)` | 1,00 | 1,15 | 1,30 | 1,60 | 2,20 |
| Tiempo por rana `T` (s)                  | `max(20, 30 − 2·(n−1))`    | 30   | 28   | 26   | 22   | 20   |
| Grupos de tortugas que bucean por carril | 1 si `n ≤ 2`, si no 2      | 1    | 1    | 2    | 2    | 2    |

El bólido de la fila 9 va a 160 u/s en la ronda 1 y a 352 u/s desde la 9: cruza el tablero en 2,2 s.

---

## 4. Controles

| Tecla     | Acción                | ¿Se repite al mantenerla? |
| --------- | --------------------- | ------------------------- |
| `↑` o `W` | Saltar hacia delante  | No                        |
| `↓` o `S` | Saltar hacia atrás    | No                        |
| `←` o `A` | Saltar a la izquierda | No                        |
| `→` o `D` | Saltar a la derecha   | No                        |

El motor lee las teclas por `event.code`, solo con la partida en curso y sin pausa. Llama a `preventDefault` en esas teclas y en Espacio. Ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`. Pausa (`P`, `Escape`, botón) la gestiona el reproductor, como en el resto de juegos.

---

## 5. Modelo de datos

```ts
// lib/games/ranaria/state.ts
export type Direction = "up" | "down" | "left" | "right";
export type DeathCause = "time" | "squash" | "drown" | "drift" | "hedge";

export interface Lane {
  row: number; // 2..6 río, 8..12 carretera
  kind: "log" | "turtle" | "vehicle";
  sprite:
    | "logM"
    | "logL"
    | "logS"
    | "turtle2"
    | "turtle3"
    | "truck"
    | "racer"
    | "pink"
    | "tractor"
    | "yellow";
  dir: 1 | -1;
  width: number;
  speed: number; // u/s a mult 1
  offsets: number[];
  loop: number;
  shift: number; // desplazamiento acumulado
}

export interface Frog {
  x: number; // centro, unidades del tablero
  row: number; // fila lógica (destino si está saltando)
  hop: { fromX: number; fromRow: number; t: number } | null; // t en ms, 0..100
  pending: Direction | null;
  bestRow: number; // fila más alta alcanzada por esta rana
}

export interface GameState {
  lanes: Lane[];
  frog: Frog;
  homes: boolean[]; // 5 nenúfares
  fly: { home: number; ms: number } | null; // ms restantes
  flyClockMs: number; // tiempo sin mosca
  diveClockMs: number; // reloj de los ciclos de tortugas
  timeLeftMs: number;
  dying: { cause: DeathCause; ms: number } | null;
  roundClearMs: number; // > 0 durante el rótulo de ronda
  score: number;
  level: number;
  lives: number;
  bonusLifeGiven: boolean;
  outcome: "playing" | "lost";
  random: () => number;
}

export const STEP_MS = 10;
export function createState(random?: () => number): GameState;
export function queueHop(state: GameState, dir: Direction): void;
export function step(state: GameState): void; // avanza STEP_MS
export function speedMult(level: number): number;
export function frogTimeMs(level: number): number;
export function isSupported(state: GameState, x: number, row: number): boolean;
export function objectXs(lane: Lane): number[]; // x izquierda de cada objeto
```

Definición en el registro:

| Id        | `initialStats`                     | `controls`                                 |
| --------- | ---------------------------------- | ------------------------------------------ |
| `ranaria` | `{ score: 0, lives: 3, level: 1 }` | "Salta con las flechas o con W, A, S y D." |

**`GameStats`:** usa `score`, `level` (ronda) y `lives`. No hace falta ningún campo nuevo: los nenúfares ocupados y el tiempo ya se ven en el canvas, en la fila 14. `onStats` se llama al empezar y cada vez que cambia `score`, `lives` o `level`.

Ficheros:

| Fichero                        | Contenido                                                                  |
| ------------------------------ | -------------------------------------------------------------------------- |
| `lib/games/ranaria/lanes.ts`   | Tabla de carriles de 3.2 y ciclo de tortugas                               |
| `lib/games/ranaria/state.ts`   | Estado y reglas: saltos, arrastre, muertes, metas, mosca, puntos           |
| `lib/games/ranaria/input.ts`   | Listener de `keydown`, `preventDefault` y `destroy` idempotente            |
| `lib/games/ranaria/palette.ts` | Colores y brillo                                                           |
| `lib/games/ranaria/sprites.ts` | Dibujo de rana, vehículos, troncos, tortugas, mosca, papilla y salpicadura |
| `lib/games/ranaria/engine.ts`  | `createRanariaEngine`: bucle, dibujo, pausa y callbacks                    |
| `lib/games/registry.ts`        | Definición `ranaria`                                                       |
| `supabase/migrations/`         | `update_ranaria_texts`                                                     |
| `games-catalog.md`             | Descripción corta nueva de `ranaria`                                       |

---

## 6. Motor y presentación

**Bucle**

- `requestAnimationFrame`. `dt` del frame limitado a 50 ms. El primer frame y el primero tras reanudar usan `dt` 0.
- Simulación de paso fijo: un acumulador ejecuta `step()` cada 10 ms y conserva el sobrante. El dibujo interpola solo el salto de la rana. Con la misma semilla y las mismas teclas en los mismos pasos, el resultado es idéntico.
- `pause()` congela simulación, animaciones y relojes. `resume()` sigue sin saltos. `destroy()` cancela el bucle y quita listeners, y es idempotente.
- Tras `onGameOver` el bucle se detiene. `resume` no lo reinicia y un cambio de tamaño redibuja el último fotograma.
- El canvas se ajusta a su tamaño CSS con `devicePixelRatio`, como los demás motores, y mantiene el espacio lógico de 800×600.

**Estilo visual** (fondo `#000`, colores del tema)

| Elemento                  | Color / forma                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Cielo (fila 0)            | `#05060f` con 12 estrellas fijas de 2 u                                                                                         |
| Seto de la orilla         | `#05452c` relleno, borde `#00ff88`                                                                                              |
| Nenúfares                 | Círculo `#00ff88` con muesca; ocupado: rana sentada; con mosca: punto `#f5ff00` con alas                                        |
| Río                       | `#03102a` con ondas `#00f5ff` al 25 % que se desplazan con el carril                                                            |
| Troncos                   | Rectángulo redondeado `#ff8c1a` con vetas `#d99a5b`                                                                             |
| Tortugas                  | Óvalos `#00c46a` con borde `#7dff4d`; buceando, parpadeo y alfa 0,4                                                             |
| Mediana y acera           | `#1a0b2e` con borde `#b14dff`                                                                                                   |
| Carretera                 | `#0b0b14` con líneas discontinuas `#ff006e` al 50 % entre carriles                                                              |
| Coche amarillo / rosa     | `#f5ff00` / `#ff4d8d`, faros blancos hacia su dirección                                                                         |
| Tractor                   | `#00f5ff`                                                                                                                       |
| Bólido                    | `#ffffff` con estela `#ff006e`                                                                                                  |
| Camión                    | Cabina `#b14dff`, caja `#ff006e`                                                                                                |
| Rana                      | Cuerpo `#00ff88`, ojos blancos, orientada hacia su último salto                                                                 |
| Papilla                   | Mancha de 8 gotas `#00ff88` y `#ff006e` que se aplana en 700 ms                                                                 |
| Barra de tiempo (fila 14) | Ancho proporcional a `timeLeftMs / T`. `#00ff88`; `#f5ff00` por debajo de 10 s; `#ff006e` por debajo de 5 s, parpadeando a 4 Hz |

- Brillo con `shadowBlur` 10 solo en rana, vehículos y bordes de zona, no en cada onda.
- Con `prefers-reduced-motion` no hay parpadeo de la barra ni crecimiento del salto. Las tortugas siguen marcando el buceo con alfa, sin parpadear.
- El canvas no repite puntuación, vidas ni ronda: los muestra la barra del reproductor.

---

## 7. Catálogo

Se reutiliza la fila existente `ranaria` (hoy una maqueta sin motor). Fila de `games-catalog.md`:

| id        | Título  | Categoría | Color | Descripción                                   |
| --------- | ------- | --------- | ----- | --------------------------------------------- |
| `ranaria` | RANARIA | ARCADE    | green | Cruza tráfico y río sin acabar hecho papilla. |

Descripción larga: "Salta casilla a casilla entre coches, camiones y bólidos, y cruza el río sobre troncos y tortugas que se sumergen. Llena los cinco nenúfares antes de que se agote el tiempo: cada ronda todo va más rápido."

Migración `update_ranaria_texts` (versión la que asigne el MCP de Supabase):

```sql
-- Textos de RANARIA según el juego real (spec game jam ranaria-arcade).
update public.games
set
  short_description = 'Cruza tráfico y río sin acabar hecho papilla.',
  long_description = 'Salta casilla a casilla entre coches, camiones y bólidos, y cruza el río sobre troncos y tortugas que se sumergen. Llena los cinco nenúfares antes de que se agote el tiempo: cada ronda todo va más rápido.'
where id = 'ranaria';
```

No cambia el esquema. `title`, `category`, `cover` (`cover-rana`), `color` y `sort_order` no cambian. Las puntuaciones usan la tabla `scores` existente con `game_id = 'ranaria'`.

---

## 8. Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Client Components y de `cacheComponents` (Next 16), y revisar `lib/games/serpentina/engine.ts` como modelo de bucle, escalado y final.

1. Crear `lanes.ts` con la tabla de 3.2 y `objectXs`. Verificación: `npx tsc --noEmit` sin errores; para cada carril, todo `x` cumple `−w ≤ x < loop − w` y `loop ≥ 760 + w`.
2. Crear `state.ts` con `createState`, `queueHop`, `step`, saltos, ajuste a columna, arrastre y soporte. Verificación: `npx tsc --noEmit`; un script temporal fuera del repositorio coloca la rana sobre el tronco de la fila 4 y comprueba que avanza 0,7 u por paso a `mult 1`.
3. Añadir muertes, temporizador, metas, mosca, rondas, puntuación y vida extra. Verificación: el script temporal reproduce cada causa de muerte de 3.4, una ronda completa con mosca y la vida extra, con los puntos esperados de 3.6.
4. Crear `input.ts`. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
5. Crear `engine.ts` con bucle de paso fijo, callbacks, pausa, final y dibujo con rectángulos simples. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
6. Registrar `ranaria` en `lib/games/registry.ts`. Verificación: se juega en `/juegos/ranaria/jugar` y la barra muestra Puntuación, Vidas y Nivel.
7. Con `/frontend-design`, crear `palette.ts` y `sprites.ts` con el estilo de 6. Verificación: captura en `.playwright-screenshots/ranaria-arcade.png`; se distinguen los 10 tipos de objeto y los 3 estados de las tortugas.
8. Escribir y aplicar la migración `update_ranaria_texts` y actualizar `games-catalog.md`. Verificación: biblioteca y `/juegos/ranaria` muestran los textos nuevos tras reiniciar el servidor.
9. Pasada final de build. Verificación: `npm run build` sin errores, también con las variables de Supabase vacías.

---

## 9. Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores, también con las variables de Supabase vacías.
- [ ] `npx tsc --noEmit` sin errores y `npm run lint` sin errores ni avisos nuevos.

**Juego**

- [ ] Al entrar, la rana está en la acera (fila 13, columna 9), el tráfico ya se mueve, 0 puntos, 3 vidas, nivel 01 y barra de tiempo llena de 30 s.
- [ ] Cada pulsación de flecha o WASD hace un único salto de 1 casilla en 100 ms; mantener la tecla no salta más.
- [ ] Dos pulsaciones rápidas dan dos saltos; tres dan dos.
- [ ] No se puede bajar desde la acera ni salir por los lados saltando.
- [ ] Cada fila nueva hacia arriba suma 10; volver atrás y subir otra vez no suma.
- [ ] Un vehículo que toca la rana la deja hecha papilla y resta 1 vida.
- [ ] Caer al agua, salir por un borde subida a un tronco o quedarse en una tortuga sumergida la ahoga.
- [ ] Sobre un tronco o tortuga la rana se desplaza con él; al saltar a la mediana queda alineada a una columna.
- [ ] Las tortugas buceadoras parpadean 1 s antes de sumergirse y sumergidas no sostienen a la rana.
- [ ] Llegar al seto fuera de un nenúfar, o a uno ocupado, mata a la rana.
- [ ] Ocupar un nenúfar suma `50 + 10·floor(segundosRestantes·2)`, y 200 más si tenía mosca.
- [ ] Llenar los 5 nenúfares suma 1.000, muestra `RONDA 2`, vacía los nenúfares y sube el nivel.
- [ ] En la ronda 2 los carriles van 1,15 veces más rápido y el tiempo es de 28 s; en la ronda 3 bucean 2 grupos por carril de tortugas.
- [ ] Al agotarse el tiempo la rana muere.
- [ ] Al llegar a 10.000 puntos se gana 1 vida, solo una vez.
- [ ] Con la misma semilla y la misma secuencia de teclas por paso, dos ejecuciones de `state.ts` dan la misma puntuación.
- [ ] El navegador no pide imágenes, fuentes ni sonidos para el juego.

**Plataforma**

- [ ] La barra muestra Jugador, Puntuación, Vidas y Nivel, sin Líneas ni Largo.
- [ ] Al perder la última vida se ve la animación de 700 ms y después "FIN DEL JUEGO" con la puntuación.
- [ ] "GUARDAR PUNTUACIÓN" crea una fila en `scores` con `game_id` `ranaria` y la marca aparece en el salón.
- [ ] "JUGAR DE NUEVO" empieza una partida limpia.
- [ ] PAUSA, `P`, `Escape`, ocultar la pestaña y cambiar de ventana congelan tráfico, río y temporizador; al reanudar nada salta.
- [ ] En pausa ninguna tecla mueve la rana.
- [ ] Flechas y Espacio no desplazan la página al jugar y funcionan normal fuera.
- [ ] Tras salir y volver tres veces hay un solo bucle y la misma velocidad.
- [ ] `rocas`, `caida`, `bloque-buster` y `serpentina` se juegan como antes.
- [ ] La consola no muestra errores ni warnings de React o de hidratación.

**Presentación**

- [ ] El canvas llena la pantalla a 375, 768 y 1280 px sin desbordar el ancho.
- [ ] Los nenúfares de las columnas 1 y 17 y la barra de tiempo no quedan tapados por el marco CRT.

---

## 10. Decisiones y riesgos

### Decisiones

- **Sí:** reutilizar el id `ranaria`. El catálogo ya promete este juego ("troncos a la deriva", "nenúfares", "tiempo") y así no hay duplicado.
- **No:** crear un id `frogger`. Sería una segunda rana en el catálogo.
- **Sí:** 19 columnas. Con un número impar, la rana sale centrada y los 5 nenúfares quedan simétricos.
- **Sí:** paso fijo de 10 ms y `random` inyectable. Las partidas son reproducibles y la puntuación se puede auditar contra la cota de 5.800 por ronda.
- **Sí:** puntuación clásica (10 por fila, 50 por meta, 10 por medio segundo, 1.000 por ronda, 200 por mosca). Premia avanzar rápido sin poder farmear.
- **Sí:** `lives` en lugar de un campo nuevo. Nenúfares y tiempo se ven en el canvas.
- **Sí:** ajustar a columna fuera del río. Mantiene el movimiento por casillas en la carretera.
- **Sí:** partida infinita con dificultad topada en la ronda 9. El récord mide cuánto aguantas a velocidad máxima.
- **No:** cocodrilos, serpientes, nutrias ni rana dama. Más contenido que no cambia el núcleo de reflejos.
- **No:** pantalla de inicio. La partida empieza sola, como en la plataforma.

### Riesgos

| Riesgo                                                                                        | Mitigación                                                                                                                                                    |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La propuesta B de la game jam también quiere el id `ranaria`                                  | Solo una puede usarlo. Si se elige B para `ranaria`, esta spec pasa a un id nuevo (`ranaria-clasica`) con migración `insert`, nueva portada y `sort_order` 9. |
| Carriles imposibles de cruzar en rondas altas (huecos más pequeños que el tiempo de reacción) | Los huecos no dependen de la ronda, solo la velocidad, con tope 2,2. Probar a mano la ronda 9 con un `level` inicial forzado en una copia temporal.           |
| El salto de 100 ms se siente lento o la cola de 1 salto se siente pegajosa                    | Constantes en `state.ts`; ajustar solo tras probar y anotar el cambio aquí.                                                                                   |
| Una tortuga sumergida bajo la rana se percibe como injusta                                    | 1 s de parpadeo previo y alfa 0,4 al bucear.                                                                                                                  |
| Morir por arrastre en el borde parece un fallo                                                | Animación de salpicadura en el borde, idéntica al ahogamiento.                                                                                                |
| `shadowBlur` en 30+ objetos baja los FPS                                                      | Brillo solo en rana, vehículos y bordes de zona.                                                                                                              |
| La caché sigue mostrando los textos antiguos de `ranaria`                                     | Reiniciar en desarrollo. En producción pueden tardar 1 h.                                                                                                     |
| La maqueta de `main` guardó marcas simuladas de `ranaria`                                     | Contar sus filas al terminar. Borrarlas solo con confirmación explícita.                                                                                      |
