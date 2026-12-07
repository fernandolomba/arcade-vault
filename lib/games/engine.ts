export interface GameStats {
  score: number;
  level: number;
  lives?: number; // ausente: la barra no muestra "Vidas"
  lines?: number; // ausente: la barra no muestra "Líneas"
  length?: number; // ausente: la barra no muestra "Largo"
}

export type GameResult = "lost" | "won";

export interface GameEngineCallbacks {
  onStats: (stats: GameStats) => void;
  // Sin `result`, la partida se ha perdido.
  onGameOver: (finalScore: number, result?: GameResult) => void;
}

export interface GameEngine {
  pause(): void;
  resume(): void;
  destroy(): void; // idempotente: cancela el bucle y quita los listeners
}

export type GameEngineFactory = (
  canvas: HTMLCanvasElement,
  callbacks: GameEngineCallbacks,
) => GameEngine; // la partida arranca al crear el motor
