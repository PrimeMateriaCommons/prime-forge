# Retired services

This directory records services that are no longer installed or run. The unit
files are kept here for provenance; they are not loaded by systemd.

## `phase-mirror-agent.service` — retired 2026-11-14

**Status:** retired and removed from `~/.config/systemd/user/`.
The archived unit is [`phase-mirror-agent.service`](./phase-mirror-agent.service).

### Reason

The unit could not start because its required ADR plan registry was never
present on this machine:

```
[FATAL] ADR registry not found at state/adr_plan_registry.json: No such file or directory (os error 2).
Kernel startup refused — boundary guard requires the registry
(generate via: python3 scripts/phase_mirror_loop.py).
```

Neither `state/adr_plan_registry.json` nor `scripts/phase_mirror_loop.py` exists
in this repository or anywhere under the user's home directory. The unit was
already `disabled` and `inactive`, so it was not part of the running system.

Before retirement, the unit's stale external-drive paths were fixed:

- `WorkingDirectory` / `ReadWritePaths` used a literal `Phase\x20Mirror`, which
  systemd 262 rejected. Both now resolve through space-free symlinks under
  `~/.local/share/phase-mirror/`.
- `RequiresMountsFor=` was added for the external drive.

Those fixes did not resolve the missing registry, so the unit was retired rather
than left in a known-failing state.

### What was done

1. `systemctl --user stop phase-mirror-agent.service`
2. `systemctl --user disable phase-mirror-agent.service`
3. `systemctl --user reset-failed phase-mirror-agent.service`
4. Archived the unit file here and deleted `~/.config/systemd/user/phase-mirror-agent.service`
5. `systemctl --user daemon-reload`

Verification:

```
$ systemctl --user list-unit-files 'phase-mirror-agent*'
0 unit files listed.
$ systemctl --user status phase-mirror-agent.service
Unit phase-mirror-agent.service could not be found.
```

### What remains

- `~/.local/bin/phase-mirror-agent` — binary retained but unused. It can be
  removed if no other workflow needs it.
- `phase-mirror-mcp` — still active and registered in OpenCode, Kilo, OMP,
  Antigravity CLI, and LM Studio. Retiring this service does **not** affect MCP.
- `deepseek-prime-inference.service` — unaffected; it now serves the local
  llama.cpp + Qwen2.5-3B stand-in on `127.0.0.1:1234`.
- `~/.local/share/phase-mirror/` — the WAL, contract, and package symlinks are
  retained.

### Reinstating

Only do this after providing a real registry (and the script that generates it):

```bash
cp docs/retired/phase-mirror-agent.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now phase-mirror-agent.service
```

If the registry is still missing, startup will fail again at the boundary guard.
