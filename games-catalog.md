# Catálogo de juegos

Copia local de la tabla `public.games` de Supabase. Si hay dudas, manda Supabase. Los juegos sin motor en `lib/games/registry.ts` se muestran como maqueta.

| id              | Título        | Categoría | Color   | Descripción                                             |
| --------------- | ------------- | --------- | ------- | ------------------------------------------------------- |
| `bloque-buster` | BLOQUE BUSTER | ARCADE    | cyan    | Rebota la pelota y destruye muros de neón.              |
| `caida`         | CAÍDA         | PUZZLE    | magenta | Encaja las piezas antes de que el techo te aplaste.     |
| `serpentina`    | SERPENTINA    | ARCADE    | green   | Crece sin morder tu cola ni tocar los bordes.           |
| `gloton`        | GLOTÓN        | ARCADE    | yellow  | Devora puntos y escapa de los fantasmas.                |
| `invasores`     | INVASORES     | SHOOTER   | green   | Defiende el planeta de filas alienígenas.               |
| `rocas`         | ROCAS         | SHOOTER   | yellow  | Pulveriza asteroides en gravedad cero.                  |
| `ranaria`       | RANARIA       | ARCADE    | green   | Cruza la autopista de pixeles.                          |
| `duelo-pixel`   | DUELO PIXEL   | VERSUS    | cyan    | Dos paletas. Una pelota. Reflejos máximos.              |
| `frogger`       | FROGGER       | ARCADE    | green   | Cruza la carretera y el río sin convertirte en papilla. |

Al añadir o cambiar un juego (nueva migración en `supabase/migrations/`), actualiza este fichero.
