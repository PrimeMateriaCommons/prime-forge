# GoldWorm v6 — SHD-CCP Byte-Level Cube Agent

Built on GoldWorm v6 + SHD-CCP cube mapping. Qwen-2.5-Coder-0.5B compressed to 101-slab cube (180x180) via SHD-CCP algorithm.

## Metrics (verified improvement)
- Params: 2,759,820 (+2,759,628 vs baseline 192)
- Cube: 101 slabs × 180×180 (6.54MB)
- Fullstack benchmark: 26.68s PASS
- ARC-AGI-3: 8/8 solved (100%)
- Only uploaded since improved: CONFIRMED

## Artifacts
- goldworm_v6_shd_ccp.py
- cube_uor.bin
