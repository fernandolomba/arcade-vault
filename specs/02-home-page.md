# SPEC 02 — Home page (landing)

> **Estado:** Aprovado
> **Depende de:** SPEC 01
> **Fecha:** 2026-11-25
> **Objetivo:** Implementar en `/` la home de Arcade Vault fiel al `home.jsx` del prototipo, con sus siete bloques y datos de ejemplo, moviendo la Biblioteca a `/biblioteca`.

---

## Por qué existe esta spec

El prototipo nuevo añade una landing que SPEC 01 no contemplaba, y esa landing pasa a ocupar `/`.

Los ficheros descargados en `references/` tienen los nombres cruzados. Esta es su correspondencia real:

| Fichero en `references/`           | Contenido real                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `home (2).jsx`                     | `nav.jsx` (**no** es la home)                                                   |
| `about (2).jsx`                    | Hoja de estilos nueva, incluye los estilos de la home                           |
| `download (1) (2)`                 | `about.jsx`                                                                     |
| `nav (2).jsx`                      | HTML autocontenido con todo el prototipo, **incluido el `home.jsx` verdadero**  |
| `styles (2).css`                   | Fichero `.DS_Store` de macOS                                                    |
| `arcade-vault-standalone (2).html` | Imagen WebP                                                                     |

---

## Alcance

**Dentro:**

- Guardar las dos referencias útiles con nombre y contenido correctos:
  - `references/templates/home.jsx`: el asset del bundle de `references/nav (2).jsx` que empieza por `// ===== home.jsx — Landing page =====`. Sustituye al fichero actual de ese nombre, que es una copia mal nombrada del nav (idéntica a `references/home (2).jsx`).
  - `references/templates/home-styles.css`: copia literal de `references/about (2).jsx`.
- Pantalla **Home** (`/`) con los siete bloques del prototipo, en este orden:
  1. Hero: siluetas flotantes, titular de tres líneas, botones "EXPLORAR JUEGOS" y "CREAR CUENTA", indicador "DESLIZA".
  2. `// 01` "¿POR QUÉ ARCADE VAULT?": 4 tarjetas con icono pixel.
  3. `// 02` "JUEGOS DISPONIBLES AHORA": las 6 primeras entradas de `GAMES` y el botón "VER TODOS LOS JUEGOS".
  4. Franja de 3 estadísticas.
  5. `// 03` "ACTIVIDAD EN VIVO": ticker de 7 puntuaciones y top 5 con enlace "VER SALÓN".
  6. `// 04` "PRECIOS": tarjeta del plan gratuito y 3 preguntas frecuentes.
  7. CTA final "¿LISTO PARA JUGAR?" con el botón "INSERTAR MONEDA".
- Animación de aparición al hacer scroll en los bloques 2 a 7.
- Mover la Biblioteca de `/` a `/biblioteca`.
- Nav (escritorio y panel móvil): nuevo enlace "Inicio" y estado activo actualizado.
- Actualizar a `/biblioteca` los enlaces "VOLVER AL VAULT" (detalle, reproductor, 404), "VOLVER A LA BIBLIOTECA" (salón) y la redirección tras iniciar sesión o entrar como invitado.
- Añadir a `app/globals.css` los estilos de la home, actividad y precios.

**Fuera de alcance (para otras specs):**

- Página "Acerca de", su formulario de contacto y su enlace en el nav.
- Estilos de About, gamepad y variantes de tema presentes en la hoja nueva.
- Actividad y ranking reales; lectura de `av_scores`.
- Abrir `/acceso` con la pestaña "Crear cuenta" preseleccionada.
- Cambiar u ocultar botones de la home según haya sesión.
- Borrar, renombrar o hacer commit del resto de ficheros de `references/`.
- Tests automatizados.

---

## Modelo de datos

Datos estáticos nuevos en `lib/home.ts`, con los textos y cifras literales de `references/templates/home.jsx`.

```ts
// lib/home.ts
import type { AccentColor } from "@/lib/games";

export type FeatureIconKind = "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";

export interface Feature { icon: FeatureIconKind; title: string; description: string; color: AccentColor }
export interface HomeStat { value: string; unit: string; caption: string }
export interface RecentScore { player: string; game: string; score: number; ago: string; color: AccentColor }
export interface TopPlayer { rank: number; player: string; score: number }
export interface FaqItem { question: string; answer: string }

export const FEATURES: Feature[];          // 4
export const HOME_STATS: HomeStat[];       // 3
export const RECENT_SCORES: RecentScore[]; // 7
export const TOP_PLAYERS: TopPlayer[];     // 5
export const PLAN_PERKS: string[];         // 6
export const FAQ: FaqItem[];               // 3
```

Convenciones:

- Las puntuaciones se formatean con `toLocaleString("es-ES")`.
- "12+ JUEGOS" es un texto literal; no se calcula a partir de `GAMES.length`.
- Las tarjetas del bloque 2 usan `GAMES.slice(0, 6)` de `lib/games.ts`.
- No hay persistencia nueva.

Rutas resultantes:

| Ruta                 | Pantalla     |
| -------------------- | ------------ |
| `/`                  | Home (nueva) |
| `/biblioteca`        | Biblioteca   |
| `/juegos/[id]`       | Detalle      |
| `/juegos/[id]/jugar` | Reproductor  |
| `/acceso`            | Acceso       |
| `/salon`             | Salón        |

Destinos de la home:

| Elemento                                                    | Destino        |
| ----------------------------------------------------------- | -------------- |
| "EXPLORAR JUEGOS", "VER TODOS LOS JUEGOS", "INSERTAR MONEDA" | `/biblioteca`  |
| "CREAR CUENTA", "EMPEZAR GRATIS"                            | `/acceso`      |
| Tarjeta de juego                                            | `/juegos/[id]` |
| "VER SALÓN"                                                 | `/salon`       |

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de App Router, navegación con `Link` y `cacheComponents` (Next 16). Para la interfaz, usar la skill `/frontend-design` (regla de `CLAUDE.md`), sin apartarse del diseño del prototipo.

1. Crear `references/templates/home.jsx` y `references/templates/home-styles.css` según el Alcance. La extracción usa un script temporal fuera del repositorio (los assets del bundle van en base64, comprimidos con gzip). Verificación: `home.jsx` contiene `function Home` y `home-styles.css` contiene `/* ===== HOME PAGE ===== */`.
2. Crear `app/biblioteca/page.tsx` con el contenido y `metadata` de la Biblioteca actual; `app/page.tsx` sigue igual por ahora. Verificación: `/biblioteca` muestra las 9 tarjetas.
3. Actualizar a `/biblioteca` los enlaces de `app/juegos/[id]/page.tsx`, `app/not-found.tsx`, `components/game-player.tsx`, `components/hall-of-fame.tsx` y `components/auth-form.tsx`. Verificación: cada botón lleva a la Biblioteca.
4. Actualizar `components/nav.tsx`: añadir "Inicio" (activo solo en `/`) y apuntar "Biblioteca" a `/biblioteca` (activo en `/biblioteca` y `/juegos/*`). El logo sigue yendo a `/`.
5. Portar a `app/globals.css` los bloques `HOME PAGE` (líneas 930–1069 de `home-styles.css`) y `ACTIVITY` + `PRICING` (líneas 1621–1725). Añadir una regla `@media (scripting: none)` que deje `.reveal` visible. No duplicar reglas ni `@keyframes` ya existentes.
6. Crear `lib/home.ts` con los datos del Modelo de datos. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
7. Crear `components/floating-silhouettes.tsx` y reemplazar `app/page.tsx` por la home con el bloque Hero (Server Component, botones como `Link`), con `metadata` propia.
8. Crear `components/reveal.tsx` (`"use client"`): sección que observa su propia `ref` con `IntersectionObserver` (umbral 0.12), añade la clase `in` una vez y desconecta el observador al desmontar.
9. Crear `components/feature-icon.tsx` y `components/mini-card.tsx` (`Link`); añadir a la home los bloques "¿POR QUÉ?", "JUEGOS DISPONIBLES" y la franja de estadísticas.
10. Añadir a la home los bloques "ACTIVIDAD EN VIVO", "PRECIOS" y el CTA final.
11. Pasada responsive a 375 px, 768 px y 1280 px comparando con el prototipo (`references/nav (2).jsx` abierto como HTML). Las capturas van en `.playwright-screenshots/`.

---

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y `npm run lint` queda limpio.
- [ ] `references/templates/home.jsx` define `function Home` y `references/templates/home-styles.css` es idéntico a `references/about (2).jsx`.
- [ ] `/` muestra los siete bloques en el orden del Alcance, con los textos del prototipo.
- [ ] El hero muestra 8 siluetas flotantes y el indicador "DESLIZA".
- [ ] El bloque "¿POR QUÉ ARCADE VAULT?" muestra 4 tarjetas, cada una con su icono y color.
- [ ] "JUEGOS DISPONIBLES AHORA" muestra 6 tarjetas, de Bloque Buster a la sexta entrada de `GAMES`, con portada, título y categoría.
- [ ] El ticker muestra 7 filas y el top muestra 5, con las tres primeras con estilo top1, top2 y top3.
- [ ] Cada elemento de la tabla "Destinos de la home" navega a la ruta indicada sin recarga completa.
- [ ] Los bloques 2 a 7 aparecen con animación al entrar en pantalla y siguen visibles al volver a subir.
- [ ] Al navegar a otra pantalla y volver a `/`, todos los bloques se pueden ver de nuevo.
- [ ] Con JavaScript desactivado, los siete bloques son visibles.
- [ ] `/biblioteca` conserva búsqueda, chips, estado vacío y tarjetas como estaban en `/`.
- [ ] "VOLVER AL VAULT" (detalle, reproductor, 404) y "VOLVER A LA BIBLIOTECA" (salón) llevan a `/biblioteca`.
- [ ] Iniciar sesión, crear cuenta y "JUGAR COMO INVITADO" redirigen a `/biblioteca`.
- [ ] El enlace activo del nav es "Inicio" en `/`, "Biblioteca" en `/biblioteca` y `/juegos/*`, y "Salón de la Fama" en `/salon`.
- [ ] El panel móvil incluye "Inicio" y se cierra al pulsarlo.
- [ ] No existe ningún enlace "Acerca de".
- [ ] A 375 px y 768 px no hay scroll horizontal en `/`.
- [ ] La consola no muestra errores ni warnings de React o de hidratación en `/` y `/biblioteca`.

---

## Decisiones

- **Sí:** home en `/` y Biblioteca en `/biblioteca`. Es lo que hace el prototipo.
- **No:** home en `/inicio`. La landing no sería la primera pantalla.
- **Sí:** los siete bloques, incluidos precios y FAQ. Réplica completa del diseño.
- **Sí:** datos literales del prototipo en `lib/home.ts`.
- **No:** derivar cifras de `GAMES` o `seededScores`. Se apartaría del diseño y el dato real llegará con backend.
- **Sí:** solo se añade "Inicio" al nav.
- **No:** enlace o placeholder de "Acerca de". Llega con su propia spec.
- **Sí:** redirigir a `/biblioteca` tras el acceso, para ir directo a los juegos.
- **Sí:** "CREAR CUENTA" y "EMPEZAR GRATIS" van a `/acceso` sin parámetros y se muestran con o sin sesión, como en el prototipo.
- **Sí:** guardar solo las dos referencias útiles con su nombre correcto.
- **No:** limpiar el resto de `references/`. No se pidió borrar nada más.
- **Sí:** Server Components por defecto; solo `components/reveal.tsx` es cliente.
- **No:** `document.querySelectorAll(".reveal")` como en el prototipo. Con `cacheComponents` pueden quedar páginas ocultas en el DOM, y cada sección debe observar la suya.
- **Sí:** enlaces con `Link` en lugar de botones con `onClick`. Son navegables, accesibles y no necesitan JavaScript propio.

Esta spec sustituye de SPEC 01 la ruta `/` de la Biblioteca, el destino de las redirecciones y el estado activo del nav.

---

## Riesgos

| Riesgo                                                                  | Mitigación                                                                           |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `references/nav (2).jsx` no está en git y es la única copia del `home.jsx` | El paso 1 lo extrae antes de cualquier otro cambio.                                  |
| El contenido `.reveal` queda invisible si el observador no se ejecuta   | Regla `@media (scripting: none)` y criterios que comprueban la vuelta a `/`.         |
| `cacheComponents` conserva rutas ocultas y reejecuta efectos            | El observador usa su propia `ref` y se limpia en el cleanup del `useEffect`.         |
| Enlaces antiguos a `/` que sigan esperando la Biblioteca                | Paso 3 dedicado y búsqueda de `href="/"` y `push("/")` al terminar.                  |
| Tres enlaces en el nav no caben en anchos intermedios                   | Revisar entre 840 px y 1000 px en la pasada responsive.                              |

---

## Qué **no** está en esta spec

- Página "Acerca de" y formulario de contacto.
- Actividad, ranking o estadísticas reales.
- Cambios en el formulario de acceso más allá de la redirección.
- Limpieza general de `references/`.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
