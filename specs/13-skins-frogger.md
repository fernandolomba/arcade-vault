# SPEC 13 — Skins de FROGGER (clásico, neon, retro)

> **Estado:** Implementado
> **Depende de:** SPEC 10 (infraestructura de skins: `options.skin`, `setSkin`, selector y persistencia en `game-player`), `specs/game-jam/frogger/01-frogger-core.md` (juego frogger)
> **Fecha:** 2026-12-09
> **Objetivo:** Que `frogger` tenga 3 skins (`clasico`, `neon`, `retro`), con `clasico` por defecto, elegibles por el jugador y con la elección persistida.

---

## Auditoría (estado actual)

- `lib/games/frogger/palette.ts` exporta una única `FROGGER_PALETTE: FroggerPalette` (29 campos: zonas, vehículos, troncos, tortugas, rana, HUD, barra de tiempo). Es la paleta del tema de la plataforma. Sin glow, trazos fijos.
- `engine.ts` fija `const palette = FROGGER_PALETTE`; no lee `options.skin` ni implementa `setSkin`. En `registry.ts` la definición de `frogger` no declara `skins` ni `defaultSkin`, así que el reproductor no muestra selector.
- Sin colores literales fuera de la paleta en `engine.ts` (bien). Sí hay valores de estilo fijos: `lineWidth` 2 / 3, `globalAlpha = 0.45` en el parpadeo de las tortugas, `roundRect` y elipses, y ningún `shadowBlur`.
- `SkinId`, `DEFAULT_SKIN` e `isSkinId` viven en `rocas/palette.ts`, y `registry.ts` construye las opciones de skin solo con `ROCAS_SKINS` (muestras `ship` / `asteroid`).

| Skin    | Estado                                                  |
| ------- | ------------------------------------------------------- |
| clasico | Existe de hecho (la paleta actual), sin id ni selección |
| neon    | No existe                                               |
| retro   | No existe                                               |

Cumple el mínimo de 3 skins: **no**.

## Decisiones de diseño

- **Clásico = `FROGGER_PALETTE` actual sin cambios** (cero regresión visual, `glow` 0, `lineWidth` 1). Es la skin por defecto.
- **Neon** = fondos casi negros azulados/violeta, glow alto en rana, vehículos, troncos, tortugas y bordes de meta; gama cian/magenta/verde ácido/amarillo.
- **Retro** = fósforo verde + ámbar sobre `#001a00`, sin glow, sin alfa, formas de bloque. Regla de lectura propia del juego: **ámbar = peligro** (vehículos, rana muerta, tiempo bajo, bordes de meta) y **verde = seguro / jugador** (rana, troncos, tortugas).
- **Excepción a la convención de retro** (spec 10: fondo + 3 colores): Frogger tiene tres tipos de zona (meta, río, carretera/seguro) que no se leerían con solo 3 colores, así que retro usa fondo + 4 colores planos: `#001a00`, `#0a3d0a`, `#1fa81f`, `#33ff33`, `#ffb000`. Sigue sin degradados ni alfa.
- Neon cumple la convención del catálogo: `glow` ≥ 16, trazo x1.6.

## Cambio de interfaz

Extraer lo común a un módulo compartido para no depender de `rocas/`:

```ts
// lib/games/skins.ts (nuevo)
export type SkinId = "clasico" | "neon" | "retro";
export const DEFAULT_SKIN: SkinId = "clasico";
export const SKIN_LABELS: Record<SkinId, string> = {
  clasico: "Clásico",
  neon: "Neon",
  retro: "Retro",
};
export function isSkinId(value: unknown): value is SkinId;
```

- `rocas/palette.ts` importa y reexporta `SkinId`, `DEFAULT_SKIN`, `isSkinId` desde `skins.ts` (sin cambio de comportamiento).
- `registry.ts` usa `SKIN_LABELS` del módulo compartido y añade `FROGGER_SKIN_OPTIONS` con muestras `[road, frog, cars[0]]`; `frogger` declara `skins` y `defaultSkin: DEFAULT_SKIN`.

```ts
// lib/games/frogger/palette.ts
export interface FroggerPalette {
  /* ...los 29 campos actuales sin cambios... */
  glow: number; // radio de shadowBlur, 0 = sin brillo
  lineWidth: number; // multiplicador del grosor de trazo (1 = actual)
  softAlpha: boolean; // false: el parpadeo de tortugas oculta/muestra, sin alfa
  blocky: boolean; // true: roundRect con radio 0 (esquinas rectas)
}

export const FROGGER_SKINS: Record<SkinId, FroggerPalette> = {
  clasico,
  neon,
  retro,
};
// FROGGER_PALETTE se elimina o queda como alias de FROGGER_SKINS.clasico
// solo si algo más lo importa.
```

- `createFroggerEngine(canvas, callbacks, options)`: `let palette = FROGGER_SKINS[isSkinId(options?.skin) ? options.skin : DEFAULT_SKIN]`; añadir `setSkin(skin)` que reasigna `palette` y redibuja si está en pausa (como `rocas`).
- `engine.ts`: multiplicar cada `lineWidth` por `palette.lineWidth`; aplicar `ctx.shadowColor` / `ctx.shadowBlur = palette.glow` al dibujar rana, vehículos, troncos, tortugas, borde de bocas y barra de tiempo, y restaurarlo a 0 al terminar (nunca al fondo ni a las zonas); en `drawTurtle`, si `!palette.softAlpha`, el aviso de inmersión salta el dibujo en los fotogramas "apagados" en vez de `globalAlpha = 0.45`; los `roundRect` usan radio 0 si `palette.blocky`.

## Paletas

| Campo       | clasico                       | neon                          | retro                         |
| ----------- | ----------------------------- | ----------------------------- | ----------------------------- |
| background  | `#000`                        | `#05010f`                     | `#001a00`                     |
| hedge       | `#0b2a12`                     | `#0a0420`                     | `#0a3d0a`                     |
| mouth       | `#04170a`                     | `#02010a`                     | `#001a00`                     |
| mouthEdge   | `#f5c518`                     | `#f5ff00`                     | `#ffb000`                     |
| river       | `#06243d`                     | `#050a2a`                     | `#0a3d0a`                     |
| riverWave   | `rgba(0,245,255,0.14)`        | `rgba(0,245,255,0.55)`        | `#1fa81f`                     |
| safe        | `#103a1a`                     | `#0d0524`                     | `#001a00`                     |
| safeSpot    | `rgba(0,255,136,0.12)`        | `rgba(182,255,0,0.25)`        | `#1fa81f`                     |
| road        | `#0a0a12`                     | `#0a0618`                     | `#001a00`                     |
| roadLine    | `rgba(245,255,0,0.35)`        | `rgba(245,255,0,0.7)`         | `#1fa81f`                     |
| cars        | `#ff3b30` `#f5ff00` `#00b4ff` | `#ff2bd6` `#f5ff00` `#00f5ff` | `#ffb000` `#ffb000` `#ffb000` |
| carGlass    | `#bfeaff`                     | `#ffffff`                     | `#001a00`                     |
| wheel       | `#05060f`                     | `#05010f`                     | `#1fa81f`                     |
| truckBox    | `#8c93a3`                     | `#9d6bff`                     | `#ffb000`                     |
| truckCab    | `#ff8c1a`                     | `#ff8c1a`                     | `#ffb000`                     |
| log         | `#7a4a1c`                     | `#ff7a00`                     | `#1fa81f`                     |
| logLine     | `#4d2b0e`                     | `#5c2a00`                     | `#0a3d0a`                     |
| turtle      | `#00c46a`                     | `#00ffa3`                     | `#1fa81f`                     |
| turtleShell | `#007a44`                     | `#007a55`                     | `#0a3d0a`                     |
| turtleGhost | `rgba(0,255,136,0.28)`        | `rgba(0,255,163,0.4)`         | `#1fa81f`                     |
| frog        | `#00ff88`                     | `#b6ff00`                     | `#33ff33`                     |
| frogDark    | `#00a85a`                     | `#6a9900`                     | `#33ff33`                     |
| eye         | `#ffffff`                     | `#ffffff`                     | `#001a00`                     |
| pupil       | `#02130c`                     | `#05010f`                     | `#33ff33`                     |
| dead        | `#ff006e`                     | `#ff2bd6`                     | `#ffb000`                     |
| hud         | `#ffffff`                     | `#ffffff`                     | `#33ff33`                     |
| timeOk      | `#00ff88`                     | `#b6ff00`                     | `#33ff33`                     |
| timeWarn    | `#f5ff00`                     | `#f5ff00`                     | `#ffb000`                     |
| timeLow     | `#ff3b30`                     | `#ff2bd6`                     | `#ffb000`                     |
| glow        | 0                             | 18                            | 0                             |
| lineWidth   | 1                             | 1.6                           | 2                             |
| softAlpha   | true                          | true                          | false                         |
| blocky      | false                         | false                         | true                          |

## Legibilidad (verificada en diseño)

- **Clásico**: sin cambios; es la referencia.
- **Neon**: rana verde ácido sobre fondos casi negros y distinta del verde menta de las tortugas; vehículos magenta/amarillo/cian con glow frente a troncos naranja y tortugas verde menta. Peligro (vehículos) y plataforma (troncos/tortugas) se distinguen además por forma y por la zona en que están.
- **Retro**: el color no basta (casi todo es verde), así que se distingue por forma y zona: vehículos rectangulares ámbar (coche con cristal, camión largo) solo en la carretera; troncos como barras alargadas y tortugas como círculos con cruz, ambos verde medio, solo en el río; río con ondas, carretera con rayas, franjas seguras con motas. La rana (verde claro, ojos invertidos) es la forma más brillante del tablero. El parpadeo de tortugas pasa a oculta/visible (sin alfa), y se ve la cruz del caparazón como señal además del parpadeo.
- Riesgo a revisar con capturas: contraste rana / tronco en retro (`#33ff33` sobre `#1fa81f`) y carretera / franja segura (mismo `#001a00`, separadas por patrón). Si falla, el tronco retro pasa a `#0a3d0a` con borde `#1fa81f`, sin salir de la paleta.
- La barra de tiempo se lee por longitud además de por color en las tres skins.

## Selección y persistencia

- Reutiliza el selector de skin de `game-player` (SPEC 10): al declarar `skins` en `registry.ts` aparece en `/juegos/frogger/jugar` con tres opciones "Clásico", "Neon", "Retro" y su muestra de color. No hace falta diseño de UI nuevo (si se cambia el selector, usar `/frontend-design`).
- Persistencia en `localStorage` con clave `arcade-vault:skin:frogger` (ya generada por `skinKey(gameId)`). Valor ausente o inválido cae a `clasico`. Cambiar de skin no reinicia la partida.

## Fuera de alcance

- Skins de `caida`, `bloque-buster` y `serpentina` (siguen sin skins; requieren specs aparte).
- Persistencia en Supabase / por cuenta.
- Cambios de jugabilidad, sonido o del tamaño del tablero.

## Criterios de aceptación

1. `FROGGER_SKINS` contiene exactamente `clasico`, `neon` y `retro`, todas tipadas como `FroggerPalette`.
2. Sin elección guardada, `frogger` arranca con `clasico` y se ve idéntico a hoy.
3. `engine.ts` no contiene colores literales; todo viene de la paleta. `SkinId`, `DEFAULT_SKIN` e `isSkinId` están en `lib/games/skins.ts` y `rocas` sigue funcionando igual.
4. Neon muestra glow claramente mayor que clásico; retro no muestra glow, alfa ni esquinas redondeadas.
5. En las tres skins se distinguen rana, vehículos, troncos, tortugas (incluido el aviso de inmersión), zonas (meta, río, carretera, franjas seguras) y barra de tiempo, por forma, patrón o brillo y no solo por color.
6. La elección persiste al recargar; un valor corrupto en `localStorage` no rompe el juego; cambiar de skin en pausa redibuja sin reiniciar.
7. El selector es operable con teclado y no roba las flechas del juego.
8. `npm run lint` y `npm run build` pasan.
