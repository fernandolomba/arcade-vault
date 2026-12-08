"use client";

import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { saveScore, type SaveScoreResult } from "@/app/actions/scores";
import { GameCanvas } from "@/components/game-canvas";
import { useSession } from "@/components/session-provider";
import { TouchControls } from "@/components/touch-controls";
import type { Game } from "@/lib/games";
import type { GameStats } from "@/lib/games/engine";
import { getGameDefinition } from "@/lib/games/registry";
import { MAX_NAME_LENGTH, normalizePlayerName } from "@/lib/scores";

const fmt = (n: number) => n.toLocaleString("es-ES");

const skinKey = (gameId: string) => `arcade-vault:skin:${gameId}`;
const skinListeners = new Set<() => void>();

function subscribeSkin(listener: () => void) {
  skinListeners.add(listener);
  return () => void skinListeners.delete(listener);
}

// Valor ausente, corrupto o sin localStorage: null (se usa la skin por defecto).
function readSkin(gameId: string): string | null {
  try {
    return localStorage.getItem(skinKey(gameId));
  } catch {
    return null;
  }
}

function writeSkin(gameId: string, id: string) {
  try {
    localStorage.setItem(skinKey(gameId), id);
  } catch {
    // sin persistencia, la elección vale solo para esta visita
  }
  skinListeners.forEach((l) => l());
}

const INITIAL_STATS: GameStats = { score: 0, lives: 3, level: 1 };

type SaveState = "idle" | "saving" | "saved" | "invalid" | "unavailable";

const SAVE_ERRORS = {
  invalid: "La puntuación no es válida. Revisa tus iniciales y reintenta.",
  unavailable: "No se pudo guardar. Revisa tu conexión y reintenta.",
};

export function GamePlayer({ game }: { game: Game }) {
  const { user } = useSession();
  // Sin motor, el juego es una maqueta con puntuación simulada.
  const definition = getGameDefinition(game.id); // constante por juego
  const engine = definition?.createEngine;
  const initialStats = definition?.initialStats ?? INITIAL_STATS;
  const skins = definition?.skins;
  // En el servidor y al hidratar vale la skin por defecto; después, la guardada.
  const savedSkin = useSyncExternalStore(
    subscribeSkin,
    () => readSkin(game.id),
    () => null,
  );
  const skin =
    skins?.find((s) => s.id === savedSkin)?.id ?? definition?.defaultSkin;
  const [simScore, setSimScore] = useState(0);
  const [stats, setStats] = useState(initialStats);
  const [run, setRun] = useState(0); // cada partida monta un motor nuevo
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [stopped, setStopped] = useState(false); // partida cortada con FIN
  const [won, setWon] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  // Cambia con cada guardado y con cada reinicio: una respuesta que llegue
  // tarde no toca el modal de la partida siguiente.
  const saveAttempt = useRef({ id: 0 });

  const score = engine ? stats.score : simScore;
  const lives = engine ? stats.lives : 3;
  const lines = engine ? stats.lines : undefined;
  const length = engine ? stats.length : undefined;
  const level = engine ? stats.level : 1 + Math.floor(simScore / 2500);
  const name = typedName ?? user?.name ?? "INVITADO";
  const saving = saveState === "saving";
  const hasName = normalizePlayerName(name) !== "";
  const overTitle = won ? "¡COMPLETASTE EL JUEGO!" : "FIN DEL JUEGO";
  const saveError =
    saveState === "invalid" || saveState === "unavailable"
      ? SAVE_ERRORS[saveState]
      : null;

  useEffect(() => {
    if (engine || over || paused) return;
    const t = setInterval(
      () => setSimScore((s) => s + Math.floor(10 + Math.random() * 90)),
      220,
    );
    return () => clearInterval(t);
  }, [engine, over, paused]);

  const chooseSkin = (id: string, e: MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur(); // Espacio y flechas vuelven al juego
    writeSkin(game.id, id);
  };

  const restart = () => {
    setSimScore(0);
    setStats(initialStats);
    setRun((r) => r + 1);
    setPaused(false);
    setOver(false);
    setStopped(false);
    setWon(false);
    saveAttempt.current.id++;
    setSaveState("idle");
  };

  // Next conserva el estado de las rutas ocultas: al salir de un juego con
  // motor se limpia, y al volver empieza una partida nueva.
  useLayoutEffect(() => {
    if (!definition) return;
    const attempts = saveAttempt.current;
    return () => {
      setStats(definition.initialStats);
      setRun((r) => r + 1);
      setPaused(false);
      setOver(false);
      setStopped(false);
      setWon(false);
      attempts.id++;
      setSaveState("idle");
    };
  }, [definition]);

  const hasEngine = Boolean(definition);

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
    // Cambiar de ventana también pausa; al volver, la partida sigue en pausa.
    const onBlur = () => setPaused(true);
    // Rotar el dispositivo cambia la proporción del canvas: se pausa también.
    const portrait = window.matchMedia("(orientation: portrait)");
    const onOrientation = () => setPaused(true);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", onBlur);
    window.addEventListener("orientationchange", onOrientation);
    portrait.addEventListener("change", onOrientation);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("orientationchange", onOrientation);
      portrait.removeEventListener("change", onOrientation);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [hasEngine, over]);

  // Sin esto, Espacio volvería a activar el botón en vez de disparar.
  const releaseFocus = (e: MouseEvent<HTMLButtonElement>) => {
    if (engine) e.currentTarget.blur();
  };

  const handleSave = async () => {
    const attempt = ++saveAttempt.current.id;
    setSaveState("saving");
    let result: SaveScoreResult;
    try {
      result = await saveScore({ gameId: game.id, score, name });
    } catch {
      result = { ok: false, error: "unavailable" }; // sin red
    }
    if (attempt !== saveAttempt.current.id) return;
    setSaveState(result.ok ? "saved" : result.error);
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
          {lives !== undefined && (
            <div className="hud-stat lives">
              <div className="l">Vidas</div>
              <div className="v">{"♥ ".repeat(lives).trim() || "—"}</div>
            </div>
          )}
          {lines !== undefined && (
            <div className="hud-stat lines">
              <div className="l">Líneas</div>
              <div className="v">{fmt(lines)}</div>
            </div>
          )}
          {length !== undefined && (
            <div className="hud-stat length">
              <div className="l">Largo</div>
              <div className="v">{fmt(length)}</div>
            </div>
          )}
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

      {skins && (
        <div className="skin-picker" role="group" aria-label="Skin del juego">
          <span className="skin-picker-label">SKIN</span>
          {skins.map((s) => (
            <button
              key={s.id}
              type="button"
              className="skin-option"
              aria-pressed={skin === s.id}
              onClick={(e) => chooseSkin(s.id, e)}
            >
              <span className="skin-swatches" aria-hidden="true">
                {s.swatches.map((c, i) => (
                  <span key={i} style={{ background: c }} />
                ))}
              </span>
              {s.label}
            </button>
          ))}
        </div>
      )}

      {definition && !definition.touch && (
        <p className="keyboard-notice">
          <strong>NECESITAS UN TECLADO</strong>
          {definition.controls}
        </p>
      )}

      <div className="player-stage">
        <div className="crt">
          <div className={"crt-screen" + (engine ? " has-engine" : "")}>
            {engine ? (
              <GameCanvas
                key={run}
                createEngine={engine}
                // Al perder la última vida no se pausa: la explosión sigue.
                paused={paused || stopped}
                skin={skin}
                label={`Partida de ${game.title}`}
                onStats={setStats}
                onGameOver={(_, result) => {
                  setWon(result === "won");
                  setOver(true);
                }}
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
        {definition?.touch && (
          <TouchControls
            layout={definition.touch}
            active={!paused && !over && !stopped}
          />
        )}
      </div>

      {over && (
        <div className="modal-bd">
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={won ? "Juego completado" : "Fin del juego"}
          >
            <h2 className={won ? "victory" : undefined}>{overTitle}</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{fmt(score)}</div>
            {saveState === "saved" ? (
              <div className="toast-saved" role="status">
                ▸ PUNTUACIÓN GUARDADA_
              </div>
            ) : (
              <>
                <div className="input-row">
                  <input
                    value={name}
                    onChange={(e) =>
                      setTypedName(
                        Array.from(e.target.value.toUpperCase())
                          .slice(0, MAX_NAME_LENGTH)
                          .join(""),
                      )
                    }
                    disabled={saving}
                    placeholder="TUS INICIALES"
                    aria-label="Tus iniciales"
                  />
                  <button
                    type="button"
                    className="btn yellow"
                    disabled={saving || !hasName}
                    onClick={handleSave}
                  >
                    {saving
                      ? "GUARDANDO…"
                      : saveError
                        ? "REINTENTAR"
                        : "GUARDAR PUNTUACIÓN"}
                  </button>
                </div>
                <p
                  className={"save-message" + (saveError ? " error" : "")}
                  role="status"
                >
                  {!hasName ? "Escribe tus iniciales para guardar." : saveError}
                </p>
              </>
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
