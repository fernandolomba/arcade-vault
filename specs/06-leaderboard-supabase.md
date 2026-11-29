# SPEC 06 — Leaderboard real con Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03, SPEC 05
> **Fecha:** 2026-11-29
> **Objetivo:** Guardar las puntuaciones en Supabase y mostrar con ellas los rankings y estadísticas del salón, el detalle, la biblioteca y la home.

---

## Por qué existe esta spec

Todos los rankings son inventados: `seededScores`, `RECENT_SCORES`, `TOP_PLAYERS`, `best` y `plays`.

Las puntuaciones se escriben en `localStorage["av_scores"]` y nadie las lee.

---

## Alcance

**Dentro:**

- Migraciones de la tabla `public.scores` y la vista `public.game_stats`, con RLS.
- Guardado desde el modal "FIN DEL JUEGO" con una Server Action.
- Estados de guardando, guardado y error con reintento en el modal.
- Salón: pestañas por juego, podio, tabla de 12 filas y "TU MEJOR MARCA".
- Detalle: panel "MEJORES PUNTUACIONES" con 10 filas.
- Home: 7 últimas puntuaciones y 5 mejores marcas de cualquier juego.
- "Mejor global" y "Partidas" del detalle, y el récord de las tarjetas de la biblioteca, calculados.
- Estados vacíos, de carga y de "no disponible", diseñados con `/frontend-design`.
- Eliminar `av_scores`, `seededScores`, `RECENT_SCORES`, `TOP_PLAYERS` y las columnas `games.best` y `games.plays`.

**Fuera de alcance (para otras specs):**

- Autenticación y asociación de puntuaciones a usuarios.
- Protección contra trampas, validación de partidas y límite de peticiones.
- Realtime.
- Contar partidas que no se guardan.
- Ranking por periodos (hoy, semana) o suma de varios juegos.
- Paginación del ranking.
- Editar, borrar o moderar puntuaciones desde la interfaz.
- Migrar las puntuaciones guardadas en `localStorage`.
- Cambiar los textos fijos de la home, como "MILES DE PARTIDAS".
- Juegos reales (SPEC 04 y siguientes).
- Tests automatizados.

---

## Modelo de datos

Tabla `public.scores`:

| Columna       | Tipo          | Reglas                                                                                |
| ------------- | ------------- | ------------------------------------------------------------------------------------- |
| `id`          | `bigint`      | Clave primaria, `generated always as identity`                                        |
| `game_id`     | `text`        | No nulo, referencia `games.id`                                                        |
| `player_name` | `text`        | No nulo, de 1 a 10 caracteres, en mayúsculas y sin espacios en los extremos (`check`) |
| `score`       | `integer`     | No nulo, entre 0 y 10000000 (`check`)                                                 |
| `created_at`  | `timestamptz` | No nulo, por defecto `now()`                                                          |

Índices: `(game_id, score desc, created_at, id)`, `(score desc, created_at, id)` y `(created_at desc)`.

Permisos:

- RLS activado, con `select` e `insert` para `anon` y `authenticated`.
- El `insert` se concede solo sobre `game_id`, `player_name` y `score`.
- La política de `insert` repite el rango de `score`.
- Sin `update` ni `delete`.

Vista `public.game_stats`, con `security_invoker = true` y solo lectura:

| Columna   | Contenido                                     |
| --------- | --------------------------------------------- |
| `game_id` | Id de cada juego, tenga o no puntuaciones     |
| `plays`   | Número de puntuaciones guardadas              |
| `best`    | Puntuación máxima, o `null` si no hay ninguna |

La tabla y la vista nacen vacías de datos de ejemplo.

Código:

```ts
// lib/games.ts: Game pierde `best` y `plays`

// lib/scores.ts (importable desde el cliente)
export interface ScoreRow {
  id: number;
  rank: number;
  gameId: string;
  name: string;
  score: number;
  createdAt: string; // ISO 8601
}
export interface GameScoreStats {
  plays: number;
  best: number | null;
}
export interface ScoreInput {
  gameId: string;
  name: string;
  score: number;
}
export function normalizePlayerName(raw: string): string;
export function parseScoreInput(input: ScoreInput): ScoreInput | null;

// lib/scores-data.ts (solo servidor)
export async function getTopScores(
  gameId: string,
  limit: number,
): Promise<DataResult<ScoreRow[]>>;
export async function getBestScores(
  limit: number,
): Promise<DataResult<ScoreRow[]>>;
export async function getRecentScores(
  limit: number,
): Promise<DataResult<ScoreRow[]>>;
export async function getGameStats(): Promise<
  DataResult<Record<string, GameScoreStats>>
>;

// app/actions/scores.ts ("use server")
export type SaveScoreResult =
  { ok: true } | { ok: false; error: "invalid" | "unavailable" };
export async function saveScore(input: ScoreInput): Promise<SaveScoreResult>;
```

Convenciones:

- Cada partida guardada es una fila. Un mismo nombre puede repetirse en un ranking.
- Orden del ranking: `score` descendente, después `created_at` ascendente y después `id`. A igualdad de puntos gana la marca más antigua.
- `normalizePlayerName` recorta, pasa a mayúsculas, limita a 10 caracteres y vuelve a recortar.
- Un nombre vacío no es válido. El modal no permite guardarlo.
- `saveScore` valida en el servidor e inserta con `createPublicClient`. Un juego inexistente devuelve `invalid`.
- Las lecturas de puntuaciones no se cachean: llaman a `await connection()` antes de cualquier `try/catch` y van dentro de `<Suspense>`.
- Las lecturas no lanzan errores: devuelven `{ ok: false }`.
- Las fechas se muestran como `dd/mm/aaaa` en UTC.
- El tiempo relativo es "ahora", "hace N min", "hace N h" o "hace N d", y se calcula en el servidor.
- El color de cada fila de la home es el `color` de su juego.

Qué muestra cada bloque:

| Bloque                      | Con datos                        | Sin datos                  | Si falla      |
| --------------------------- | -------------------------------- | -------------------------- | ------------- |
| Podio del salón             | Las 3 primeras marcas            | Huecos con "—"             | Aviso         |
| Tabla del salón             | Hasta 12 marcas                  | "SÉ EL PRIMERO EN PUNTUAR" | Aviso         |
| "TU MEJOR MARCA"            | Mejor marca y rango real         | No se muestra              | No se muestra |
| Panel del detalle           | Hasta 10 marcas                  | "SÉ EL PRIMERO EN PUNTUAR" | Aviso         |
| Últimas puntuaciones (home) | Hasta 7, la más reciente primero | "SÉ EL PRIMERO EN PUNTUAR" | Aviso         |
| Top 5 marcas (home)         | Hasta 5, con el nombre del juego | "SÉ EL PRIMERO EN PUNTUAR" | Aviso         |
| "Mejor global"              | Puntuación máxima                | "—"                        | "—"           |
| "Partidas"                  | Número de marcas                 | 0                          | "—"           |
| Récord en las tarjetas      | Puntuación máxima                | "—"                        | "—"           |

"TU MEJOR MARCA" busca las filas cuyo `player_name` coincide con el nombre normalizado de `av_user`. Se consulta desde el navegador con `lib/supabase/client.ts`. Solo aparece con sesión iniciada.

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Server Actions, `connection`, streaming y revalidación (Next 16). Consultar la guía vigente de Supabase sobre RLS y vistas.

1. Escribir y aplicar la migración `create_scores` en `supabase/migrations/`, con tabla, índices, vista y permisos. Regenerar `database.types.ts`. Verificación: avisos de seguridad sin entradas para `scores` ni `game_stats`.
2. Añadir a `lib/scores.ts` los tipos, `normalizePlayerName` y `parseScoreInput`, sin quitar todavía `seededScores`. Verificación: `npx tsc --noEmit` sin errores.
3. Crear `app/actions/scores.ts` con `saveScore`. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
4. Con `/frontend-design`, conectar el modal de `components/game-player.tsx` a la acción, con guardando, guardado y error. Verificación: una partida guardada aparece como fila en `scores`.
5. Eliminar `saveScore` de `components/session-provider.tsx` y `appendScore`, `SavedScore` y `SCORES_KEY` de `lib/session.ts`. Verificación: guardar ya no escribe `av_scores`.
6. Crear `lib/scores-data.ts`. Verificación: `npx tsc --noEmit` sin errores.
7. Con `/frontend-design`, crear el estado vacío del ranking en `components/empty-scores.tsx`. Verificación: `npm run lint` sin errores.
8. Detalle: panel de mejores puntuaciones, "Mejor global" y "Partidas" con datos reales, cada uno en `<Suspense>`. Verificación: coinciden con la tabla `scores`.
9. Salón: `app/salon/page.tsx` carga las 12 mejores de cada juego y `components/hall-of-fame.tsx` las recibe por props. Verificación: cambiar de pestaña muestra las marcas de ese juego.
10. Salón: calcular "TU MEJOR MARCA" desde el navegador al cambiar de pestaña o de sesión. Verificación: el rango coincide con la posición en la tabla.
11. Biblioteca: pasar las estadísticas a `Library` y `GameCard`. Verificación: el récord coincide con la mejor marca.
12. Home: sustituir `RECENT_SCORES` y `TOP_PLAYERS`, renombrar "TOP JUGADORES · HOY" a "TOP 5 MARCAS" y borrar esas constantes de `lib/home.ts`. Verificación: una marca nueva aparece la primera en últimas puntuaciones.
13. Quitar `seededScores`, quitar `best` y `plays` de `Game` y de `lib/games-data.ts`, y aplicar la migración `drop_games_fake_stats`. Regenerar los tipos y reiniciar el servidor. Verificación: `npm run build` termina sin errores.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores y `npm run lint` queda limpio.
- [ ] `npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores y sin `.env.local`.

**Base de datos**

- [ ] Con la clave publishable se puede leer e insertar en `scores`.
- [ ] Con la clave publishable, actualizar o borrar en `scores` falla.
- [ ] Un insert directo con `score` negativo o mayor que 10000000 falla.
- [ ] Un insert directo con nombre vacío, de 11 caracteres o en minúsculas falla.
- [ ] Un insert directo que fija `created_at` falla.
- [ ] Un insert con un `game_id` inexistente falla.
- [ ] `games` ya no tiene las columnas `best` ni `plays`.
- [ ] Los avisos de seguridad de Supabase no señalan `scores` ni `game_stats`.

**Guardado**

- [ ] "GUARDAR PUNTUACIÓN" crea exactamente una fila con el juego, el nombre y los puntos de la partida.
- [ ] Mientras guarda, el botón está deshabilitado y un doble clic no crea dos filas.
- [ ] Con el campo de iniciales vacío no se puede guardar.
- [ ] Si Supabase falla, el modal muestra el error, conserva el nombre y permite reintentar.
- [ ] "JUGAR DE NUEVO" deja el modal siguiente listo para guardar otra vez.
- [ ] Guardar no escribe `localStorage["av_scores"]`.

**Rankings**

- [ ] Con `scores` vacía, cada bloque muestra lo indicado en la columna "Sin datos".
- [ ] Con 1 o 2 marcas, el podio muestra huecos en las posiciones libres.
- [ ] Salón y detalle ordenan por puntos y, a igualdad, por antigüedad.
- [ ] Dos partidas con el mismo nombre aparecen como dos filas.
- [ ] Tras guardar y navegar al salón, al detalle, a la biblioteca o a la home, la marca se ve sin recargar la página.
- [ ] "TU MEJOR MARCA" aparece con la sesión cuyo nombre tiene marcas, con su rango real, incluso fuera de las 12 primeras.
- [ ] "TU MEJOR MARCA" no aparece sin sesión o sin marcas en ese juego.
- [ ] El top 5 de la home indica el juego de cada marca.
- [ ] "Partidas" es igual al número de filas del juego.

**Fallos y limpieza**

- [ ] Sin `.env.local`, las pantallas muestran el aviso de la SPEC 05 sin romperse.
- [ ] Si fallan solo las puntuaciones, el catálogo se ve y cada bloque muestra la columna "Si falla".
- [ ] No quedan referencias a `seededScores`, `RECENT_SCORES`, `TOP_PLAYERS` ni `av_scores` en `app/`, `components/` o `lib/`.
- [ ] A 375 px y 1280 px no hay scroll horizontal en las pantallas afectadas.
- [ ] La consola del navegador no muestra errores ni warnings de React o de hidratación.

---

## Decisiones

- **Sí:** cualquiera puede guardar, sin autenticación, con restricciones en la base de datos. La autenticación irá en otra spec.
- **No:** autenticación anónima de Supabase ni auth completa como requisito previo.
- **Sí:** Server Action para guardar. Valida y devuelve un resultado claro al modal.
- **No:** insertar desde el navegador. La acción no sustituye a RLS, porque la clave pública permite insertar directamente.
- **Sí:** ranking con todas las partidas. Sin auth, las iniciales no identifican a nadie.
- **No:** solo la mejor marca por nombre.
- **Sí:** solo datos reales y estados vacíos. **No:** sembrar marcas ficticias.
- **Sí:** top 5 de marcas de cualquier juego. **No:** suma por nombre ni ranking por número de partidas.
- **Sí:** retirar "· HOY" del título del top. El ranking es histórico.
- **Sí:** "TU MEJOR MARCA" por nombre de sesión. Es aproximado hasta que haya auth.
- **Sí:** puntuaciones leídas en cada visita y catálogo cacheado.
- **Sí:** "Partidas" cuenta marcas guardadas. **No:** contador de toda partida jugada.
- **Sí:** eliminar `av_scores`. Lo ya guardado en navegadores no se migra ni se borra.
- **Sí:** independiente de la SPEC 04. Las puntuaciones simuladas también se guardan.
- **Sí:** el salón carga las 8 tablas en el servidor. Las pestañas responden al instante y son pocos datos.
- **Sí:** columnas fijas `best` y `plays` fuera de `games`. Se calculan en `game_stats`.

Esta spec sustituye de SPEC 01 y SPEC 02 los datos ficticios de puntuaciones y el guardado en `localStorage`.

Si la SPEC 04 se implementa después, "GUARDAR PUNTUACIÓN" escribe en `scores` y no en `av_scores`.

---

## Riesgos

| Riesgo                                                                         | Mitigación                                                                                |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Cualquiera puede inventar puntuaciones o llenar la tabla                       | Restricciones de rango y nombre. El resto queda para la spec de autenticación.            |
| Nombres ofensivos visibles para todos                                          | Aceptado en esta fase; se borran a mano en la base de datos.                              |
| Las puntuaciones simuladas ensucian el ranking                                 | Vaciar `scores` antes de publicar o al llegar los juegos reales.                          |
| El router del cliente reutiliza una pantalla ya visitada y no muestra la marca | Criterio específico; si ocurre, llamar a `refresh()` de `next/cache` en la Server Action. |
| `connection()` dentro de un `try/catch` rompe el prerenderizado                | Llamarlo siempre antes y comprobar el build.                                              |
| La caché del catálogo conserva una forma antigua al quitar `best` y `plays`    | El paso 13 cambia primero el código y reinicia el servidor.                               |
| La vista salta la RLS de las tablas                                            | `security_invoker = true` y revisión de avisos de seguridad.                              |
| Borrar columnas en el proyecto remoto no tiene vuelta atrás                    | Solo contienen valores ficticios y se borran en el último paso.                           |

---

## Qué **no** está en esta spec

- Autenticación y protección contra trampas.
- Realtime.
- Rankings por periodo, globales por jugador o paginados.
- Moderación de puntuaciones.
- Migración de datos locales.
- Juegos reales.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
