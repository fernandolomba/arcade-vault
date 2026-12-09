---
name: auditoria-frogger-2026-12-09
description: Auditoría móvil de frogger (sin mando táctil), spec 14 en Borrador y limitación del dev server
metadata:
  type: project
---

Auditoría 2026-12-09 de `/juegos/frogger/jugar` (solo 375x667 medido; captura `.playwright-screenshots/mobile-porter/frogger-v375.png`).

Abiertos:
- `frogger` sin `touch` en registry: sin mando, aviso "NECESITAS UN TECLADO", pantalla fuera del pliegue (879 px). Spec 14 en Borrador (4 flechas, sin repeat, A/B desactivados).
- 390x844 y 844x390 sin medir: el dev server (PID ajeno en :3000) empezó a dar 500 en `/juegos/[id]/*` ("Failed to generate static paths", Jest worker) tras la primera carga; también en rocas.
- Spec 12 (layout/PWA) sigue en Borrador; frogger depende de ella.

**Why:** punto de partida para re-auditar frogger.
**How to apply:** tras implementar spec 14, reauditar con servidor reiniciado en los tres tamaños. No matar procesos dev ajenos; avisar al usuario si el servidor está roto.
