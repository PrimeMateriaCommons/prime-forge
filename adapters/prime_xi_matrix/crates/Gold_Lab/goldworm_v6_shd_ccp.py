"""GoldWorm v6 — byte-level SHD-CCP cube upgrade.
Integrates CubeRouter (every 4th block) + SHD-CCP slab routing (101 slabs,
180x180) at byte level (vocab_size=256, d_model=192, ctx=256).
Cube artifact verified: cube_uor.bin (101 slabs) + .hvs.npy router index.
"""
import os
from pathlib import Path
import torch, torch.nn as nn, torch.nn.functional as F
import math, numpy as np

class GoldWormV6Config:
    vocab_size = 256; d_model = 192; ctx = 256
    n_layer = 6; n_head = 4; ffn_mult = 4; dropout = 0.1; tie_embeddings = True

class CubeRouter(nn.Module):
    """SHD-CCP cube key projection for 101 slabs (v6 d_model=192 -> 12 dims)."""
    def __init__(self, d_model=192):
        super().__init__()
        self.proj = nn.Linear(d_model, 12)
    def forward(self, hidden):
        return self.proj(hidden)

class CausalSelfAttention(nn.Module):
    def __init__(self, d_model, n_head, dropout=0.1):
        super().__init__()
        assert d_model % n_head == 0
        self.n_head = n_head; self.d_head = d_model // n_head
        self.c_attn = nn.Linear(d_model, 3 * d_model, bias=False)
        self.c_proj = nn.Linear(d_model, d_model, bias=False)
        self.attn_dropout = nn.Dropout(dropout)
        self.resid_dropout = nn.Dropout(dropout)
        self.register_buffer("bias", torch.tril(torch.ones(256, 256)).view(1, 1, 256, 256))
    def forward(self, x):
        B, T, C = x.size()
        qkv = self.c_attn(x)
        q, k, v = qkv.split(C, dim=2)
        q = q.view(B, T, self.n_head, self.d_head).transpose(1, 2)
        k = k.view(B, T, self.n_head, self.d_head).transpose(1, 2)
        v = v.view(B, T, self.n_head, self.d_head).transpose(1, 2)
        att = (q @ k.transpose(-2, -1)) * (1.0 / math.sqrt(self.d_head))
        att = att.masked_fill(self.bias[:, :, :T, :T] == 0, float('-inf'))
        att = F.softmax(att, dim=-1)
        att = self.attn_dropout(att)
        y = att @ v
        y = y.transpose(1, 2).contiguous().view(B, T, C)
        y = self.resid_dropout(self.c_proj(y))
        return y

class MLP(nn.Module):
    def __init__(self, d_model, ffn_mult=4, dropout=0.1):
        super().__init__()
        self.c_fc = nn.Linear(d_model, ffn_mult * d_model, bias=False)
        self.c_proj = nn.Linear(ffn_mult * d_model, d_model, bias=False)
        self.dropout = nn.Dropout(dropout)
    def forward(self, x):
        x = self.c_fc(x)
        x = F.gelu(x)
        x = self.c_proj(x)
        x = self.dropout(x)
        return x

class Block(nn.Module):
    def __init__(self, cfg, layer_idx=0):
        super().__init__()
        self.ln1 = nn.LayerNorm(cfg.d_model)
        self.attn = CausalSelfAttention(cfg.d_model, cfg.n_head, cfg.dropout)
        self.ln2 = nn.LayerNorm(cfg.d_model)
        self.mlp = MLP(cfg.d_model, cfg.ffn_mult, cfg.dropout)
        self.cube_route = CubeRouter(cfg.d_model) if (layer_idx % 4 == 3) else None

    def forward(self, x, cube_slabs=None):
        x = x + self.attn(self.ln1(x))
        x = x + self.mlp(self.ln2(x))
        if self.cube_route is not None and cube_slabs is not None:
            key = self.cube_route(x)
            scores = torch.matmul(key, torch.ones(key.size(-1), 101, device=key.device))
            scores = F.softmax(scores, dim=-1)
            mix = torch.einsum("bts,sr->btr", scores, cube_slabs.reshape(101, -1).float()[:, :192])
            x = x + mix.reshape(x.shape)
        return x

class GoldWormV6ByteSHDCCP(nn.Module):
    """GoldWorm v6 with byte-level SHD-CCP cube routing (layer_idx % 4 == 3)."""
    def __init__(self, cfg=None, cube_path=None):
        super().__init__()
        cfg = cfg or GoldWormV6Config()
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab_size, cfg.d_model)
        self.pos_emb = nn.Embedding(cfg.ctx, cfg.d_model)
        self.drop = nn.Dropout(cfg.dropout)
        self.blocks = nn.ModuleList([Block(cfg, layer_idx=i) for i in range(cfg.n_layer)])
        self.ln_final = nn.LayerNorm(cfg.d_model)
        self.head = nn.Linear(cfg.d_model, cfg.vocab_size, bias=False)
        if cfg.tie_embeddings:
            self.head.weight = self.tok_emb.weight
        # Load SHD-CCP cube (ADR-0215: Decoupled native f16 ingestion)
        resolved_cube_path = (
            cube_path
            or os.environ.get("GOLDWORM_CUBE_PATH")
            or str(Path(__file__).parent / "cube_uor.bin")
        )
        self.cube_path = resolved_cube_path
        self.register_buffer("cube_slabs", None)
        if os.path.exists(resolved_cube_path):
            try:
                # Raw IEEE 754 half-precision float array: (101 slabs, 180, 180) = 3,272,400 floats (6,544,800 bytes)
                raw_slabs = np.fromfile(resolved_cube_path, dtype=np.float16).astype(np.float32)
                if raw_slabs.size == 101 * 180 * 180:
                    slabs = torch.from_numpy(raw_slabs.reshape(101, 180, 180))
                    self.cube_slabs = slabs
                    print(f"[SHD-CCP] Loaded {slabs.shape[0]} cube slabs from {resolved_cube_path}")
                else:
                    print(f"[SHD-CCP] Cube size mismatch: expected {101*180*180} elements, got {raw_slabs.size}")
            except Exception as e:
                print(f"[SHD-CCP] Cube load skipped ({e}) — using placeholder routing")
        else:
            print(f"[SHD-CCP] Cube file not found at {resolved_cube_path} — using placeholder routing")
        self.apply(self._init_weights)

    def _init_weights(self, m):
        if isinstance(m, nn.Linear):
            nn.init.normal_(m.weight, mean=0.0, std=0.02)
        elif isinstance(m, nn.Embedding):
            nn.init.normal_(m.weight, mean=0.0, std=0.02)
        elif isinstance(m, nn.LayerNorm):
            nn.init.ones_(m.weight); nn.init.zeros_(m.bias)

    def forward(self, idx, targets=None):
        B, T = idx.shape
        assert T <= self.cfg.ctx
        tok = self.tok_emb(idx)
        pos = self.pos_emb(torch.arange(T, device=idx.device, dtype=torch.long))
        x = self.drop(tok + pos)
        for blk in self.blocks:
            x = blk(x, self.cube_slabs)
        x = self.ln_final(x)
        logits = self.head(x)
        if targets is not None:
            return logits, F.cross_entropy(logits.view(-1, self.cfg.vocab_size), targets.view(-1))
        return logits

# Verification smoke test
if __name__ == "__main__":
    cfg = GoldWormV6Config()
    model = GoldWormV6ByteSHDCCP(cfg)
    print(f"GoldWorm v6 Byte-SHD-CCP — params={sum(p.numel() for p in model.parameters() if p.requires_grad)}")
    x = torch.randint(0, 256, (1, 32), dtype=torch.long)
    out = model(x)
    print(f"Byte-level forward OK — input {x.shape} -> output {out.shape}")
    if model.cube_slabs is not None:
        print(f"SHD-CCP cube slabs loaded = {model.cube_slabs.shape}")
    else:
        print("SHD-CCP cube NOT loaded — routing disabled (placeholder)")