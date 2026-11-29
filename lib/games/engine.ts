export interface GameStats {
  score: number;
  lives: number;
  level: number;
}

export interface GameEngineCallbacks {
  onStats: (stats: GameStats) => void;
  onGameOver: (finalScore: number) => void;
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
