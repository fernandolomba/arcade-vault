# SPEC 12 — Ajustes móviles y app instalable (PWA)

> **Estado:** Borrador
> **Depende de:** SPEC 11 (controles táctiles)
> **Fecha:** 2026-12-08
> **Objetivo:** Corregir el reproductor en móviles pequeños y en horizontal, subir los campos y objetivos táctiles al mínimo recomendado y hacer la plataforma instalable como PWA.

---

## Por qué existe esta spec

La SPEC 11 dejó el mando funcionando, pero la auditoría móvil del 2026-12-08 (emulación táctil con Playwright) encontró cuatro huecos: el reproductor desborda en vertical a 375×667, en horizontal deja la pantalla de juego medio fuera de la vista, los inputs son menores de 16 px y no existe nada de PWA (sin manifest, iconos ni `viewport`).

---

## Auditoría (estado actual)

Medido con `hasTouch` / `isMobile`; `(hover: none) and (pointer: coarse)` da `true` y el mando se ve en los cuatro juegos con motor y no en `gloton`.

| Pantalla                                                 | 375×667                                                  | 390×844                 | 844×390                                                 |
| -------------------------------------------------------- | -------------------------------------------------------- | ----------------------- | ------------------------------------------------------- |
| `/jugar` rocas                                           | scroll vertical: 817 px de alto (selector de skin fuera) | sin scroll              | scroll vertical (555 px); pantalla en y 172-412 (> 390) |
| `/jugar` caida/bloque/serpentina                         | scroll vertical: 731 px (+64 px)                         | sin scroll              | scroll vertical (512 px); pantalla cortada por abajo    |
| `/jugar` gloton (maqueta)                                | scroll (772 px), sin mando (correcto)                    | sin mando (correcto)    | scroll (978 px)                                         |
| `/`, `/biblioteca`, `/salon`, `/acceso`, `/juegos/rocas` | sin desborde horizontal                                  | sin desborde horizontal | sin desborde horizontal                                 |

Hallazgos:

1. **Vertical 375×667:** la pantalla CRT mide 323×242 y el mando acaba en y=626, pero la página mide 731 px (817 en `rocas` por el selector de skin). Incumple el criterio de la SPEC 11 "sin scroll vertical".
2. **Horizontal 844×390:** nav (≈85 px) + barra de partida (≈55 px) ocupan casi 140 px; la pantalla de juego (321×240) queda entre y=172 y 412, es decir, cortada por el borde inferior. El D-pad queda abajo a la izquierda y la pantalla no cabe. "Se puede jugar" no se cumple sin hacer scroll.
3. **Botones del mando:** correctos (D-pad 48×48, A/B 58×58, `aria-label`, `touch-action: none` en canvas). Sin hallazgos.
4. **Inputs:** `/biblioteca` (buscador) 13 px y `/acceso` 14 px: iOS hace zoom al enfocar.
5. **Objetivos táctiles < 44 px** (enlaces/botones medidos con alto o ancho < 44): `/` 3, `/biblioteca` 16, `/salon` 10, `/acceso` 5, `/juegos/rocas` 2. Hay que revisar cuáles son relevantes (chips de filtro, pestañas, enlaces del pie).
6. **PWA:** no hay `app/manifest.ts`, ni iconos 192/512/maskable, ni `apple-touch-icon`; `app/layout.tsx` no exporta `viewport` (sin `viewport-fit=cover`, sin `themeColor`). No hay `env(safe-area-inset-*)` en `globals.css`. Los únicos assets de `public/` son los de plantilla de Next.
7. **Consola:** sin errores ni warnings en las rutas auditadas.
8. Sin cobertura en esta auditoría: dispositivo real iOS/Android, y el comportamiento en modo standalone.

---

## Alcance

**Dentro:**

- Reproductor vertical a 375×667 sin scroll (incluido el selector de skin de `rocas`).
- Reproductor horizontal (alto ≤ 500 px): cabecera compacta para que la pantalla de juego quepa entera con el mando a los lados.
- Inputs a `font-size` ≥ 16 px en táctil.
- Objetivos táctiles ≥ 44 px en navegación, filtros y controles de las páginas públicas, en táctil.
- `app/manifest.ts`, iconos 192/512 (uno maskable) y `apple-touch-icon`.
- `export const viewport` con `viewportFit: "cover"` y `themeColor`.
- `env(safe-area-inset-*)` en nav, mando y pie.

**Fuera de alcance:** modo offline / service worker, notificaciones push, API Fullscreen y bloqueo de orientación, botón de instalación propio, cambios de jugabilidad, base de datos.

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de `manifest`, `generate-viewport` y `app-icons` (Next 16). Para todo cambio visual, usar `/frontend-design`.

1. **Viewport y tema.** En `app/layout.tsx`, `export const viewport: Viewport = { viewportFit: "cover", themeColor: "<fondo neón>" }`. No poner `maximumScale` ni `userScalable: false`. Verificación: `<meta name="viewport">` incluye `viewport-fit=cover`.
2. **Manifest.** `app/manifest.ts` con `name: "Arcade Vault"`, `short_name`, `start_url: "/"`, `display: "standalone"`, `background_color`, `theme_color`, `orientation: "any"` e iconos. Verificación: `/manifest.webmanifest` responde 200 y DevTools > Application no da errores.
3. **Iconos.** Con `/frontend-design`, crear a partir del logo: 192×192, 512×512, 512×512 maskable (con zona segura) y `app/apple-icon.png` 180×180. Verificación: Lighthouse/DevTools reconoce los tres propósitos.
4. **Safe areas.** `padding` con `env(safe-area-inset-top/bottom/left/right)` en `Nav`, `.touch-pad` (landscape: izquierda y derecha) y `Footer`. Verificación: emulando un iPhone con notch, nada queda bajo el notch ni la barra de gestos.
5. **Vertical 375×667.** Ajustar el cálculo de `.crt:has(.has-engine)` y el hueco de la barra/mando para que `scrollHeight <= clientHeight`; mover el selector de skin a una fila compacta (una línea horizontal desplazable) o a un control junto a la barra. Verificación: 375×667 y 390×844 sin scroll en los cuatro juegos, `rocas` incluido.
6. **Horizontal 844×390.** En `orientation: landscape` y alto ≤ 500 px: nav compacto (o oculto en `/jugar`), barra de partida en una sola línea baja, pantalla CRT con la altura restante, D-pad y A/B a los lados a media altura. Verificación: la pantalla entera visible sin scroll vertical a 844×390 y a 667×375.
7. **Formularios.** `font-size: 16px` en inputs/selects dentro de `(hover: none) and (pointer: coarse)` (buscador de `/biblioteca`, formulario de `/acceso`). Verificación: `getComputedStyle` ≥ 16 px.
8. **Objetivos táctiles.** Listar los elementos < 44 px de la auditoría (filtros, pestañas, enlaces) y darles `min-height: 44px` en táctil. Verificación: la misma medición da 0 elementos relevantes bajo 44 px.
9. **Modo standalone.** Comprobar en un dispositivo real que, sin barra del navegador, se puede volver de `/juegos/[id]/jugar` (botón SALIR existe) y de `/acceso`; añadir enlace de salida si falta.

---

## Criterios de aceptación

- [ ] `npm run build`, `npx tsc --noEmit` y `npm run lint` sin errores.
- [ ] 375×667 y 390×844: sin scroll vertical ni horizontal en `/juegos/{rocas,caida,bloque-buster,serpentina}/jugar`.
- [ ] 844×390: pantalla de juego completa visible, D-pad a la izquierda y A/B a la derecha, sin scroll vertical.
- [ ] Inputs ≥ 16 px; objetivos táctiles relevantes ≥ 44 px.
- [ ] `/manifest.webmanifest` válido con `display: standalone`, iconos 192, 512 y maskable; `apple-touch-icon` presente.
- [ ] `viewport` con `viewport-fit=cover` y `theme-color`; sin `user-scalable=no`.
- [ ] Con safe areas simuladas, nav, mando y pie no quedan tapados.
- [ ] Instalada, la app abre en standalone y se puede navegar sin botón atrás del navegador.
- [ ] Consola sin errores ni warnings; escritorio (1280×800) sin cambios.

---

## Decisiones

- **Sí:** `display: standalone`, `orientation: any`: los juegos funcionan en ambas orientaciones.
- **No:** service worker / offline: no hace falta para ser instalable hoy y el juego depende de Supabase para guardar puntuaciones.
- **No:** bloquear el zoom de la página (accesibilidad). `touch-action: none` sigue solo en mando y canvas.
- **Sí:** que el selector de skin se compacte en vez de quitarse en móvil.

## Riesgos

| Riesgo                                                        | Mitigación                                                  |
| ------------------------------------------------------------- | ----------------------------------------------------------- |
| Compactar el nav en landscape rompe la navegación en `/jugar` | Mantener SALIR en la barra; probar a 844×390 y 667×375      |
| Cambiar `.crt:has(.has-engine)` altera escritorio             | Comparar 1280×800 antes y después                           |
| Iconos maskable recortados en Android                         | Respetar la zona segura (80 % central)                      |
| Standalone en iOS ignora algunos campos del manifest          | Añadir `appleWebApp` en metadata y probar en un iPhone real |
