# Snake

Snake en JavaScript sin dependencias, con las frutas en pixel art de `../05-snake-assets/`.

## Cómo ejecutarlo

Abre `index.html` en el navegador, o sirve la carpeta con cualquier servidor estático:

```bash
python -m http.server 8000
```

## Controles

| Tecla                     | Acción                                        |
| ------------------------- | --------------------------------------------- |
| Flechas o `W` `A` `S` `D` | Empezar y girar                               |
| `P` o `Escape`            | Pausar y seguir                               |
| `Espacio` o `Enter`       | Jugar de nuevo al terminar; seguir en pausa   |

La partida también se pausa sola al cambiar de ventana o pestaña.

## Reglas

- Tablero de 20 × 15 celdas. La serpiente empieza con 3 y se mueve hacia la derecha.
- Cada fruta alarga la serpiente una celda y suma 10 puntos por el nivel actual.
- Se sube de nivel cada 5 frutas. Un paso dura 150 ms en el nivel 1 y 8 ms menos en cada nivel, con un mínimo de 70 ms.
- Tocar un borde o el propio cuerpo termina la partida. Se puede entrar en la celda que la cola abandona en ese paso.
- Se guardan hasta dos giros por adelantado. No se puede dar media vuelta.
- Si la serpiente llena el tablero, la partida se gana.
- La fruta es una de 22, elegida al azar sin repetir la anterior. Todas valen lo mismo.
- El récord se guarda en `localStorage`.

## Ficheros

| Fichero             | Contenido                                          |
| ------------------- | -------------------------------------------------- |
| `index.html`        | Marcador, tablero y pantallas                      |
| `style.css`         | Estilos                                            |
| `logic.js`          | Reglas, sin dibujo ni acceso al navegador          |
| `game.js`           | Dibujo, teclado, bucle y pantallas                 |
| `assets/sprites.js` | Recortes y nombres de cada fruta                   |
| `assets/fruits.png` | Copia de la hoja de sprites                        |

## Origen de las imágenes

`fruits.png` procede de <https://www.spriters-resource.com/browser_games/googlesnakegame/>, que recoge gráficos del juego Snake de Google. Conviene revisar los permisos antes de publicarlo.

En esta copia, los nombres de las frutas se han corregido: en `05-snake-assets/sprites.js` no corresponden a su recorte.
