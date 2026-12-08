# SPEC 10 — Skins de ROCAS (clásico, neon, retro)

> **Estado:** Implementado
> **Depende de:** SPEC 04 (juego rocas)
> **Fecha:** 2026-12-08
> **Objetivo:** Que `rocas` tenga 3 skins (`clasico`, `neon`, `retro`), con `clasico` por defecto, elegibles por el jugador y con la elección persistida.

---

## Auditoría (estado actual)

- `lib/games/rocas/palette.ts` exporta una única `ROCAS_PALETTE: RocasPalette` con los campos `background, ship, flame, bullet, asteroid, particle, powerUp, glow`. Es la paleta del tema de la plataforma (cian, magenta, amarillo, verde, tinta).
- `engine.ts` fija `const palette = ROCAS_PALETTE` y no recibe ninguna skin. No hay selector de skin ni persistencia.
- `entities.ts` no tiene colores sueltos: todo sale de `palette`. Pero el grosor de trazo (1.5 / 2 / 1) y el fundido de partículas (`globalAlpha`) están fijos en el código, y el glow de la llama usa `palette.flame`.
- Tampoco existen skins en otros juegos ni en specs.

| Skin    | Estado                                                  |
| ------- | ------------------------------------------------------- |
| clasico | Existe de hecho (la paleta actual), sin id ni selección |
| neon    | No existe                                               |
| retro   | No existe                                               |

## Decisiones de diseño

- **Clásico = la paleta actual sin cambios** (cero regresión visual). Es la skin por defecto.
- **Neon** = misma geometría, fondo casi negro azulado, glow alto, trazo más grueso, colores más saturados.
- **Retro** = fósforo verde monocromo con acento ámbar, `glow` 0, sin fundido suave, trazo grueso de píxel.
- Convención para todo el catálogo: neon usa `glow` ≥ 16 y la gama cian/magenta/verde ácido/amarillo; retro usa `glow` 0, ≤ 4 colores, sin `globalAlpha` gradual.

## Cambio de interfaz

```ts
export type SkinId = "clasico" | "neon" | "retro";
export const DEFAULT_SKIN: SkinId = "clasico";

export interface RocasPalette {
  background: string;
  ship: string;
  flame: string;
  bullet: string;
  asteroid: string;
  particle: string;
  powerUp: string;
  glow: number;
  lineWidth: number; // multiplicador del grosor de trazo (1 = actual)
  fadeParticles: boolean; // false = partículas visibles hasta el final, sin alfa gradual
}

export const ROCAS_SKINS: Record<SkinId, RocasPalette> = {
  clasico,
  neon,
  retro,
};
```

- `GameEngineFactory` (o un parámetro opcional de opciones) recibe `skinId`; `createRocasEngine` hace `palette = ROCAS_SKINS[skinId ?? DEFAULT_SKIN]`. Mantener `ROCAS_PALETTE` como alias de `ROCAS_SKINS.clasico` solo si algo más lo importa.
- `entities.ts`: multiplicar cada `lineWidth` por `palette.lineWidth`; en `Particle.draw`, usar `globalAlpha = 1` si `!palette.fadeParticles` (en su lugar desaparecer de golpe al acabar `ttl`).

## Paletas

| Campo         | clasico   | neon      | retro     |
| ------------- | --------- | --------- | --------- |
| background    | `#000000` | `#05010f` | `#001a00` |
| ship          | `#00f5ff` | `#00f5ff` | `#33ff33` |
| flame         | `#f5ff00` | `#f5ff00` | `#ffb000` |
| bullet        | `#e6e9ff` | `#ffffff` | `#ffb000` |
| asteroid      | `#ff006e` | `#ff2bd6` | `#33ff33` |
| particle      | `#e6e9ff` | `#b6ff00` | `#33ff33` |
| powerUp       | `#00ff88` | `#b6ff00` | `#ffb000` |
| glow          | 8         | 22        | 0         |
| lineWidth     | 1         | 1.6       | 2         |
| fadeParticles | true      | true      | false     |

Retro usa solo 3 colores más fondo (verde `#33ff33`, ámbar `#ffb000`, fondo `#001a00`).

## Legibilidad (verificada en diseño)

- Nave vs asteroide: clásico cian/magenta; neon cian/magenta intenso con glow distinto; retro ambas verdes, así que se distinguen por forma (triángulo con llama ámbar frente a polígono irregular) y la bala/llama ámbar, no por color. Si en la prueba visual el asteroide se confunde con la nave, el asteroide retro pasa a `#1fa81f` (verde oscuro) sin salir de la paleta.
- El power-up se distingue por su forma (rombo/anillo con relleno) y color distinto (ámbar en retro, verde ácido en neon).
- El texto `3x` del power-up usa `palette.powerUp` sobre `background`; contraste suficiente en las tres.

## Selección y persistencia

- Selector de skin en la pantalla de juego (`/juegos/rocas/jugar`), diseñado con `/frontend-design`: tres opciones "Clásico", "Neon", "Retro" con una muestra de color de cada una. Antes de empezar partida o con la partida en pausa; cambiar de skin no reinicia la partida (solo cambia la paleta del siguiente fotograma) o, si es más simple, reinicia el motor tras confirmar.
- Persistencia en `localStorage` con clave `arcade-vault:skin:rocas`. Valor inválido o ausente cae a `clasico`. Leer en cliente, tras hidratar, para evitar desajuste de SSR.

## Fuera de alcance

- Skins de otros juegos (specs aparte).
- Persistencia en Supabase / por cuenta.
- Cambios de jugabilidad o sonido.

## Criterios de aceptación

1. `ROCAS_SKINS` contiene exactamente `clasico`, `neon` y `retro`, todas tipadas como `RocasPalette`.
2. Sin elección guardada, el juego arranca con `clasico` y se ve idéntico a hoy.
3. `engine.ts` y `entities.ts` no contienen colores literales; todo viene de la paleta.
4. Neon muestra glow claramente mayor que clásico; retro no muestra glow ni fundido de partículas.
5. En las tres skins se distinguen nave, asteroides, balas, power-up y partículas (por forma o brillo, no solo por color).
6. La elección persiste al recargar; un valor corrupto en `localStorage` no rompe el juego.
7. El selector es operable con teclado y no roba las teclas del juego (flechas/espacio).
8. `npm run lint` y `npm run build` pasan.
