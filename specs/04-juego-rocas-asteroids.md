# SPEC 04 — Primer juego real: Rocas (Asteroids)

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-11-28
> **Objetivo:** Portar el Asteroids de `references/started-games/02-asteroids/` a TypeScript y hacerlo jugable en `/juegos/rocas/jugar`, integrado con la barra, la pausa, el modal de fin de partida y el guardado de puntuación de la plataforma.

---

## Por qué existe esta spec

El reproductor actual es una maqueta: el puntaje sube solo y la arena es decorativa.

El juego de referencia es un script suelto con variables globales, HUD propio y reinicio con Espacio. Hay que adaptarlo a React y a Next 16.

Al ser el primer juego real, fija cómo se conectan los siguientes.

---

## Alcance

**Dentro:**

- Port a TypeScript de `references/started-games/02-asteroids/game.js` en `lib/games/rocas/`.
- Jugabilidad idéntica al original, incluido el power-up de disparo triple.
- Contrato de motor en `lib/games/engine.ts` y registro por id en `lib/games/registry.ts`.
- Componente de canvas en `components/game-canvas.tsx`.
- Adaptación de `components/game-player.tsx`: los juegos con motor usan el canvas y el resto conserva la maqueta simulada.
- Puntos, vidas y nivel en la barra de la plataforma. En el canvas solo queda el contador del disparo triple.
- Fin de partida con el modal "FIN DEL JUEGO" actual, sin overlay de "GAME OVER" en el canvas.
- Controles de teclado: flechas y Espacio.
- Pausa con el botón, con `P` o `Escape`, y automática al ocultar la pestaña.
- Aviso de que hace falta teclado en dispositivos táctiles.
- Paleta neón del tema con un brillo suave, diseñada con `/frontend-design`.
- Etiqueta "TECLADO" en el detalle de los juegos con motor.
- Quitar de la descripción de "rocas" la frase sobre los OVNIs.

**Fuera de alcance (para otras specs):**

- Controles táctiles o gamepad.
- OVNIs, sonido y cualquier mecánica que no esté en `game.js`.
- Guardar puntuaciones en Supabase, tablas, RLS y ranking real.
- Mostrar las puntuaciones de `av_scores` o un récord personal.
- Cambiar los datos de ejemplo del salón, del detalle, `best` o `plays`.
- Portar Tetris, Arkanoid o cualquier otro juego.
- Pantalla de inicio o de instrucciones previa a la partida.
- Cambiar la portada, el id o el título de "rocas".
- Modificar los ficheros de `references/`.
- Tests automatizados.

---

## Modelo de datos

No hay persistencia nueva. "GUARDAR PUNTUACIÓN" sigue escribiendo en `localStorage["av_scores"]` con `{ game: "rocas", score, name, at }`.

```ts
// lib/games/engine.ts
export interface GameStats {
  score: number;
  lives: number;
  level: number;
}

export interface GameEngineCallbacks {
  onStats: (stats: GameStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface GameEngine {
  pause(): void;
  resume(): void;
  destroy(): void; // idempotente: cancela el bucle y quita los listeners
}

export type GameEngineFactory = (
  canvas: HTMLCanvasElement,
  callbacks: GameEngineCallbacks,
) => GameEngine; // la partida arranca al crear el motor

// lib/games/registry.ts
export function getEngine(gameId: string): GameEngineFactory | undefined;
```

Ficheros:

| Fichero                       | Contenido                                                    |
| ----------------------------- | ------------------------------------------------------------ |
| `lib/games/engine.ts`         | Contrato común (solo tipos)                                  |
| `lib/games/registry.ts`       | Mapa de id a motor; hoy solo `rocas`                         |
| `lib/games/rocas/entities.ts` | `Bullet`, `Asteroid`, `PowerUp`, `Ship`, `Particle`          |
| `lib/games/rocas/input.ts`    | Teclas mantenidas y pulsaciones de un solo frame             |
| `lib/games/rocas/palette.ts`  | Colores del juego                                            |
| `lib/games/rocas/engine.ts`   | `createRocasEngine`: estado, bucle, colisiones y dibujo      |
| `components/game-canvas.tsx`  | Cliente: crea, pausa y destruye el motor sobre un `<canvas>` |

Convenciones:

- `lib/games.ts` (catálogo) no cambia de sitio y convive con la carpeta `lib/games/`. No se crea `lib/games/index.ts`.
- El motor mantiene su estado dentro de `createRocasEngine`. No hay variables globales de partida.
- Ningún módulo accede a `window` o `document` al importarse.
- El espacio de juego es de 800×600 unidades. El tamaño en pantalla lo marca `.crt-screen` (4:3) y la resolución del canvas se ajusta a `devicePixelRatio`.
- Las constantes del original (velocidades, radios, puntos, tiempos y probabilidades) se copian sin cambios.
- `onStats` se llama al empezar y cada vez que cambia alguno de sus tres valores, no en cada frame.
- `onGameOver` se llama una sola vez por partida, al perder la última vida.
- "JUGAR DE NUEVO" crea un motor nuevo, remontando `GameCanvas` con otra `key`.
- El motor solo atiende flechas y Espacio, y solo llama a `preventDefault`, mientras la partida está en curso y sin pausa.

Controles:

| Tecla          | Acción                           |
| -------------- | -------------------------------- |
| `←` `→`        | Rotar la nave                    |
| `↑`            | Propulsar                        |
| `Espacio`      | Disparar (una vez por pulsación) |
| `P` o `Escape` | Pausar y reanudar                |

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Client Components y de `cacheComponents`, incluida la conservación del estado de rutas ocultas (Next 16).

1. Crear `lib/games/engine.ts` con los tipos del Modelo de datos. Verificación: `npx tsc --noEmit` sin errores y `@/lib/games` sigue resolviendo el catálogo.
2. Crear `lib/games/rocas/palette.ts` con los colores originales y `lib/games/rocas/entities.ts` con las cinco clases tipadas. `draw` recibe el contexto y la paleta. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
3. Crear `lib/games/rocas/input.ts`: registra y retira los listeners, ofrece teclas mantenidas y de un solo frame, y se vacía al perder el foco la ventana. Verificación: `npx tsc --noEmit` sin errores.
4. Crear `lib/games/rocas/engine.ts` con `createRocasEngine`: bucle con `requestAnimationFrame` y `dt` limitado a 50 ms, actualización, colisiones, dibujo, callbacks, `pause`, `resume` y `destroy`. `resume` no acumula el tiempo en pausa. Se eliminan el HUD, el overlay y el reinicio con Espacio. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
5. Crear `lib/games/registry.ts` con `getEngine`. Verificación: `npx tsc --noEmit` sin errores.
6. Crear `components/game-canvas.tsx`: crea el motor en un `useEffect`, lo destruye en el cleanup, aplica la prop `paused` y guarda los callbacks en una `ref` para no recrear el motor. Verificación: `npm run lint` sin errores.
7. Conectar `components/game-player.tsx`: con motor, renderiza `GameCanvas`, toma la barra de `onStats`, abre el modal con `onGameOver` o con FIN, y no ejecuta el puntaje simulado. Al volver a mostrarse la ruta, empieza una partida nueva. Verificación: se puede jugar en `/juegos/rocas/jugar` y `/juegos/caida/jugar` sigue como antes.
8. Añadir en el reproductor la pausa con `P` y `Escape` y la pausa automática con `visibilitychange`, solo en juegos con motor y sin modal abierto. Los botones de la barra pierden el foco al pulsarlos. Verificación: Espacio dispara tras pulsar REANUDAR y no vuelve a pausar.
9. Con `/frontend-design`, cambiar `palette.ts` a los colores del tema (`--cyan`, `--magenta`, `--yellow`, `--green`, `--ink`) y añadir un brillo suave. Nave, asteroides y power-up deben distinguirse por color. Las capas de líneas y viñeta del CRT quedan por encima del canvas. Captura en `.playwright-screenshots/`.
10. Con `/frontend-design`, añadir el aviso de teclado, visible solo con `(hover: none) and (pointer: coarse)`. Poner la etiqueta "TECLADO" en `app/juegos/[id]/page.tsx` para juegos con motor y quitar la frase de los OVNIs en `lib/games.ts`. Verificación: revisar a 375 px y 1280 px.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores y `npm run lint` queda limpio.
- [ ] `npx tsc --noEmit` termina sin errores.

**Juego**

- [ ] Al entrar en `/juegos/rocas/jugar` la partida empieza sola con 4 asteroides grandes, 0 puntos, 3 vidas y nivel 01.
- [ ] `←` y `→` rotan la nave, `↑` la propulsa y cada pulsación de Espacio dispara una vez.
- [ ] La nave, las balas, los asteroides y el power-up reaparecen por el borde opuesto.
- [ ] Un asteroide grande suma 20 puntos, uno mediano 50 y uno pequeño 100.
- [ ] Los grandes se parten en dos medianos, los medianos en dos pequeños y los pequeños desaparecen.
- [ ] En cada nivel aparece como máximo un power-up "3x", como tarde con el quinto asteroide destruido.
- [ ] Al recoger el "3x" salen tres balas por disparo durante 5 s y el canvas muestra el contador.
- [ ] Al perder una vida la nave reaparece a los 2 s, parpadeando e invencible durante 3 s.
- [ ] Al destruir todos los asteroides sube el nivel y aparecen `3 + nivel` asteroides grandes.

**Plataforma**

- [ ] La barra muestra los puntos, vidas y nivel reales, y el canvas no los dibuja.
- [ ] El puntaje no sube sin destruir asteroides.
- [ ] Al perder la tercera vida se abre "FIN DEL JUEGO" con la puntuación de la partida y la barra muestra "—" en vidas.
- [ ] El botón FIN congela el juego y abre el modal con la puntuación del momento.
- [ ] El canvas no muestra el texto "GAME OVER" y Espacio no reinicia la partida.
- [ ] "GUARDAR PUNTUACIÓN" añade a `av_scores` una entrada con `game: "rocas"` y los puntos de la partida.
- [ ] En el campo de iniciales se pueden escribir espacios y la letra P.
- [ ] "JUGAR DE NUEVO" cierra el modal e inicia una partida nueva con 0 puntos, 3 vidas y nivel 01.
- [ ] El botón PAUSA, `P` y `Escape` congelan el juego y muestran "EN PAUSA"; los tres permiten reanudar.
- [ ] Al cambiar de pestaña y volver, el juego sigue en pausa hasta reanudarlo.
- [ ] Al reanudar, ningún objeto salta de posición.
- [ ] Las flechas y Espacio no desplazan la página mientras se juega.
- [ ] Tras salir con SALIR y volver a entrar, empieza una partida nueva sin modal ni pausa.
- [ ] Fuera del reproductor, las flechas y Espacio funcionan con normalidad.
- [ ] No hay dos bucles a la vez: tras entrar y salir tres veces, la nave se mueve a la misma velocidad.

**Presentación y resto de la app**

- [ ] El canvas llena la pantalla CRT en 4:3, a 375 px, 768 px y 1280 px, sin scroll horizontal.
- [ ] El juego usa colores del tema y las líneas del CRT se ven sobre él.
- [ ] El aviso de teclado aparece al emular un dispositivo táctil y no aparece en escritorio.
- [ ] `/juegos/rocas` muestra la etiqueta "TECLADO" y no menciona OVNIs.
- [ ] `/juegos/caida` sigue mostrando "TECLADO / TÁCTIL".
- [ ] `/juegos/caida/jugar` conserva el puntaje simulado, la pausa, el modal y el guardado.
- [ ] La consola no muestra errores ni warnings de React o de hidratación.

---

## Decisiones

- **Sí:** reutilizar la entrada "rocas". Ya es el juego de asteroides del catálogo y no cambian rutas ni portada.
- **No:** crear una entrada "asteroids" ni renombrar "rocas". Habría duplicados o cambios de URL.
- **Sí:** port a TypeScript con motor independiente de React. El bucle del juego no provoca renders.
- **No:** iframe con el HTML original. Se integra mal con la barra, la pausa y el guardado.
- **Sí:** registro por id y un contrato mínimo. Los próximos juegos se conectan sin tocar el reproductor salvo necesidad nueva.
- **No:** abstracciones compartidas de entidades, entrada o física. Con un solo juego no se sabe qué se repite.
- **Sí:** HUD en la barra de la plataforma. Evita información duplicada.
- **Sí:** el contador "3x" se queda en el canvas. Es específico de este juego.
- **Sí:** modal de la plataforma como único fin de partida.
- **No:** overlay "GAME OVER" previo al modal.
- **Sí:** jugabilidad idéntica a `game.js`, con power-up aunque su README no lo cite. Manda el código.
- **Sí:** la explosión final sigue animándose detrás del modal, como en el original.
- **Sí:** remontar el canvas para reiniciar. El contrato no necesita `restart`.
- **Sí:** partida directa, sin pantalla de inicio. La invencibilidad inicial da margen.
- **Sí:** teclado y pausa. **No:** táctil, que va en otra spec.
- **Sí:** aviso táctil que no bloquea la partida.
- **Sí:** paleta neón del tema. **No:** blanco y negro original.
- **Sí:** puntuaciones en `localStorage`. **No:** Supabase, que va en otra spec.
- **Sí:** etiqueta "TECLADO" solo en juegos con motor.

Esta spec sustituye de SPEC 01, solo para "rocas", el puntaje simulado, la arena decorativa y el cálculo de nivel a partir de los puntos.

---

## Riesgos

| Riesgo                                                                                    | Mitigación                                                                                 |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `cacheComponents` oculta la ruta y conserva el estado de React, pero ejecuta los cleanups | Al recrear el motor se reinician puntos, vidas, pausa y modal. Criterio de salir y volver. |
| El doble montaje en desarrollo deja dos bucles o listeners duplicados                     | `destroy` idempotente que cancela el `requestAnimationFrame` y retira todos los listeners. |
| Espacio activa el botón que tiene el foco                                                 | `preventDefault` al jugar y quitar el foco a los botones de la barra tras pulsarlos.       |
| El motor captura teclas mientras se escriben las iniciales                                | No atiende teclado en pausa ni con la partida terminada.                                   |
| Los callbacks cambian en cada render y recrean el motor                                   | Se leen desde una `ref` en `GameCanvas`.                                                   |
| `lib/games.ts` y `lib/games/` confunden la resolución de imports                          | No crear `index.ts` y comprobarlo en el paso 1.                                            |
| El brillo (`shadowBlur`) reduce los FPS con muchas partículas                             | Brillo suave y, si baja la fluidez, no aplicarlo a las partículas.                         |

---

## Qué **no** está en esta spec

- Controles táctiles o gamepad.
- OVNIs, sonido o mecánicas nuevas.
- Puntuaciones en Supabase y ranking real.
- Récord personal o lectura de `av_scores`.
- Otros juegos.
- Pantalla de inicio.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
