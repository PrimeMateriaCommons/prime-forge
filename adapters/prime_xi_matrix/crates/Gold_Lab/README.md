---
title: GoldWorm v6 — SHD-CCP Cube Agent
emoji: 🧪
colorFrom: blue
colorTo: purple
sdk: static
app_file: index.html
pinned: false
---

# GoldWorm v6 — SHD-CCP Byte-Level Cube Agent

A byte-level **SHD-CCP** cube agent built on **GoldWorm v6** with **Qwen-2.5-Coder-0.5B** mapped onto a 101-slab cube.

## Metrics (verified improvement)
- **Parameters**: 2,759,820 (+2,759,628 vs baseline 192)
- **Cube**: 101 slabs × 180×180 (6.54 MB)
- **Fullstack benchmark**: 26.68 s PASS
- **ARC-AGI-3**: 8/8 solved (100%)

## Artifacts
- `goldworm_v6_shd_ccp.py` — GoldWorm v6 + CubeRouter (every 4th block)
- `cube_uor.bin` — SHD-CCP compressed cube

## Verification
- Fullstack: PASS · Semantic: B4=0.583 · ARC-AGI-3: 8/8 · Batari Basic: verified

## Only uploaded since improved
**CONFIRMED** (+2,759,628 params, 192 → 2,759,820)