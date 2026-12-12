# Cómo se conecta un juego a Arcade Vault

Resumen de las specs de juegos, skins y táctil. Los ficheros del proyecto mandan sobre este documento.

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
| Registro | `lib/games/registry.ts` | Definición del juego: motor, valores iniciales, texto de controles, mando táctil y skins |
| Motor | `lib/games/<id>/` | Nuevo. Modelos: ver más abajo |
| Canvas | `components/game-canvas.tsx` | Normalmente nada |
| Skins | `lib/games/skins.ts` | Nada: ids y etiquetas comunes |
| Táctil | `lib/games/touch-keys.ts`, `components/touch-controls.tsx` | Nada: el juego solo declara `touch` |
| Reproductor | `components/game-player.tsx` | Solo si hay un hueco |
| Detalle | `app/juegos/[id]/page.tsx` | Etiqueta de controles, si el juego no es de teclado |
| Estilos | `app/globals.css` | Portada `cover-*` y estilos nuevos |
| Catálogo | `supabase/migrations/` | Migración de datos |

La carpeta del motor usa el mismo id que el catálogo. `lib/games.ts` (tipos) convive con `lib/games/`; no se crea `lib/games/index.ts`.

Tres modelos; conviene partir del que más se parezca al juego nuevo:

| | `lib/games/rocas/` | `lib/games/caida/` | `lib/games/bloque-buster/` |
| --- | --- | --- | --- |
| Tipo de juego | Físicas continuas, entidades | Rejilla, reglas por turnos de caída | Pelota y paleta, niveles fijos, sin azar |
| Ficheros | `entities`, `input`, `palette`, `engine` | `board`, `input`, `palette`, `engine` | `levels`, `state`, `input`, `palette`, `engine` |
| Entrada | Teclas mantenidas, leídas en cada frame | Cada `keydown`, con repeticiones, aplicado al recibirlo | Teclas mantenidas, leídas en cada frame |
| Reglas | Repartidas entre entidades y motor | Tablero aparte; el resto en el motor | `state.ts`, sin dibujo ni navegador |
| Final | Sigue una animación tras el final | El bucle se detiene y queda un fotograma | Se detiene el bucle; se puede perder o ganar |
| Barra | Puntos, vidas, nivel | Puntos, líneas, nivel | Puntos, vidas, nivel |

Separar las reglas del dibujo, como `bloque-buster`, permite compararlas con el original aunque el port dibuje otra cosa. `serpentina` y `frogger` también tienen `state.ts`.

## 2. Contrato del motor

Leer `lib/games/engine.ts` y `lib/games/registry.ts`. Hoy: una fábrica `(canvas, { onStats, onGameOver }, options?) => { pause, resume, setSkin?, destroy }`, y la partida arranca al crearla. `options.skin` es el id de skin (uno desconocido usa la de por defecto) y `setSkin` la cambia en caliente.

`GameStats` es `{ score, level, lives?, lines?, length? }`. El registro guarda por juego una `GameDefinition` con `createEngine`, `initialStats`, `controls`, `touch?`, `skins?` y `defaultSkin?`, y se consulta con `getGameDefinition(id)`. Las definiciones (y sus `skins`) son constantes del módulo: crearlas en cada render reiniciaría el motor. `initialStats` declara los mismos contadores que enviará `onStats`.

Reglas que el motor debe cumplir:

- Estado dentro de la fábrica; sin variables globales de partida.
- Ningún módulo accede a `window` o `document` al importarse (el registro se importa también en el servidor).
- Espacio de juego de 800×600 unidades. La resolución se ajusta a `devicePixelRatio` con `ResizeObserver` y se redibuja tras cambiar de tamaño.
- `onStats` al empezar y solo cuando cambia algún valor.
- `onGameOver(finalScore, result?)` una sola vez por partida. `result` es `"lost"` o `"won"` (`GameResult`); sin valor cuenta como derrota. **Antes** se llama a `onStats` con los valores finales: el reproductor usa `result` para el título del modal, pero ignora `finalScore`, y el modal y el guardado toman la puntuación de `onStats`.
- El final puede producirse en un frame o dentro de una pulsación; en ambos casos se respeta ese orden.
- Si tras el final no hay animación, se detiene el bucle, `resume` no lo reinicia y un cambio de tamaño redibuja el último fotograma.
- `resume` no acumula el tiempo en pausa. El bucle limita `dt` para no dar saltos.
- `destroy` es idempotente: cancela el `requestAnimationFrame` y retira listeners y observadores.
- Se programa el siguiente frame antes de llamar a los callbacks, porque pueden pausar o destruir el motor.
- El teclado solo se atiende, con `preventDefault`, mientras la partida está en curso y sin pausa. Si la entrada guarda teclas mantenidas, se vacía al perder el foco la ventana. Un juego que actúa por evento puede entregar cada `keydown` en lugar de consultarlas por frame.
- Los colores van en `palette.ts` con los hexadecimales del tema (el canvas no resuelve `var()`). El brillo `shadowBlur` se escala con `canvas.width / 800`.
- Para escribir con la fuente pixel del tema, leer `--font-pixel` con `getComputedStyle(canvas)` al crear el motor (ver `caida/engine.ts`).
- La puntuación se limita en el motor a `MAX_SCORE` de `lib/scores.ts` si el original no tiene tope.

## 3. Lo que la plataforma ya hace

No se reimplementa en el motor:

- Barra con jugador, puntuación y nivel, más vidas, líneas y largo solo si el juego los declara.
- Mando táctil (D-pad y botones A y B) según `touch`; emite `keydown` / `keyup` sintéticos, así que el motor solo atiende el teclado. Sin `touch`, aviso de teclado con el texto `controls`.
- Selector de skin, si el juego declara `skins`, guardado en `localStorage`.
- Etiqueta "TECLADO / TÁCTIL" en el detalle (hoy fija para todos).
- Pantalla 4:3 ajustada al alto de la ventana (`.crt:has(.has-engine)` en `app/globals.css`).
- Pausa con el botón, con `P` o `Escape` y automática al ocultar la pestaña.
- Botón FIN y modal de final: "FIN DEL JUEGO", o "¡COMPLETASTE EL JUEGO!" si el motor avisa de `"won"`. El botón FIN siempre muestra el primero. Al terminar la partida sola, el motor no se pausa y la animación final sigue.
- "JUGAR DE NUEVO": remonta el canvas y crea un motor nuevo.
- Reinicio al salir y volver a la ruta (Next conserva el estado con `cacheComponents`).
- Guardado de la puntuación y rankings.

Los juegos sin motor muestran una maqueta con puntuación simulada, que debe seguir funcionando.

## 4. Catálogo

Tabla `public.games`; la lee `lib/games-data.ts`. `lib/games.ts` ya no contiene juegos.

- **Reutilizar la entrada equivalente** si existe y aún no tiene motor, como se hizo con `rocas` (Asteroids), `caida` (Tetris) y `bloque-buster` (Arkanoid). Así no hay duplicados ni cambian las URL.
- **Si no existe**, insertar una fila: `id` en kebab-case, textos, `category` (`ARCADE`, `PUZZLE`, `SHOOTER`, `VERSUS`), `color` (`cyan`, `magenta`, `yellow`, `green`), `sort_order` único y `cover`. La clase `cover` debe existir en `app/globals.css` antes de aplicar la migración.
- Todo cambio va en una migración, aplicada con el MCP de Supabase. El fichero usa la versión que muestre la lista de migraciones. Si cambia el esquema, se regenera `lib/supabase/database.types.ts`.
- La base de datos es compartida con `main`. Una migración que borre o renombre algo se aplica **después** de fusionar la rama.
- Tablas nuevas: revocar permisos y conceder solo los necesarios, con RLS.
- El catálogo se cachea horas. En desarrollo basta reiniciar; en producción, la home, la biblioteca y el salón pueden tardar 1 h.

## 5. Puntuaciones

Automáticas para cualquier juego del catálogo: `app/actions/scores.ts`, `lib/scores.ts`, `lib/scores-data.ts`, tabla `scores` y vista `game_stats`.

- Puntos enteros entre 0 y 10.000.000. Comprobar que el juego no puede salirse.
- Si el juego tiene una puntuación máxima alcanzable (en `bloque-buster`, 2.080), quienes lo completen empatarán. Avisarlo en la spec.
- Si el juego usaba la maqueta, puede haber **marcas simuladas** con su id. Borrarlas es un paso que requiere confirmación explícita; los roles públicos no pueden hacerlo.

## 6. Huecos a revisar

| Hueco | Estado al escribir esto (comprobar) |
| --- | --- |
| Barra | `score` y `level` son obligatorios; `lives`, `lines` y `length`, opcionales. Otro contador (tiempo, récord) o un juego sin niveles necesita ampliar el contrato y el reproductor. No hay contadores genéricos |
| Teclado | Cada juego tiene su `input.ts`. Comprobar qué teclas usa y si actúa por pulsación (con la **repetición al mantener**, de la que dependen muchos originales) o por tecla mantenida |
| Teclas reservadas | `P` y `Escape` son de la plataforma; el motor no las usa |
| Ratón o táctil | Táctil: declarar en `touch` las flechas y botones usados. Más de dos acciones o gestos no caben. Ratón sin soporte |
| Assets | Sin soporte. Irían en `public/games/<id>/`, con carga antes de arrancar y qué mostrar mientras tanto o si fallan. En la spec 08 se sustituyeron los sprites por dibujo neón en el canvas |
| Origen de los assets | Si proceden de terceros (por ejemplo, extraídos de un juego ajeno), avisar y preguntar si hay permiso para publicarlos |
| Sonido | Sin soporte. Decidir silencio, bloqueo de reproducción automática y comportamiento en pausa y al salir. En la spec 08 se quitó |
| Lienzo | `.crt-screen` es 4:3. Otras proporciones, paneles laterales o segundos canvas (siguiente pieza) se dibujan dentro de un único canvas de 800×600 |
| DOM del original | HUD, overlays, botones, selector de tema y `localStorage` se eliminan o se sustituyen |
| Menús propios | La pausa de la plataforma no admite opciones (selector de nivel, dificultad). Mirar si permiten puntuar con ventaja; el selector de la spec 08 dejaba repetir niveles y se quitó |
| Final de partida | La derrota y la victoria ya tienen modal. Es un hueco cualquier otro desenlace (empate, dos jugadores, tiempo agotado con mensaje propio) |
| Móvil | A 375 px la pantalla mide unos 295×221; un juego vertical queda muy pequeño |
| Colores | El tema tiene pocos tonos neón. `caida/palette.ts` añade violeta, azul y naranja; reutilizarlos antes de inventar otros |
| Aleatoriedad y tiempo | `Math.random` y `performance.now` están permitidos dentro del motor, no al importar |

## 7. Decisiones ya tomadas

No se vuelven a preguntar:

- Port a TypeScript con motor independiente de React. Sin iframe.
- Jugabilidad idéntica al código original, con sus mismas constantes.
- Los contadores van en la barra de la plataforma; en el canvas solo lo propio del juego.
- Contadores opcionales declarados uno a uno; contadores genéricos solo cuando un juego los necesite.
- Valores iniciales y texto de controles en el registro, no en la tabla `games`.
- El motor ignora las teclas con `Ctrl`, `Meta` o `Alt`.
- El modal de la plataforma es el único final de partida; sin "GAME OVER" en el canvas ni reinicio por tecla.
- Un juego que se puede completar avisa con `"won"`; no se repiten niveles para evitar el final.
- La partida empieza sola, sin pantalla de inicio.
- Paleta neón del tema con brillo suave, diseñada con `/frontend-design`.
- Cada puntuación guardada es una fila en `scores`.
- No se modifican los ficheros de `references/`.
- Sin abstracciones compartidas entre juegos hasta que se repitan de verdad.
- Sin tests automatizados en el repositorio.

## 8. Verificación y trampas conocidas

Pasar a los criterios y riesgos de la spec lo que aplique.

- **Paridad:** ejecutar en Node el original y el port con la misma semilla de `Math.random` y las mismas entradas, comparando frame a frame el estado, la puntuación y el dibujo. Es la forma de demostrar "jugabilidad idéntica". Se hace fuera del repositorio y **antes** de cambiar la paleta, quitando de una copia del original lo que el port elimina. La spec dice qué se normaliza: `dt` con el mismo límite en ambos, mismo `performance.now` inicial y, si el lienzo se recompone, coordenadas relativas a cada zona. Si el port dibuja otra cosa (sin los sprites), se compara el estado y no el dibujo.
- En un juego sin azar, variar `dt` entre partidas y hacer que el jugador automático apunte con error y falle a veces.
- Si se puede ganar y el jugador no controla bien la trayectoria, comprobar con `dt` constante (de 30 a 240 Hz) que la victoria es alcanzable.
- El motor se puede probar en Node con un canvas simulado: orden de `onStats` y `onGameOver`, pausa, límite de `dt` y `destroy`.
- `npx tsc --noEmit`, `npm run lint` y `npm run build`, también con las variables de Supabase vacías. Ya existían un aviso de lint en `demos/Demo.tsx` y dos mensajes `Unexpected cache miss` en el build sin configuración.
- Navegador a 375, 768 y 1280 px. `body` oculta el scroll horizontal: medir el ancho de los elementos, no solo el de la página. El menú lateral cerrado queda fuera del ancho a propósito.
- A 375 px, el botón "GUARDAR PUNTUACIÓN" ya se salía del modal en todos los juegos (visto en la spec 08; comprobar si sigue).
- Consola sin errores. `next dev` en frío sin bucles de recarga (`AbortSignal.timeout()` en lecturas cacheadas los provoca).
- Salir y volver al juego tres veces: un solo bucle, la misma velocidad y una pulsación, una acción.
- A 1280×800, sin desplazar la página, se ven la barra de la partida y la pantalla entera.
- En la comparación, un jugador aleatorio apenas avanza: escribir uno que juegue con criterio y, si hace falta, una semilla que evite las piezas difíciles, para llegar a niveles altos y a las mecánicas raras. Anotar lo que no se alcance.
- En el navegador se puede leer el estado del canvas con `getImageData` y comprobar con un espía de `fillText` que no hay textos de más. Probar rotaciones o movimientos con un elemento que no sea simétrico.
- Para llegar al final en el navegador, un jugador automático que lea el canvas y el reloj simulado de Playwright (`page.clock`). Una partida larga tarda varios minutos.
- `page.clock` sustituye `requestAnimationFrame`: para contar bucles, o para comprobar que las vistas se actualizan sin recargar, usar una página con el reloj real.
- Puntuaciones de prueba con un prefijo reconocible (`QA`) y borradas al terminar. El borrado pide una confirmación que caduca; si caduca, repetir la llamada.
- Capturas en `.playwright-screenshots/`.
- Cerrar los servidores. En Windows pueden quedar procesos `next` huérfanos; arrancarlos con `exec node node_modules/next/dist/bin/next ...` permite detenerlos.
