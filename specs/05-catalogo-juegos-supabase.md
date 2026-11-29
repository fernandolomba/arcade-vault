# SPEC 05 — Catálogo de juegos en Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03
> **Fecha:** 2026-11-29
> **Objetivo:** Crear la tabla `games` en Supabase y hacer que todas las pantallas lean de ella el catálogo que hoy está fijo en `lib/games.ts`.

---

## Por qué existe esta spec

El catálogo es un array en el código. El leaderboard de la SPEC 06 necesita que cada puntuación apunte a un juego en la base de datos.

Es la primera tabla del proyecto. Fija cómo se versionan las migraciones, cómo se generan los tipos y cómo se leen datos con `cacheComponents`.

---

## Alcance

**Dentro:**

- Migración que crea `public.games`, con RLS de solo lectura y los 8 juegos actuales.
- Ficheros SQL versionados en `supabase/migrations/`, aplicados con el MCP de Supabase.
- Tipos generados en `lib/supabase/database.types.ts`.
- Cliente de Supabase sin cookies en `lib/supabase/public.ts`, para lecturas cacheables.
- Acceso al catálogo en `lib/games-data.ts`, cacheado durante horas.
- Home, biblioteca, detalle, reproductor y salón leyendo el catálogo de la base de datos.
- Aviso de "no disponible" y estado de carga, diseñados con `/frontend-design`.
- Eliminar el array `GAMES` y `getGame` de `lib/games.ts`.

**Fuera de alcance (para otras specs):**

- Tabla de puntuaciones, guardado, ranking y estadísticas reales (SPEC 06).
- Calcular `best` y `plays`; aquí se copian como valores fijos (SPEC 06).
- Crear, editar o borrar juegos desde la interfaz.
- Autenticación.
- Invalidar la caché del catálogo bajo demanda.
- Portadas en Supabase Storage; `cover` sigue siendo una clase CSS.
- Catálogo local de respaldo.
- Implementar la SPEC 04 (Rocas).
- Tests automatizados.

---

## Modelo de datos

Tabla `public.games`:

| Columna             | Tipo          | Reglas                                                      |
| ------------------- | ------------- | ----------------------------------------------------------- |
| `id`                | `text`        | Clave primaria, slug en kebab-case (`check`)                |
| `title`             | `text`        | No nulo                                                     |
| `short_description` | `text`        | No nulo                                                     |
| `long_description`  | `text`        | No nulo                                                     |
| `category`          | `text`        | No nulo, `check` en `ARCADE`, `PUZZLE`, `SHOOTER`, `VERSUS` |
| `cover`             | `text`        | No nulo, clase CSS de la portada                            |
| `color`             | `text`        | No nulo, `check` en `cyan`, `magenta`, `yellow`, `green`    |
| `best`              | `integer`     | No nulo, provisional hasta la SPEC 06                       |
| `plays`             | `text`        | No nulo, provisional hasta la SPEC 06                       |
| `sort_order`        | `integer`     | No nulo y único, conserva el orden actual (1 a 8)           |
| `created_at`        | `timestamptz` | No nulo, por defecto `now()`                                |

Permisos:

- RLS activado.
- Política de `select` para `anon` y `authenticated`.
- `grant select` explícito a esos dos roles.
- Sin permisos de `insert`, `update` ni `delete` para ellos.

Código:

```ts
// lib/games.ts (solo tipos y constantes; importable desde el cliente)
export type Category = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type AccentColor = "cyan" | "magenta" | "yellow" | "green";
export interface Game {
  id: string;
  title: string;
  short: string;
  long: string;
  cat: Category;
  cover: string;
  color: AccentColor;
  best: number;
  plays: string;
}
export const CATS: ("TODOS" | Category)[];

// lib/data-result.ts
export type DataResult<T> = { ok: true; data: T } | { ok: false };

// lib/supabase/public.ts
export function createPublicClient(); // SupabaseClient<Database>; lanza Error si falta la configuración

// lib/games-data.ts (solo servidor)
export async function getGames(): Promise<DataResult<Game[]>>; // ordenado por sort_order
export async function getGame(id: string): Promise<DataResult<Game | null>>; // null si no existe
```

Convenciones:

- La interfaz `Game` no cambia. La traducción de columnas a `Game` se hace solo en `lib/games-data.ts`.
- `getGames` usa `"use cache"`. Un resultado correcto lleva `cacheLife("hours")` y un fallo lleva `cacheLife("seconds")`.
- `getGames` no lanza errores: devuelve `{ ok: false }`.
- Una tabla vacía se trata como `{ ok: false }`.
- `getGame` filtra el resultado de `getGames`. No hace otra consulta.
- `createPublicClient` no guarda sesión ni lee cookies, y corta cada petición a los 5 s.
- Todo componente que lee el catálogo queda dentro de un `<Suspense>`.
- Los textos del catálogo se copian de `lib/games.ts` tal como estén al implementar.
- Cada fichero de `supabase/migrations/` usa la versión y el nombre que muestre la lista de migraciones del proyecto.

Comportamiento cuando el catálogo no está disponible:

| Pantalla             | Qué se muestra                                          |
| -------------------- | ------------------------------------------------------- |
| `/`                  | La página completa, con el aviso en lugar del carril    |
| `/biblioteca`        | La cabecera y el aviso en lugar de filtros y cuadrícula |
| `/juegos/[id]`       | El aviso, no la página de "no encontrado"               |
| `/juegos/[id]/jugar` | El aviso, sin reproductor                               |
| `/salon`             | La cabecera y el aviso                                  |

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de `use cache`, `cacheLife`, caché, streaming y `generateStaticParams` (Next 16). Consultar la guía vigente de Supabase sobre RLS y permisos de la Data API.

1. Escribir la migración `create_games` en `supabase/migrations/`, con tabla, permisos y las 8 filas, y aplicarla. Verificación: la tabla tiene 8 filas y los avisos de seguridad de Supabase no señalan `games`.
2. Generar `lib/supabase/database.types.ts` y usar el tipo `Database` en `client.ts` y `server.ts`. Verificación: `npx tsc --noEmit` sin errores.
3. Crear `lib/supabase/public.ts`. Verificación: `npx tsc --noEmit` sin errores.
4. Crear `lib/data-result.ts` y `lib/games-data.ts`. `GAMES` sigue en `lib/games.ts`. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
5. Con `/frontend-design`, crear `components/unavailable-notice.tsx` y `components/loading-block.tsx`. Verificación: `npm run lint` sin errores.
6. Biblioteca: `app/biblioteca/page.tsx` obtiene el catálogo y `components/library.tsx` lo recibe por la prop `games`. Verificación: búsqueda y categorías funcionan como antes.
7. Home: el carril de `app/page.tsx` usa `getGames`. Verificación: muestra los mismos 6 juegos en el mismo orden.
8. Detalle y reproductor: usar `getGame`, quitar `generateStaticParams`, esperar `params` dentro de `<Suspense>` y mantener `generateMetadata`. Verificación: `/juegos/caida` y `/juegos/caida/jugar` funcionan y `/juegos/no-existe` muestra "no encontrado".
9. Salón: `app/salon/page.tsx` obtiene el catálogo y `components/hall-of-fame.tsx` lo recibe por la prop `games`. Verificación: aparecen las 8 pestañas en orden.
10. Eliminar `GAMES` y `getGame` de `lib/games.ts`. Verificación: `npm run build` termina, con y sin `.env.local`.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores y `npm run lint` queda limpio.
- [ ] `npx tsc --noEmit` termina sin errores.
- [ ] `npm run build` termina sin errores y sin `.env.local`.

**Base de datos**

- [ ] `public.games` tiene 8 filas con los mismos id y textos que tenía `lib/games.ts`.
- [ ] `supabase/migrations/` está en git y coincide con la lista de migraciones del proyecto.
- [ ] Con la clave publishable se puede leer `games`.
- [ ] Con la clave publishable, insertar, actualizar o borrar en `games` falla.
- [ ] Los avisos de seguridad de Supabase no señalan `games`.

**Aplicación**

- [ ] `lib/games.ts` no contiene datos de juegos.
- [ ] La biblioteca muestra los 8 juegos y filtra por texto y categoría.
- [ ] La home muestra los 6 primeros juegos.
- [ ] El detalle y el reproductor funcionan para los 8 id.
- [ ] El salón muestra 8 pestañas y abre en "BLOQUE BUSTER".
- [ ] `/juegos/no-existe` y `/juegos/no-existe/jugar` muestran "no encontrado".
- [ ] El título de la pestaña del detalle sigue siendo `<TÍTULO> · Arcade Vault`.
- [ ] Un juego insertado a mano en `games` aparece tras reiniciar el servidor, sin tocar código.

**Fallos**

- [ ] Sin `.env.local`, las cinco pantallas muestran lo indicado en la tabla de comportamiento.
- [ ] Con una clave inválida ocurre lo mismo y no se ve ningún mensaje técnico.
- [ ] Al restaurar la configuración y reiniciar, el catálogo vuelve a verse.
- [ ] La consola del navegador no muestra errores ni warnings de React o de hidratación.

---

## Decisiones

- **Sí:** el catálogo vive en Supabase y sustituye a `lib/games.ts`.
- **No:** tabla `games` solo como referencia para puntuaciones. Habría dos fuentes del mismo dato.
- **No:** catálogo local de respaldo. Habría que mantenerlo sincronizado.
- **Sí:** aviso de "no disponible" cuando falla la lectura.
- **Sí:** SQL en `supabase/migrations/` y tipos generados.
- **No:** migraciones solo en remoto. El esquema quedaría fuera de git.
- **Sí:** catálogo cacheado durante horas. Cambia muy poco.
- **Sí:** los fallos se cachean solo segundos. Un corte breve no queda fijado durante horas.
- **Sí:** cliente sin cookies para el catálogo. `use cache` no permite leer `cookies()`.
- **Sí:** quitar `generateStaticParams`. Con `cacheComponents` no admite una lista vacía y el build dependería de Supabase.
- **Sí:** `best` y `plays` pasan a la tabla de forma provisional. La interfaz no cambia en esta spec.
- **Sí:** dividir el trabajo en SPEC 05 (catálogo) y SPEC 06 (leaderboard).

Esta spec sustituye de SPEC 03, para `/` y `/biblioteca` sin variables de entorno, la carga con normalidad: ahora cargan con el aviso en el catálogo.

Si la SPEC 04 se implementa después, su cambio de descripción de "rocas" se hace con una migración, no en `lib/games.ts`.

---

## Riesgos

| Riesgo                                                                              | Mitigación                                                                               |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| El build falla o se cuelga al leer Supabase durante el prerenderizado               | Sin errores lanzados, corte a los 5 s y criterio de build sin `.env.local`.              |
| Una entrada de vida corta en `generateMetadata` provoca un error de ruta bloqueante | Comprobar en el paso 8 con y sin configuración, siguiendo la guía de `generateMetadata`. |
| Sin `generateStaticParams` las rutas de juego dejan de prerenderizarse              | Aceptado. El catálogo sigue cacheado.                                                    |
| Un juego nuevo usa una clase `cover` que no existe                                  | Fuera de la interfaz; quien lo inserta debe añadir antes la clase en `app/globals.css`.  |
| Un proyecto de Supabase no concede acceso automático a tablas nuevas                | `grant select` explícito en la migración.                                                |
| La migración se aplica sobre el proyecto remoto                                     | Revisar el SQL antes de aplicarlo; solo crea objetos nuevos.                             |

---

## Qué **no** está en esta spec

- Puntuaciones, ranking y estadísticas reales.
- Administración del catálogo.
- Autenticación.
- Portadas en Storage.
- Catálogo local de respaldo.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
