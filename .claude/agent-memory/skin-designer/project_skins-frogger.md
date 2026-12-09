---
name: skins-frogger
description: Auditoría de frogger y spec 13 (Borrador); infraestructura de skins ya existente y convención retro ampliada
metadata:
  type: project
---

2026-12-09: auditado `frogger` (rama spec-01-frogger-core). Solo FROGGER_PALETTE, sin selector ni `setSkin`. Creada `specs/13-skins-frogger.md` (Borrador), pendiente de aprobación.

Estado de infraestructura (verificar antes de reutilizar): spec 10 figura como Implementado; `GameEngineOptions.skin`, `setSkin`, selector y persistencia ya están en `game-player`/`game-canvas`/`registry`. `SkinId` aún vive en `rocas/palette.ts`; la spec 13 propone moverlo a `lib/games/skins.ts`. Siguiente número libre de spec: 14.

Convenciones añadidas:
- Retro de juegos con varias zonas: fondo `#001a00` + `#0a3d0a`, `#1fa81f`, `#33ff33`, `#ffb000` (ámbar = peligro, verde = seguro/jugador). Amplía la regla "fondo + 3 colores".
- Campos extra de paleta según juego: `glow`, `lineWidth`, `softAlpha`/`fadeParticles`, `blocky`.
- Neon frogger: rana `#b6ff00`, glow 18, trazo x1.6.

Pendiente: caida, bloque-buster, serpentina siguen sin skins ni spec.
