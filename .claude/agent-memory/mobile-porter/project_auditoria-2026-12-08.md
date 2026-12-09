---
name: auditoria-2026-12-08
description: Primera auditoría móvil completa de Arcade Vault: qué se revisó, problemas abiertos y spec 12 creada
metadata:
  type: project
---

Auditoría 2026-12-08 (Playwright, `hasTouch`/`isMobile`, 375x667, 390x844, 844x390). Capturas en `.playwright-screenshots/mobile-porter/`.

Revisado: `/jugar` de rocas, caida, bloque-buster, serpentina, gloton; `/`, `/biblioteca`, `/salon`, `/acceso`, `/juegos/rocas`.

Abiertos (spec 12 en Borrador, no implementada aún):
- 375x667: scroll vertical (+64 px; rocas +150 por el selector de skin).
- 844x390: pantalla de juego cortada por abajo; nav y barra ocupan ~140 px.
- Inputs 13-14 px; varios objetivos < 44 px en páginas públicas.
- PWA ausente: manifest, iconos, apple-touch-icon, viewport, safe-area.

OK: mando (48/58 px, aria-label, touch-action none), visible solo en táctil, no en gloton; sin desborde horizontal; consola limpia; teclas del registry coinciden con input.ts.

**Why:** punto de partida para comparar en la siguiente auditoría.
**How to apply:** al re-auditar, verifica si la spec 12 se implementó y re-mide estos puntos. Pendiente: probar en dispositivo real y modo standalone.
