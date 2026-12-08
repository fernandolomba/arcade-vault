// Port de references/started-games/02-asteroids/game.js
import type { GameEngineFactory, GameStats } from "../engine";
import {
  Asteroid,
  Bullet,
  H,
  Particle,
  POINTS,
  PowerUp,
  POWERUP_DURATION,
  rand,
  Ship,
  W,
} from "./entities";
import { createInput } from "./input";
import { DEFAULT_SKIN, isSkinId, ROCAS_SKINS } from "./palette";

const POWERUP_DROP_CHANCE = 0.15;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export const createRocasEngine: GameEngineFactory = (
  canvas,
  { onStats, onGameOver },
  options,
) => {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("El canvas no admite un contexto 2D");
  const ctx: CanvasRenderingContext2D = context;
  const skinPalette = (skin?: string) =>
    ROCAS_SKINS[isSkinId(skin) ? skin : DEFAULT_SKIN];
  let palette = skinPalette(options?.skin);

  // Estado de la partida
  const ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let score = 0;
  let lives = 3;
  let level = 1;
  let state: "playing" | "dead" | "gameover" = "playing";
  let deadTimer = 0;
  let powerUpSpawned = false;
  let killsSinceSpawn = 0;
  let gameOverSent = false;

  // Estado del bucle
  let paused = false;
  let destroyed = false;
  let frame = 0;
  let lastTime: number | null = null;
  let lastStats: GameStats | null = null;

  const input = createInput(
    () => !paused && !destroyed && state !== "gameover",
  );

  function emitStats() {
    if (
      lastStats &&
      lastStats.score === score &&
      lastStats.lives === lives &&
      lastStats.level === level
    )
      return;
    lastStats = { score, lives, level };
    onStats(lastStats);
  }

  function spawnAsteroids(count: number) {
    const SAFE_DIST = 130;
    for (let i = 0; i < count; i++) {
      let x: number;
      let y: number;
      do {
        x = rand(0, W);
        y = rand(0, H);
      } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
      asteroids.push(new Asteroid(x, y, 3));
    }
  }

  function nextLevel() {
    level++;
    bullets = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    ship.reset();
    spawnAsteroids(3 + level);
  }

  function explode(x: number, y: number, count = 8) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
  }

  function killShip() {
    explode(ship.x, ship.y, 14);
    ship.dead = true;
    lives--;
    if (lives <= 0) {
      state = "gameover";
      input.clear();
    } else {
      state = "dead";
      deadTimer = 2;
    }
  }

  function updateParticles(dt: number) {
    particles.forEach((p) => p.update(dt));
    particles = particles.filter((p) => !p.dead);
  }

  function update(dt: number) {
    if (state === "gameover") {
      updateParticles(dt);
      return;
    }

    if (state === "dead") {
      deadTimer -= dt;
      updateParticles(dt);
      asteroids.forEach((a) => a.update(dt));
      if (deadTimer <= 0) {
        state = "playing";
        ship.reset();
      }
      return;
    }

    // Disparar
    if (input.pressed("Space")) bullets.push(...ship.tryShoot());

    ship.update(dt, input.isDown);
    bullets.forEach((b) => b.update(dt));
    asteroids.forEach((a) => a.update(dt));
    particles.forEach((p) => p.update(dt));
    powerUps.forEach((p) => p.update(dt));

    bullets = bullets.filter((b) => !b.dead);
    particles = particles.filter((p) => !p.dead);
    powerUps = powerUps.filter((p) => !p.dead);

    for (const p of powerUps) {
      if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWERUP_DURATION;
      }
    }

    // Bala vs asteroide
    const newAsteroids: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (!a.dead && !b.dead && dist(b, a) < a.radius) {
          b.dead = true;
          a.dead = true;
          score += POINTS[a.size];
          explode(a.x, a.y, a.size * 5);
          newAsteroids.push(...a.split());
          if (!powerUpSpawned) {
            killsSinceSpawn++;
            const guaranteed = killsSinceSpawn >= 5;
            if (guaranteed || Math.random() < POWERUP_DROP_CHANCE) {
              powerUps.push(new PowerUp(a.x, a.y));
              powerUpSpawned = true;
            }
          }
        }
      }
    }
    asteroids = asteroids.filter((a) => !a.dead).concat(newAsteroids);
    bullets = bullets.filter((b) => !b.dead);

    // Nave vs asteroide
    if (ship.invincible <= 0) {
      for (const a of asteroids) {
        if (dist(ship, a) < ship.radius + a.radius * 0.82) {
          killShip();
          break;
        }
      }
    }

    // Nivel completado
    if (asteroids.length === 0) nextLevel();
  }

  // shadowBlur va en píxeles reales: se escala con el tamaño del canvas.
  function glow(color: string) {
    ctx.shadowColor = color;
    ctx.shadowBlur = palette.glow * (canvas.width / W);
  }

  function draw() {
    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, W, H);

    glow(palette.particle);
    particles.forEach((p) => p.draw(ctx, palette));
    glow(palette.asteroid);
    asteroids.forEach((a) => a.draw(ctx, palette));
    glow(palette.powerUp);
    powerUps.forEach((p) => p.draw(ctx, palette));
    glow(palette.bullet);
    bullets.forEach((b) => b.draw(ctx, palette));
    glow(palette.ship);
    ship.draw(ctx, palette);
    ctx.shadowBlur = 0;

    if (ship.tripleShot > 0) {
      ctx.font = "15px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = palette.powerUp;
      ctx.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 20, 32);
    }
  }

  // Ajusta la resolución al tamaño en pantalla; el juego sigue en 800×600.
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return; // ruta oculta
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width; // cambiar el tamaño borra el lienzo y el contexto
    canvas.height = height;
    ctx.setTransform(width / W, 0, 0, height / H, 0, 0);
    draw();
  }

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
    lastTime = ts;
    update(dt);
    draw();
    // Se programa antes de avisar: un callback puede pausar o destruir el motor.
    frame = requestAnimationFrame(loop);
    const finished = state === "gameover" && !gameOverSent;
    emitStats();
    if (finished) {
      gameOverSent = true;
      onGameOver(score);
    }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  window.addEventListener("resize", resize); // cubre cambios de zoom

  spawnAsteroids(4);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  resize();
  draw();
  emitStats();
  frame = requestAnimationFrame(loop);

  return {
    pause() {
      if (paused || destroyed) return;
      paused = true;
      cancelAnimationFrame(frame);
      input.clear();
    },
    resume() {
      if (!paused || destroyed) return;
      paused = false;
      lastTime = null; // el tiempo en pausa no cuenta
      frame = requestAnimationFrame(loop);
    },
    setSkin(skin) {
      if (destroyed) return;
      palette = skinPalette(skin);
      draw(); // en pausa el bucle no redibuja
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      input.destroy();
    },
  };
};
