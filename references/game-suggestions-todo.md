# Sugerencias de juegos (TODO)

Recomendaciones del agente `game-planner`, 2026-12-08. Contexto: jugables Rocas, Caída, Bloque Buster y Serpentina. En el catálogo sin motor: Glotón, Invasores, Ranaria y Duelo Pixel.

Ninguno de los 20 candidatos nuevos tiene código base en `references/started-games/`, así que todos van por `/spec` (no por `/subir-juego`). Cada uno necesita fila nueva en la tabla `games` y portada.

## Pendientes del catálogo actual

- [ ] **Ranaria (Frogger)** — principal. ARCADE, esfuerzo medio. Puntos por carril avanzado más tiempo sobrante. Ficha ya en catálogo (`cover-rana`), sin migración.
- [ ] **Invasores (Space Invaders)** — SHOOTER, esfuerzo medio-bajo. Encaja muy bien con el ranking, pero solapa con Rocas.
- [ ] **Glotón (Pac-Man)** — pospuesto. Esfuerzo alto (laberinto y 4 fantasmas con IA).
- Duelo Pixel (Pong) — descartado. VERSUS: su puntuación no es comparable en un ranking global.
- [ ] **Fusión (2048)** — fuera del catálogo. PUZZLE, esfuerzo bajo. Por turnos, menos arcade.

## 20 candidatos nuevos

### Arcade clásico

- [ ] **Esquiva** (Dodger) — ARCADE, bajo. Segundos sobrevividos y gemas, con multiplicador mientras no te rozan.
- [ ] **Atrapa** (Kaboom!) — ARCADE, bajo. Objetos atrapados; se pierde una vida si cae una bomba.
- [ ] **Pirámide** (Q*bert) — ARCADE, medio. Cubos cambiados, bonus por pirámide completa y por enemigos capturados.
- [ ] **Excavador** (Dig Dug) — ARCADE, alto. Enemigos según profundidad y rocas. Mejor después de Glotón.

### Puzle y lógica

- [ ] **Gemas Relámpago** (match-3 de 60 s) — PUZZLE, medio. Tríos, cascadas con multiplicador y bonus por combinaciones de 4 o 5.
- [ ] **Virus** (Dr. Mario) — PUZZLE, medio. Virus eliminados por nivel y velocidad. Reutiliza la base de Caída.
- [ ] **Campo Minado** (Buscaminas) — PUZZLE, bajo. Casillas seguras y bonus de tiempo, con tableros encadenados en 120 s.
- [ ] **Apagón** (Lights Out) — PUZZLE, bajo. Tableros resueltos con bonus por pocos movimientos, reloj de 90 s. Poca profundidad.

### Disparos y acción

- [ ] **Ciempiés** (Centipede) — SHOOTER, medio. Segmentos, araña según distancia y bonus por oleada.
- [ ] **Defensa Urbana** (Missile Command) — ARCADE, bajo-medio. Misiles interceptados y bonus por ciudades restantes. Se juega con cursor.
- [ ] **Arena Robótica** (Robotron) — SHOOTER, medio. Robots, humanos rescatados y multiplicador por oleada. Dos controles a la vez.
- [ ] **Cielo Hostil** (shmup vertical) — SHOOTER, medio-alto. Enemigos, combos y jefes. El más parecido a Invasores.

### Carreras y deportes

- [ ] **Turbo Neón** (Pole Position) — CARRERAS, medio. Metros y adelantamientos. Crea la categoría CARRERAS.
- [ ] **Tiro Libre** (baloncesto) — DEPORTES, bajo. Canastas en 60 s con racha. Crea la categoría DEPORTES.
- [ ] **Hoyo Neón** (minigolf de 9 hoyos) — DEPORTES, medio. `max(0, par + 3 - golpes)` por hoyo y bonus de rapidez.
- [ ] **Carril Letal** (runner de 3 carriles) — CARRERAS, bajo. Distancia y monedas. Alternativa a Turbo Neón: no hacer los dos.

### Habilidad y reflejos

- [ ] **Aleteo** (Flappy) — ARCADE, bajo. +1 por obstáculo superado. Una sola tecla.
- [ ] **Saltarín** (Doodle Jump) — ARCADE, medio. Altura alcanzada más bonus por muelles y enemigos.
- [ ] **Eco** (Simon) — PUZZLE, bajo. Secuencia más larga repetida, con bonus de velocidad.
- [ ] **Topo Loco** (Whack-a-mole) — ARCADE, bajo. Aciertos en 60 s con racha y penalización por bombas. Poca profundidad.

## Descartados en esta ronda

- Galaga: solapa casi del todo con Invasores.
- Defender: esfuerzo alto para lo que aporta frente a Arena Robótica.
- Billar de puntería: sin puntuación natural en solitario.

## Orden sugerido

1. Ranaria (sin migración).
2. Aleteo, Esquiva y Gemas Relámpago (variedad con poco esfuerzo).
3. Defensa Urbana (el control más distinto).
