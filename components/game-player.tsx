"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState, type MouseEvent } from "react";
import { GameCanvas } from "@/components/game-canvas";
import { useSession } from "@/components/session-provider";
import type { Game } from "@/lib/games";
import type { GameStats } from "@/lib/games/engine";
import { getEngine } from "@/lib/games/registry";

const fmt = (n: number) => n.toLocaleString("es-ES");

const INITIAL_STATS: GameStats = { score: 0, lives: 3, level: 1 };

export function GamePlayer({ game }: { game: Game }) {
  const { user, saveScore } = useSession();
  // Sin motor, el juego es una maqueta con puntuación simulada.
  const engine = getEngine(game.id);
  const [simScore, setSimScore] = useState(0);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [run, setRun] = useState(0); // cada partida monta un motor nuevo
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [stopped, setStopped] = useState(false); // partida cortada con FIN
  const [typedName, setTypedName] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const score = engine ? stats.score : simScore;
  const lives = engine ? stats.lives : 3;
  const level = engine ? stats.level : 1 + Math.floor(simScore / 2500);
  const name = typedName ?? user?.name ?? "INVITADO";

  useEffect(() => {
    if (engine || over || paused) return;
    const t = setInterval(
      () => setSimScore((s) => s + Math.floor(10 + Math.random() * 90)),
      220,
    );
    return () => clearInterval(t);
  }, [engine, over, paused]);

  const restart = () => {
    setSimScore(0);
    setStats(INITIAL_STATS);
    setRun((r) => r + 1);
    setPaused(false);
    setOver(false);
    setStopped(false);
    setSaved(false);
  };

  // Next conserva el estado de las rutas ocultas: al salir de un juego con
  // motor se limpia, y al volver empieza una partida nueva.
  const hasEngine = Boolean(engine);
  useLayoutEffect(() => {
    if (!hasEngine) return;
    return () => {
      setStats(INITIAL_STATS);
      setRun((r) => r + 1);
      setPaused(false);
      setOver(false);
      setStopped(false);
      setSaved(false);
    };
  }, [hasEngine]);

  useEffect(() => {
    if (!hasEngine || over) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== "Escape" && e.key.toLowerCase() !== "p") return;
      e.preventDefault();
      setPaused((p) => !p);
    };
    const onVisibilityChange = () => {
      if (document.hidden) setPaused(true);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [hasEngine, over]);

  // Sin esto, Espacio volvería a activar el botón en vez de disparar.
  const releaseFocus = (e: MouseEvent<HTMLButtonElement>) => {
    if (engine) e.currentTarget.blur();
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{fmt(score)}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(lives).trim() || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="btn yellow"
            onClick={(e) => {
              releaseFocus(e);
              setPaused((p) => !p);
            }}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            type="button"
            className="btn magenta"
            onClick={(e) => {
              releaseFocus(e);
              setStopped(true);
              setOver(true);
            }}
          >
            FIN
          </button>
          <Link href={`/juegos/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      {engine && (
        <p className="keyboard-notice">
          <strong>NECESITAS UN TECLADO</strong>
          Gira con las flechas izquierda y derecha, avanza con la flecha arriba
          y dispara con Espacio.
        </p>
      )}

      <div className="crt">
        <div className={"crt-screen" + (engine ? " has-engine" : "")}>
          {engine ? (
            <GameCanvas
              key={run}
              createEngine={engine}
              // Al perder la última vida no se pausa: la explosión sigue.
              paused={paused || stopped}
              label={`Partida de ${game.title}`}
              onStats={setStats}
              onGameOver={() => setOver(true)}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {over && (
        <div className="modal-bd">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Fin del juego"
          >
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{fmt(score)}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) =>
                    setTypedName(e.target.value.toUpperCase().slice(0, 10))
                  }
                  placeholder="TUS INICIALES"
                  aria-label="Tus iniciales"
                />
                <button
                  type="button"
                  className="btn yellow"
                  onClick={() => {
                    saveScore({ game: game.id, score, name });
                    setSaved(true);
                  }}
                >
                  GUARDAR PUNTUACIÓN
                </button>
              </div>
            ) : (
              <div className="toast-saved">▸ PUNTUACIÓN GUARDADA_</div>
            )}
            <div className="actions">
              <button type="button" className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/biblioteca" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
