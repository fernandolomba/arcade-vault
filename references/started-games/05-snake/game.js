// Dibujo, teclado, bucle y pantallas. Las reglas están en logic.js.
(function () {
  "use strict";

  const { COLS, ROWS, DIRECTIONS, OPPOSITE, tickMs, createState, turn, step } =
    window.SnakeLogic;
  const ATLAS = window.SPRITE_ATLAS;

  const CELL = 40;
  const WIDTH = COLS * CELL;
  const HEIGHT = ROWS * CELL;
  const SPRITE_SCALE = 0.25; // la fruta más ancha ocupa poco más de una celda
  const BODY_WIDTH = 28;
  const TIP_WIDTH = 12;
  const TAPER_LENGTH = 3 * CELL; // tramo final que se estrecha
  const END_DELAY_MS = 600; // pausa antes de mostrar el final
  const BEST_KEY = "snake.best";

  const COLORS = {
    boardA: "#152247",
    boardB: "#19294f",
    body: "#3ee6b0",
    edge: "#0c6b5c",
    spot: "#24bd92",
    dead: "#ff6b6b",
    deadEdge: "#8c2438",
    deadSpot: "#e04a58",
    eye: "#ffffff",
    pupil: "#0d1530",
  };

  const KEYS = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    KeyW: "up",
    KeyS: "down",
    KeyA: "left",
    KeyD: "right",
  };

  const $ = (id) => document.getElementById(id);
  const canvas = $("board");
  const ctx = canvas.getContext("2d");
  const overlay = $("overlay");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sheet = new Image();

  let state;
  let phase = "loading"; // "ready" | "playing" | "paused" | "ended"
  let elapsed = 0; // ms acumulados hacia el siguiente paso
  let lastTime = null;
  let bobTime = 0; // reloj del balanceo de la fruta; se detiene en pausa
  let bulges = []; // pasos transcurridos desde cada bocado
  let endedAt = 0;
  let endTimer = 0;
  let best = readBest();

  // ── Récord ────────────────────────────────────────────────────────────────

  function readBest() {
    try {
      return Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      localStorage.setItem(BEST_KEY, String(value));
    } catch {
      // sin almacenamiento, el récord dura hasta cerrar la página
    }
  }

  // ── Pantallas ─────────────────────────────────────────────────────────────

  function showOverlay(kind, title, text, button) {
    overlay.dataset.kind = kind;
    // El aviso inicial va en la mitad del tablero donde no está la fruta.
    overlay.dataset.place =
      state && state.fruit && state.fruit.y > ROWS / 2 ? "top" : "bottom";
    $("overlay-title").textContent = title;
    $("overlay-text").textContent = text;
    $("overlay-button").textContent = button || "";
    $("overlay-button").hidden = !button;
    overlay.hidden = false;
    if (button) $("overlay-button").focus({ preventScroll: true });
  }

  function hideOverlay() {
    overlay.hidden = true;
    $("overlay-button").blur();
  }

  function updateHud() {
    $("score").textContent = state.score;
    $("level").textContent = state.level;
    $("length").textContent = state.snake.length;
    $("best").textContent = best;
  }

  function reset() {
    clearTimeout(endTimer);
    state = createState(ATLAS.fruits.length);
    phase = "ready";
    elapsed = 0;
    bulges = [];
    updateHud();
    showOverlay("ready", "Pulsa una flecha para empezar", "También sirve WASD.");
  }

  function pause() {
    if (phase !== "playing") return;
    phase = "paused";
    showOverlay("paused", "En pausa", "Pulsa P para seguir.", "Seguir");
  }

  function resume() {
    if (phase !== "paused") return;
    phase = "playing";
    lastTime = null; // el tiempo en pausa no cuenta
    hideOverlay();
  }

  function finish() {
    phase = "ended";
    endedAt = performance.now();
    const record = state.score > best;
    if (record) {
      best = state.score;
      saveBest(best);
    }
    updateHud();
    const won = state.outcome === "won";
    const summary = `${state.score} puntos${record ? ", nuevo récord" : ""}.`;
    endTimer = setTimeout(() => {
      showOverlay(
        won ? "won" : "lost",
        won ? "¡Tablero lleno!" : "Fin de la partida",
        summary,
        "Jugar de nuevo",
      );
    }, END_DELAY_MS);
  }

  // ── Teclado ───────────────────────────────────────────────────────────────

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (phase === "loading") return;
    const direction = KEYS[event.code];
    if (direction) {
      event.preventDefault();
      if (phase === "ready" && direction !== OPPOSITE[state.direction]) {
        turn(state, direction);
        phase = "playing";
        lastTime = null;
        hideOverlay();
      } else if (phase === "playing") {
        turn(state, direction);
      }
      return;
    }
    if (event.code === "KeyP" || event.code === "Escape") {
      event.preventDefault();
      if (phase === "playing") pause();
      else resume();
      return;
    }
    if (event.code === "Space" || event.code === "Enter") {
      event.preventDefault();
      // Solo cuando el final ya se ve, para no reiniciar sin querer.
      if (phase === "ended" && !overlay.hidden && !event.repeat) reset();
      else if (phase === "paused" && !event.repeat) resume();
    }
  });

  $("overlay-button").addEventListener("click", () => {
    if (phase === "paused") resume();
    else if (phase === "ended") reset();
  });
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });

  // ── Dibujo ────────────────────────────────────────────────────────────────

  const center = (cell) => ({
    x: cell.x * CELL + CELL / 2,
    y: cell.y * CELL + CELL / 2,
  });
  const mix = (a, b, t) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });

  function drawBoard() {
    ctx.fillStyle = COLORS.boardA;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = COLORS.boardB;
    for (let y = 0; y < ROWS; y++)
      for (let x = y % 2; x < COLS; x += 2)
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
  }

  function drawFruit(time) {
    const { fruit } = state;
    if (!fruit) return;
    const { x, y } = center(fruit);
    // halo claro: separa del fondo las frutas oscuras
    const halo = ctx.createRadialGradient(x, y, 4, x, y, 30);
    halo.addColorStop(0, "rgba(255, 246, 214, 0.34)");
    halo.addColorStop(1, "rgba(255, 246, 214, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(x - 30, y - 30, 60, 60);

    const sprite = ATLAS.fruits[fruit.kind];
    const w = sprite.w * SPRITE_SCALE;
    const h = sprite.h * SPRITE_SCALE;
    const bob = reducedMotion.matches ? 0 : Math.round(Math.sin(time / 240) * 2);
    ctx.drawImage(
      sheet,
      sprite.x,
      sprite.y,
      sprite.w,
      sprite.h,
      x - w / 2,
      y - h / 2 + bob,
      w,
      h,
    );
  }

  // Línea central del cuerpo: la cabeza y la cola se desplazan entre celdas.
  function spine(progress) {
    const cells = state.snake.map(center);
    const points = [mix(cells[1], cells[0], progress), ...cells.slice(1)];
    if (state.removedTail) {
      const from = center(state.removedTail);
      points.push(mix(from, cells[cells.length - 1], progress));
    }
    return points;
  }

  /** Punto del cuerpo a `distance` celdas de la cabeza, o `null` si no llega. */
  function pointAt(points, distance) {
    let left = distance * CELL;
    for (let i = 1; i < points.length; i++) {
      const length = Math.hypot(
        points[i].x - points[i - 1].x,
        points[i].y - points[i - 1].y,
      );
      if (left <= length)
        return mix(points[i - 1], points[i], length ? left / length : 0);
      left -= length;
    }
    return null;
  }

  function circle(point, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Una pasada completa por color, para que el borde rodee todo el cuerpo.
  function drawSilhouette(points, swollen, color, extra) {
    let total = 0;
    for (let i = 1; i < points.length; i++)
      total += Math.hypot(
        points[i].x - points[i - 1].x,
        points[i].y - points[i - 1].y,
      );
    const taper = Math.min(TAPER_LENGTH, total * 0.6);
    // grosor a `at` unidades de la cabeza
    const widthAt = (at) =>
      TIP_WIDTH +
      (BODY_WIDTH - TIP_WIDTH) * Math.min(1, Math.max(0, (total - at) / taper));

    // tramo grueso: de la cabeza al inicio de la cola
    ctx.strokeStyle = color;
    ctx.lineWidth = BODY_WIDTH + extra;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    let left = total - taper;
    for (let i = 1; i < points.length && left > 0; i++) {
      const length = Math.hypot(
        points[i].x - points[i - 1].x,
        points[i].y - points[i - 1].y,
      );
      const end =
        length > left ? mix(points[i - 1], points[i], left / length) : points[i];
      ctx.lineTo(end.x, end.y);
      left -= length;
    }
    ctx.stroke();

    // cola: círculos cada vez más pequeños
    for (let at = total - taper; at <= total; at += 2) {
      const point = pointAt(points, at / CELL);
      if (point) circle(point, (widthAt(at) + extra) / 2, color);
    }

    // los bultos encogen al llegar a la cola
    for (const distance of swollen) {
      const point = pointAt(points, distance);
      const radius = widthAt(distance * CELL) / 2 + 5;
      if (point) circle(point, radius + extra / 2, color);
    }
    circle(points[0], 17 + extra / 2, color);
  }

  function drawEyes(head, dead) {
    const forward = DIRECTIONS[state.direction];
    const side = { x: -forward.y, y: forward.x };
    for (const sign of [-1, 1]) {
      const eye = {
        x: head.x + forward.x * 5 + side.x * 8 * sign,
        y: head.y + forward.y * 5 + side.y * 8 * sign,
      };
      circle(eye, 6, COLORS.eye);
      if (!dead) {
        const pupil = { x: eye.x + forward.x * 2, y: eye.y + forward.y * 2 };
        circle(pupil, 3, COLORS.pupil);
        continue;
      }
      ctx.strokeStyle = COLORS.pupil;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eye.x - 3, eye.y - 3);
      ctx.lineTo(eye.x + 3, eye.y + 3);
      ctx.moveTo(eye.x + 3, eye.y - 3);
      ctx.lineTo(eye.x - 3, eye.y + 3);
      ctx.stroke();
    }
  }

  function drawSnake(progress) {
    const dead = state.outcome === "lost";
    const points = spine(progress);
    // Cada bocado baja por el cuerpo como un bulto.
    const swollen = bulges.map((age) => Math.max(0, age + progress - 1));
    drawSilhouette(points, swollen, dead ? COLORS.deadEdge : COLORS.edge, 6);
    drawSilhouette(points, swollen, dead ? COLORS.dead : COLORS.body, 0);
    for (let d = 2; d < state.snake.length - 1; d += 2) {
      const spot = pointAt(points, d);
      if (spot) circle(spot, 4, dead ? COLORS.deadSpot : COLORS.spot);
    }
    drawEyes(points[0], dead);
  }

  function draw(time) {
    ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawBoard();
    // sacudida breve al chocar
    const since = time - endedAt;
    if (
      phase === "ended" &&
      state.outcome === "lost" &&
      since < 260 &&
      !reducedMotion.matches
    ) {
      const force = 6 * (1 - since / 260);
      ctx.translate(Math.sin(since / 14) * force, 0);
    }
    if (phase !== "paused") bobTime = time;
    drawFruit(bobTime);
    const moving = phase === "playing" || phase === "paused";
    drawSnake(moving ? Math.min(1, elapsed / tickMs(state.level)) : 1);
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    if (phase !== "loading") draw(performance.now());
  }

  // ── Bucle ─────────────────────────────────────────────────────────────────

  function advance(dt) {
    elapsed += dt;
    while (phase === "playing" && elapsed >= tickMs(state.level)) {
      elapsed -= tickMs(state.level);
      bulges = bulges
        .map((age) => age + 1)
        .filter((age) => age <= state.snake.length);
      if (step(state) !== null) {
        bulges.push(0);
        updateHud();
      }
      if (state.outcome !== "playing") finish();
    }
  }

  function loop(time) {
    // dt limitado: tras un parón la serpiente no salta varias celdas
    const dt = lastTime === null ? 0 : Math.min(time - lastTime, 100);
    lastTime = time;
    if (phase === "playing") advance(dt);
    draw(time);
    requestAnimationFrame(loop);
  }

  // ── Arranque ──────────────────────────────────────────────────────────────

  // Rótulo "SNAKE" hecho con bloques, rematado por una manzana.
  function drawTitle() {
    const letters = [
      ["###", "#..", "###", "..#", "###"],
      ["#..#", "##.#", "#.##", "#..#", "#..#"],
      [".#.", "#.#", "###", "#.#", "#.#"],
      ["#..#", "#.#.", "##..", "#.#.", "#..#"],
      ["###", "#..", "##.", "#..", "###"],
    ];
    const title = $("title");
    const t = title.getContext("2d");
    const block = 16; // el lienzo se muestra a la mitad de tamaño
    let column = 0;
    t.fillStyle = COLORS.body;
    for (const letter of letters) {
      letter.forEach((row, y) => {
        [...row].forEach((mark, x) => {
          if (mark === "#")
            t.fillRect((column + x) * block, y * block, block - 2, block - 2);
        });
      });
      column += letter[0].length + 1;
    }
    const apple = ATLAS.fruits[0];
    t.imageSmoothingEnabled = false;
    t.drawImage(
      sheet,
      apple.x,
      apple.y,
      apple.w,
      apple.h,
      column * block,
      10,
      apple.w * 0.5,
      apple.h * 0.5,
    );
  }

  sheet.addEventListener("load", () => {
    drawTitle();
    reset();
    new ResizeObserver(resize).observe(canvas);
    resize();
    requestAnimationFrame(loop);
  });
  sheet.addEventListener("error", () => {
    showOverlay(
      "error",
      "No se pudieron cargar las frutas",
      `Comprueba que existe ${ATLAS.source} y recarga la página.`,
    );
  });
  sheet.src = ATLAS.source;
})();
