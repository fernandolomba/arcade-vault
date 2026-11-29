# Cómo se conecta un juego a Arcade Vault

Resumen de las specs 04, 05 y 06. Los ficheros del proyecto mandan sobre este documento.

## Contenido

1. Piezas que se tocan
2. Contrato del motor
3. Lo que la plataforma ya hace
4. Catálogo
5. Puntuaciones
6. Huecos a revisar
7. Decisiones ya tomadas
8. Verificación y trampas conocidas

## 1. Piezas que se tocan

| Pieza | Ruta | Qué cambia con un juego nuevo |
| --- | --- | --- |
| Contrato | `lib/games/engine.ts` | Solo si hay un hueco |
| Registro | `lib/games/registry.ts` | Entrada `id → motor` |
| Motor | `lib/games/<id>/` | Nuevo. Modelo: `lib/games/rocas/` (`entities`, `input`, `palette`, `engine`) |
| Canvas | `components/game-canvas.tsx` | Normalmente nada |
| Reproductor | `components/game-player.tsx` | Solo si hay un hueco |
| Detalle | `app/juegos/[id]/page.tsx` | Etiqueta de controles, si el juego no es de teclado |
| Estilos | `app/globals.css` | Portada `cover-*` y estilos nuevos |
| Catálogo | `supabase/migrations/` | Migración de datos |

La carpeta del motor usa el mismo id que el catálogo. `lib/games.ts` (tipos) convive con `lib/games/`; no se crea `lib/games/index.ts`.

## 2. Contrato del motor

Leer `lib/games/engine.ts`. Hoy: una fábrica `(canvas, { onStats, onGameOver }) => { pause, resume, destroy }`, y la partida arranca al crearla.

Reglas que el motor debe cumplir:

- Estado dentro de la fábrica; sin variables globales de partida.
- Ningún módulo accede a `window` o `document` al importarse (el registro se importa también en el servidor).
- Espacio de juego de 800×600 unidades. La resolución se ajusta a `devicePixelRatio` con `ResizeObserver` y se redibuja tras cambiar de tamaño.
- `onStats` al empezar y solo cuando cambia algún valor.
- `onGameOver` una sola vez por partida. **Antes** se llama a `onStats` con los valores finales: el reproductor ignora el argumento de `onGameOver`, y el modal y el guardado toman la puntuación de `onStats`.
- El final puede producirse en un frame o dentro de una pulsación; en ambos casos se respeta ese orden.
- Si tras el final no hay animación, se detiene el bucle, `resume` no lo reinicia y un cambio de tamaño redibuja el último fotograma.
- `resume` no acumula el tiempo en pausa. El bucle limita `dt` para no dar saltos.
- `destroy` es idempotente: cancela el `requestAnimationFrame` y retira listeners y observadores.
- Se programa el siguiente frame antes de llamar a los callbacks, porque pueden pausar o destruir el motor.
- El teclado solo se atiende, con `preventDefault`, mientras la partida está en curso y sin pausa. Si la entrada guarda teclas mantenidas, se vacía al perder el foco la ventana. Un juego que actúa por evento puede entregar cada `keydown` en lugar de consultarlas por frame.
- Los colores van en `palette.ts` con los hexadecimales del tema (el canvas no resuelve `var()`). El brillo `shadowBlur` se escala con `canvas.width / 800`.

## 3. Lo que la plataforma ya hace

No se reimplementa en el motor:

- Barra con jugador, puntuación, vidas y nivel.
- Pausa con el botón, con `P` o `Escape` y automática al ocultar la pestaña.
- Botón FIN y modal "FIN DEL JUEGO" (al terminar la partida sola, el motor no se pausa y la animación final sigue).
- "JUGAR DE NUEVO": remonta el canvas y crea un motor nuevo.
- Reinicio al salir y volver a la ruta (Next conserva el estado con `cacheComponents`).
- Guardado de la puntuación y rankings.

Los juegos sin motor muestran una maqueta con puntuación simulada, que debe seguir funcionando.

## 4. Catálogo

Tabla `public.games`; la lee `lib/games-data.ts`. `lib/games.ts` ya no contiene juegos.

- **Reutilizar la entrada equivalente** si existe, como se hizo con `rocas` para Asteroids. Por ejemplo, un juego de piezas que caen es `caida` y uno de romper bloques es `bloque-buster`. Así no hay duplicados ni cambian las URL.
- **Si no existe**, insertar una fila: `id` en kebab-case, textos, `category` (`ARCADE`, `PUZZLE`, `SHOOTER`, `VERSUS`), `color` (`cyan`, `magenta`, `yellow`, `green`), `sort_order` único y `cover`. La clase `cover` debe existir en `app/globals.css` antes de aplicar la migración.
- Todo cambio va en una migración, aplicada con el MCP de Supabase. El fichero usa la versión que muestre la lista de migraciones. Si cambia el esquema, se regenera `lib/supabase/database.types.ts`.
- La base de datos es compartida con `main`. Una migración que borre o renombre algo se aplica **después** de fusionar la rama.
- Tablas nuevas: revocar permisos y conceder solo los necesarios, con RLS.
- El catálogo se cachea horas. En desarrollo basta reiniciar; en producción, la home, la biblioteca y el salón pueden tardar 1 h.

## 5. Puntuaciones

Automáticas para cualquier juego del catálogo: `app/actions/scores.ts`, `lib/scores.ts`, `lib/scores-data.ts`, tabla `scores` y vista `game_stats`.

- Puntos enteros entre 0 y 10.000.000. Comprobar que el juego no puede salirse.
- Si el juego usaba la maqueta, puede haber **marcas simuladas** con su id. Borrarlas es un paso que requiere confirmación explícita; los roles públicos no pueden hacerlo.

## 6. Huecos a revisar

| Hueco | Estado al escribir esto (comprobar) |
| --- | --- |
| Texto de controles | El aviso táctil de `game-player.tsx` está fijo para Rocas. Con un segundo juego debe salir de los datos de cada juego, por ejemplo del registro |
| Barra | `GameStats` exige `score`, `lives` y `level`, y la barra rotula "Vidas" y "Nivel". Un juego sin vidas o con otro contador (líneas, tiempo) necesita ampliar el contrato |
| Valores iniciales | `INITIAL_STATS` del reproductor asume 3 vidas y nivel 1 |
| Teclado | `rocas/input.ts` atiende flechas y Espacio y no distingue repeticiones. Revisar otras teclas y la **repetición al mantener pulsado**: muchos originales dependen de ella |
| Teclas reservadas | `P` y `Escape` son de la plataforma; el motor no las usa |
| Ratón o táctil | Sin soporte. El detalle marca "TECLADO" a todo juego con motor y el aviso táctil dice que hace falta teclado |
| Assets | Sin soporte. Irían en `public/games/<id>/`, con carga antes de arrancar y qué mostrar mientras tanto o si fallan |
| Origen de los assets | Si proceden de terceros (por ejemplo, extraídos de un juego ajeno), avisar y preguntar si hay permiso para publicarlos |
| Sonido | Sin soporte. Decidir silencio, bloqueo de reproducción automática y comportamiento en pausa y al salir |
| Lienzo | `.crt-screen` es 4:3. Otras proporciones, paneles laterales o segundos canvas (siguiente pieza) se dibujan dentro de un único canvas de 800×600 |
| DOM del original | HUD, overlays, botones, selector de tema y `localStorage` se eliminan o se sustituyen |
| Final de partida | "Victoria" o "último nivel" deben acabar en el modal, o necesitan algo que hoy no existe |
| Alto disponible | La CRT ocupa el ancho de la columna; en ventanas bajas no cabe entera bajo la barra. Un juego que usa todo el alto queda cortado |
| Colores | El tema tiene pocos tonos neón; comprobar que alcanzan para distinguir los elementos |
| Aleatoriedad y tiempo | `Math.random` y `performance.now` están permitidos dentro del motor, no al importar |

## 7. Decisiones ya tomadas

No se vuelven a preguntar:

- Port a TypeScript con motor independiente de React. Sin iframe.
- Jugabilidad idéntica al código original, con sus mismas constantes.
- La puntuación, vidas y nivel van en la barra de la plataforma; en el canvas solo lo propio del juego.
- El modal de la plataforma es el único final de partida; sin "GAME OVER" en el canvas ni reinicio por tecla.
- La partida empieza sola, sin pantalla de inicio.
- Paleta neón del tema con brillo suave, diseñada con `/frontend-design`.
- Cada puntuación guardada es una fila en `scores`.
- No se modifican los ficheros de `references/`.
- Sin abstracciones compartidas entre juegos hasta que se repitan de verdad.
- Sin tests automatizados en el repositorio.

## 8. Verificación y trampas conocidas

Pasar a los criterios y riesgos de la spec lo que aplique.

- **Paridad:** ejecutar en Node el original y el port con la misma semilla de `Math.random` y las mismas entradas, comparando frame a frame el estado, la puntuación y el dibujo. Es la forma de demostrar "jugabilidad idéntica". Se hace fuera del repositorio y **antes** de cambiar la paleta, quitando de una copia del original lo que el port elimina. La spec dice qué se normaliza: `dt` con el mismo límite en ambos, mismo `performance.now` inicial y, si el lienzo se recompone, coordenadas relativas a cada zona.
- `npx tsc --noEmit`, `npm run lint` y `npm run build`, también con las variables de Supabase vacías. Ya existían un aviso de lint en `demos/Demo.tsx` y dos mensajes `Unexpected cache miss` en el build sin configuración.
- Navegador a 375, 768 y 1280 px. `body` oculta el scroll horizontal: medir el ancho de los elementos, no solo el de la página.
- Consola sin errores. `next dev` en frío sin bucles de recarga (`AbortSignal.timeout()` en lecturas cacheadas los provoca).
- Salir y volver al juego tres veces: un solo bucle y la misma velocidad.
- Puntuaciones de prueba con un prefijo reconocible (`QA`) y borradas al terminar.
- Capturas en `.playwright-screenshots/`.
- Cerrar los servidores. En Windows pueden quedar procesos `next` huérfanos; arrancarlos con `exec node node_modules/next/dist/bin/next ...` permite detenerlos.
