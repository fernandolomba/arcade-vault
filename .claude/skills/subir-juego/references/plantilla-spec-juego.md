# Plantilla de spec para subir un juego

Mismas secciones que `specs/08-juego-bloque-buster.md`. Lo que va entre `<…>` se sustituye; lo que no aplique se quita. No es texto para copiar sin más: cada criterio debe describir **este** juego.

---

# SPEC <NN> — Juego real: <TÍTULO> (<nombre del original>)

> **Estado:** Borrador
> **Depende de:** SPEC 04, SPEC 05, SPEC 06<, y las specs que añadieron lo que este juego usa>
> **Fecha:** <fecha de la sesión>
> **Objetivo:** <Una frase: portar la carpeta X a TypeScript y hacerlo jugable en `/juegos/<id>/jugar`, integrado con la plataforma.>

---

## Por qué existe esta spec

<Qué trae el original que no encaja y qué fija este juego para los siguientes.>

---

## Alcance

**Dentro:**

- Port de <ficheros> a `lib/games/<id>/`.
- Jugabilidad idéntica al original, incluido <mecánicas poco evidentes>.
- <Cada ampliación de la plataforma, una por línea.>
- Registro del motor en `lib/games/registry.ts`.
- Catálogo: <reutilizar la entrada sin cambios / actualizarla / insertarla>. Solo hay migración si cambian datos.
- <Paleta, portada y etiquetas.>

**Fuera de alcance (para otras specs):**

- <Lo descartado al preguntar.>
- Otros juegos.
- Autenticación y protección contra trampas.
- Modificar los ficheros de `references/`.
- Tests automatizados.

---

## Modelo de datos

<Tipos nuevos o cambiados del contrato, en un fragmento corto. Si el contrato no cambia, decirlo.>

Definición en el registro:

| Id | `initialStats` | `controls` |
| -- | -------------- | ---------- |
| `<id>` | <contadores iniciales> | "<texto del aviso de teclado>" |

<Datos del catálogo que cambian y nombre de la migración, o que no cambia nada. Las puntuaciones usan la tabla `scores` existente.>

Ficheros:

| Fichero | Contenido |
| ------- | --------- |

Convenciones:

- <Cómo se reparte el espacio de 800×600.>
- <Constantes del original y dónde están.>
- <Cuándo se llama a `onStats` y `onGameOver` en este juego.>
- <Qué se elimina del original.>

Controles:

| Tecla | Acción | ¿Se repite al mantenerla? |
| ----- | ------ | ------------------------- |

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías que correspondan (Next 16).

Cada paso deja la app funcionando y termina con su verificación. Si un paso pasa de unas 50 líneas, se divide. Orden base:

1. <Solo si hay huecos> Ampliaciones de la plataforma (contrato, reproductor y detalle), sin cambiar el comportamiento de los juegos ya subidos. Verificación: <esos juegos funcionan igual>.
2. Paleta con los colores originales y entidades o estado del juego, separado del dibujo.
3. Entrada.
4. Motor, reglas: estado, movimiento, colisiones, puntos, niveles y final.
5. Motor, ejecución: dibujo, ajuste de resolución, bucle, callbacks, `pause`, `resume` y `destroy`.
6. Comparación con el original. Verificación: no hay diferencias.
7. Definición en el registro. Verificación: se juega en `/juegos/<id>/jugar`.
8. Con `/frontend-design`, paleta neón, portada y avisos.
9. <Solo si cambian datos> Escribir y aplicar la migración del catálogo. Si inserta o cambia la portada, la clase CSS ya existe.
10. <Solo si se decidió> Borrar las puntuaciones simuladas de `<id>`, pidiendo confirmación antes.

---

## Criterios de aceptación

**Build**

- [ ] `npm run build` termina sin errores, también con las variables de Supabase vacías.
- [ ] `npx tsc --noEmit` termina sin errores y `npm run lint` no añade errores ni avisos.

**Juego**

- [ ] Al entrar, la partida empieza sola con <estado inicial exacto>.
- [ ] <Un criterio por control.>
- [ ] <Un criterio por regla: puntos, niveles, velocidad, mecánicas, condición de derrota.>
- [ ] <Solo si se quita algo del original: un criterio por cada cosa, como "no suena nada" o "el ratón no hace nada".>
- [ ] La comparación con el original, con las mismas entradas (y la misma semilla si hay azar), no muestra diferencias.

**Plataforma**

- [ ] La barra muestra exactamente los contadores del juego (<cuáles>), con sus valores reales, y el canvas no los repite.
- [ ] El puntaje solo cambia por acciones del juego.
- [ ] <Condición de derrota> abre "FIN DEL JUEGO" con la puntuación de la partida.
- [ ] <Solo si se puede ganar> <Condición de victoria> abre el modal con "¡COMPLETASTE EL JUEGO!" y la puntuación de la partida.
- [ ] FIN congela el juego y abre el modal con "FIN DEL JUEGO" y la puntuación del momento.
- [ ] "GUARDAR PUNTUACIÓN" crea una fila en `scores` con `game_id` `<id>` y los puntos de la partida<, tanto al perder como al ganar>.
- [ ] La marca aparece en el salón, el detalle, la biblioteca y la home sin recargar.
- [ ] "JUGAR DE NUEVO" inicia una partida limpia<, y el siguiente modal no arrastra la victoria>.
- [ ] PAUSA, `P` y `Escape` congelan y reanudan; ocultar la pestaña pausa.
- [ ] Al reanudar, nada salta ni avanza de golpe.
- [ ] Las teclas del juego no desplazan la página al jugar y funcionan normal fuera.
- [ ] En el campo de iniciales se puede escribir cualquier letra.
- [ ] Tras salir y volver tres veces hay partida nueva, un solo bucle y una sola acción por pulsación.

**Presentación y resto de la app**

- [ ] El canvas llena la pantalla CRT a 375, 768 y 1280 px, sin elementos fuera del ancho. <Si el juego no es 4:3, dónde queda centrado.>
- [ ] A 1280×800, sin desplazar la página, se ven la barra de la partida y la pantalla entera.
- [ ] Al emular un dispositivo táctil se ve el texto de controles de este juego.
- [ ] El detalle muestra las etiquetas y controles correctos, y los textos no prometen lo que no existe.
- [ ] Los juegos ya subidos (<lista según el registro>) funcionan como antes, y también la maqueta de un juego que siga sin motor (<cuál>).
- [ ] La consola no muestra errores ni warnings de React o de hidratación.

---

## Decisiones

- **Sí:** <decisión>. <Motivo.>
- **No:** <alternativa descartada>. <Motivo.>

<Qué sustituye de specs anteriores, incluidos criterios que usaban este juego como ejemplo de maqueta.>

---

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |

---

## Qué **no** está en esta spec

- <Repetir lo que queda fuera.>

Cada una de estas cosas, si se aborda, va en su propia spec.
