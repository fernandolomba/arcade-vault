"use client";

import { useEffect, useRef } from "react";
import type {
  GameEngine,
  GameEngineCallbacks,
  GameEngineFactory,
} from "@/lib/games/engine";

interface GameCanvasProps extends GameEngineCallbacks {
  createEngine: GameEngineFactory;
  paused: boolean;
  label: string;
}

/** Monta un motor sobre un `<canvas>`. Para reiniciar, cambia su `key`. */
export function GameCanvas({
  createEngine,
  paused,
  label,
  onStats,
  onGameOver,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const callbacksRef = useRef<GameEngineCallbacks>({ onStats, onGameOver });

  useEffect(() => {
    callbacksRef.current = { onStats, onGameOver };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createEngine(canvas, {
      onStats: (stats) => callbacksRef.current.onStats(stats),
      onGameOver: (score, result) =>
        callbacksRef.current.onGameOver(score, result),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [createEngine]);

  // Va después del efecto que crea el motor: así uno nuevo respeta la pausa.
  useEffect(() => {
    if (paused) engineRef.current?.pause();
    else engineRef.current?.resume();
  }, [paused, createEngine]);

  return (
    <canvas
      ref={canvasRef}
      className="game-canvas"
      role="img"
      aria-label={label}
    />
  );
}
