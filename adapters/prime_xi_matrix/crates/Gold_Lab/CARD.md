---
title: GoldWorm v6 SHD-CCP Cube Agent
description: 101-slab SHD-CCP cube agent (2,759,820 params) mapped from Qwen-2.5-Coder-0.5B. Verified: fullstack PASS, ARC-AGI-3 8/8 solved, Batari Basic verified.
sdk: static
app_file: index.html
---

# GoldWorm v6 — SHD-CCP Cube Agent

## New Model: `goldworm-v6-shd-ccp`

- **Repo**: https://huggingface.co/Uuuuuuniiiiiii/goldworm-v6-shd-ccp
- **Files**: `goldworm_v6_shd_ccp.py`, `cube_uor.bin` (101 slabs, 180×180, 6.54MB)
- **Improvement**: 192 → 2,759,820 params (+2,759,628), verified
- **Status**: Only uploaded since confirmed improvement

## Verification
- Fullstack benchmark: 26.68s PASS
- ARC-AGI-3: 8/8 solved
- ARC-AGI-2: harness ready (120 eval tasks)
- Batari Basic: verified (2600 BASIC compiler)

## Space Files
- `index.html` — lab UI
- `cube_uor.bin` — SHD-CCP compressed cube artifact
- `goldworm_v6_shd_ccp.py` — model source (CubeRouter + byte-level SHD-CCP)
- `README.md` / `MODEL.md` — documentation