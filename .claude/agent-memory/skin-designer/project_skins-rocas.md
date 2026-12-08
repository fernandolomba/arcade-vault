---
name: skins-rocas
description: Auditoría y convenciones de skins decididas en la spec 10 (rocas); base para los demás juegos
metadata:
  type: project
---

2026-12-08: auditado `rocas`. Solo existía una paleta (ROCAS_PALETTE), sin selector. Creada `specs/10-skins-rocas.md` (Borrador). Pendiente de aprobación del usuario.

Convenciones (aplicar a todo el catálogo):
- Clásico = paleta actual de la plataforma sin cambios (default, `clasico`).
- Neon: fondo ~`#05010f`, glow >= 16, trazo x1.6, cian/magenta/verde ácido `#b6ff00`/amarillo.
- Retro: fósforo verde `#33ff33` + ámbar `#ffb000` sobre `#001a00`, glow 0, sin alfa gradual, trazo x2.
- Interfaz: `SkinId`, `Record<SkinId, Palette>`, campos extra `lineWidth` y `fadeParticles`; persistencia `localStorage` clave `arcade-vault:skin:<juego>`.

**Why:** coherencia de identidad entre juegos. **How to apply:** reutilizar en caida, bloque-buster, serpentina (no auditados aún; no hay skins en ninguno).
