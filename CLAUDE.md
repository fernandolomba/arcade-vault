# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Arcade Vault: play games online and compete for the highest score. UI copy is in Spanish. Spec-driven development with skills from `Klerith/fernando-skills` (`npx skills@latest add Klerith/fernando-skills`).

Current state lives elsewhere, don't duplicate it here: playable games in `lib/games/registry.ts`, catalog in `games-catalog.md`, history in `specs/`.

## Commands

- `npm run dev` (http://localhost:3000), `npm run build`, `npm run start`
- `npm run lint`, `npm run format`, `npm run format:check` (a hook already formats after every Edit/Write)
- No test runner.

## Next.js

Next 16 differs from your training data: read the guide in `node_modules/next/dist/docs/` before writing Next code.

@AGENTS.md

## Architecture

- `app/`: `/`, `/biblioteca`, `/salon`, `/acceso`, `/juegos/[id]`, `/juegos/[id]/jugar`, `api/health/supabase`; score server actions in `actions/scores.ts`.
- `proxy.ts` (Next 16's middleware) refreshes the Supabase session.
- `components/`: UI; `game-player.tsx`, `game-canvas.tsx` and `touch-controls.tsx` host the engines.
- `lib/`: data layer (catalog, scores, session); Supabase clients and generated types in `lib/supabase/`.
- `lib/games/<id>/`: one canvas engine per game, following `engine.ts` and registered in `registry.ts` (with optional `touch` and `skins`). Contract details: `.claude/skills/subir-juego/references/plataforma.md` (project files take precedence).
- `supabase/migrations/`: SQL. Env vars in `.env.example`; Supabase MCP in `.mcp.json`.
- `references/`: mockups and original vanilla-JS games (`started-games/`). Not part of the build; don't modify.

## Specs y juegos

- Specs en `specs/NN-nombre.md`, en castellano. Estado: Borrador → Aprobado → Implementado. Propuestas de game jam en `specs/game-jam/`.
- Juego nuevo: `/subir-juego` (si hay código en `references/started-games/`) o `/spec` (si no); se implementa con `/spec-impl-game`. Otras specs, con `/spec-impl`.
- Todo juego debe tener mando táctil y 3 skins (clásico por defecto, neon y retro).
- Actualiza `games-catalog.md` en el mismo cambio que la migración del catálogo.

## Configuration notes

- `cacheComponents` changes caching and dynamic rendering: check the docs before data fetching or request APIs.
- Tailwind v4 runs through `turbopack.rules` in `next.config.ts`; theme in `app/globals.css`, no `tailwind.config`.
- `@/*` maps to the repo root. TypeScript is `strict`.
- `allowedDevOrigins` in `next.config.ts` holds the LAN IP used to test from a phone.
- Playwright screenshots go in `.playwright-screenshots/`.

## Skills y agentes

- Usa siempre `/frontend-design` para diseñar la interfaz de usuario.
- `game-jam`: lanzar **2 instancias en paralelo** (en un solo mensaje, con enfoques distintos) y presentar ambas para que el usuario elija.
- `skin-designer` y `mobile-porter` solo auditan y escriben specs en Borrador.
