# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: a platform to play games online and compete for the highest score. Built with spec-driven development (`/spec` and `/spec-impl` workflow, skills from `Klerith/fernando-skills`, installed via `npx skills@latest add Klerith/fernando-skills`). UI copy is in Spanish.

Implemented so far (specs 01–09): visual screens, home, Supabase integration (auth + DB), game catalog, leaderboard, and four playable canvas games: `rocas` (Asteroids), `caida` (Tetris), `bloque-buster` (Arkanoid) and `serpentina` (Snake).

## Commands

- `npm run dev` — dev server (Turbopack) at http://localhost:3000
- `npm run build` / `npm run start` — production build / serve
- `npm run lint` — ESLint (flat config, `eslint.config.mjs`)
- `npm run format` / `npm run format:check` — Prettier (a `PostToolUse` hook in `.claude/settings.json` runs `.claude/hooks/format.mjs` after every Edit/Write)
- No test runner is configured yet.

## Next.js version warning

Next 16.4.6 / React 19.3 has breaking changes versus common training data (see `AGENTS.md`). Before writing Next.js code, read the relevant guide in `node_modules/next/dist/docs/` (`01-app`, `02-pages`, `03-architecture`, `04-community`; start at `index.md`).

## Architecture

- **Routes (`app/`)**: `/` home, `/biblioteca` library, `/salon` hall of fame, `/acceso` auth, `/juegos/[id]` game detail, `/juegos/[id]/jugar` player, `api/health/supabase`, server actions in `app/actions/scores.ts`. `proxy.ts` (Next 16's replacement for middleware) refreshes the Supabase session on every route except static assets.
- **Components (`components/`)**: UI pieces; `game-player.tsx` and `game-canvas.tsx` host the engines.
- **Data layer (`lib/`)**: `games.ts` / `games-data.ts` (catalog), `scores.ts` / `scores-data.ts` / `personal-best.ts` (leaderboard), `session.ts`, `home.ts`, `data-result.ts`. Supabase clients live in `lib/supabase/` (`client`, `server`, `public`, `proxy`, `env`, generated `database.types.ts`).
- **Game engines (`lib/games/`)**: each game has its own folder (`engine.ts` plus `input.ts`, `palette.ts`, and game-specific files) and implements the `GameEngineFactory` contract in `lib/games/engine.ts` (`(canvas, callbacks) => { pause, resume, destroy }`; starts on creation; reports via `onStats` / `onGameOver`). Register new games in `lib/games/registry.ts` (`createEngine`, `initialStats`, `controls`). `GameStats` has optional `lives` / `lines` / `length` fields; the stats bar only shows those present.
- **Database (`supabase/migrations/`)**: SQL migrations for `games` and `scores`. Env vars (`.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. A Supabase MCP server is configured in `.mcp.json`.
- **Specs (`specs/`)**: numbered `NN-name.md` files, written in Spanish with a status (Borrador / Aprobado). Implement via `/spec-impl`.
- **`references/`**: design mockups and original vanilla-JS games in `references/started-games/` (the source to port when adding a game). Not part of the app build.

## Adding a game

Use the `/subir-juego` skill: it writes the spec (in Borrador) from the source in `references/started-games/` and stops; implementation goes through `/spec-impl`. Platform details are in `.claude/skills/subir-juego/references/plataforma.md`; project files take precedence over it.

## Games catalog file

`games-catalog.md` lists every game in the vault (id, title, category, color, short description) so you can check it instead of querying Supabase. It must be updated every time a game is added to the vault (and when a game's catalog data changes), in the same change as the Supabase migration.

## Configuration notes

- `next.config.ts` enables `cacheComponents`, `partialPrefetching` and `experimental.agentFeedback`. `cacheComponents` changes caching/dynamic-rendering semantics, so check the docs before using data fetching or request APIs in the App Router.
- Tailwind v4 is wired through Turbopack: `next.config.ts` has a `turbopack.rules` entry running `@tailwindcss/turbopack` on `*.css`. Styles are configured in `app/globals.css` (`@import "tailwindcss"`, `@theme inline`), not a `tailwind.config` file.
- Path alias: `@/*` maps to the repo root (not `src/`).
- TypeScript is `strict`.
- Playwright screenshots go in `.playwright-screenshots/`.

## Skills

Usa siempre /frontend-design para diseñar la interfaz de usuario.

## Agents

- `game-planner` (`.claude/agents/game-planner.md`): planifica y decide qué juego encaja mejor en Arcade Vault. Úsalo para elegir qué juego añadir a continuación, evaluar un juego candidato o priorizar el catálogo. Recuerda lo que ha sugerido antes para no repetirse.
- `game-jam` (`.claude/agents/game-jam.md`): diseñador de game jam. Dado un tema, propone un juego con su spec completa en `specs/game-jam/<slug>/spec.md`. Un subagente no puede lanzar otros subagentes, así que la conversación principal lanza **2 instancias en paralelo** (en un solo mensaje, con enfoques distintos, p. ej. acción/reflejos vs. puzzle/estrategia) y luego presenta las dos propuestas para que el usuario elija. Para implementar la elegida, pasar por `/spec-impl`.
- `skin-designer` (`.claude/agents/skin-designer.md`): revisa que todo juego tenga al menos 3 skins (clásico como default, neon y retro) y diseña las que falten. Solo audita y escribe specs en Borrador; la implementación pasa por `/spec-impl`. Úsalo tras añadir un juego o cambiar su paleta.
- `mobile-porter` (`.claude/agents/mobile-porter.md`): revisa que la plataforma se vea y juegue bien en móvil (navegador y PWA instalable), usando `specs/11-controles-tactiles.md` como referencia. Solo audita (con Playwright) y escribe specs en Borrador; la implementación pasa por `/spec-impl`. Úsalo tras añadir un juego o cambiar el layout/CSS del reproductor o de las páginas.
