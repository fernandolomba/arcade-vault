---
name: sugerencias-juegos
description: Historial de juegos sugeridos por game-planner para Arcade Vault, con veredicto, motivo y estado (sugerido/aceptado/rechazado/pospuesto/hecho)
metadata:
  type: project
---

Contexto a 2026-12-08 (tras PR #17, verificado de nuevo en ronda 2): jugables rocas, caida, bloque-buster y serpentina. En el catálogo (tabla games) siguen sin motor: gloton, invasores, ranaria, duelo-pixel. references/started-games/ solo tiene 02-05, todos ya portados: cualquier juego nuevo va por `/spec` (sin código base), no por `subir-juego`. Verificar contra lib/games/registry.ts de `main` (hacer `git fetch` antes: una rama desactualizada ya provocó recomendar un juego ya hecho).

## Ronda 1 (2026-12-08)
1. **Serpentina (Snake)** — `hecho`. Spec 09, PR #17 (2026-12-07).
2. **Ranaria (Frogger)** — `sugerido`, principal en rondas 1 y 2. Máxima variedad (timing/esquivar, ARCADE de avance), score por avance + tiempo restante; esfuerzo medio; vía `/spec`.
3. **Invasores (Space Invaders)** — `sugerido`, 2.ª opción. Leaderboard ideal, esfuerzo medio-bajo; solapa SHOOTER con Rocas.
4. **Glotón (Pac-Man)** — `pospuesto`. Gran encaje, esfuerzo alto (laberinto + IA de 4 fantasmas).
5. **Duelo Pixel (Pong)** — `descartado`. VERSUS, score no comparable en ranking global.

## Ronda 2 (2026-12-08, mismo día)
Sin cambios de contexto respecto a ronda 1; se repite orden Ranaria > Invasores > Glotón.
6. **Fusión (2048), candidato NUEVO fuera del catálogo** — `sugerido` (4.º). Motivo: refuerza PUZZLE (solo Caída), esfuerzo bajo, score claro; pega: requiere migración (fila nueva + portada) y es por turnos (menos "arcade").

## Ronda 3 (2026-12-08): 20 candidatos nuevos, todos `sugerido`, todos vía `/spec` y con fila nueva en `games` + portada
- **Arcade clásico:** Esquiva (Dodger, bajo), Atrapa (Kaboom!, bajo), Pirámide (Q*bert, medio), Excavador (Dig Dug, alto; después de Glotón).
- **Puzle:** Gemas Relámpago (match-3 60 s, medio), Virus (Dr. Mario, medio, reutiliza base de Caída), Campo Minado (bajo), Apagón (Lights Out, bajo).
- **Disparos/acción:** Ciempiés (Centipede, medio), Defensa Urbana (Missile Command, bajo-medio), Arena Robótica (Robotron, medio), Cielo Hostil (shmup vertical, medio-alto).
- **Carreras/deportes:** Turbo Neón (pseudo-3D, medio; crea categoría CARRERAS), Tiro Libre (baloncesto, bajo; categoría DEPORTES), Hoyo Neón (minigolf, medio), Carril Letal (runner, bajo; alternativa a Turbo Neón).
- **Habilidad/reflejos:** Aleteo (Flappy, bajo), Saltarín (Doodle Jump, medio), Eco (Simon, bajo), Topo Loco (Whack-a-mole, bajo).
- Descartados en la ronda: Galaga (solapa Invasores), Defender (esfuerzo alto), billar (sin score natural).

**How to apply:** no repetir estas sugerencias como nuevas; si el usuario decide, actualizar el estado aquí. Comprobar siempre `origin/main` y `references/started-games/` antes de recomendar.
