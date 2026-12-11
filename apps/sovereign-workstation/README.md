# ΛV Sovereign Workstation

Interactive CRT hardware console and `.av` domain workstation (`prime-forge/apps/sovereign-workstation`).

## Current State

- **Local Vite Dev Server:** `http://localhost:3005/` (`npx vite --port 3005 --host`)
- **Sovereign Domain:** `https://workstation.av/` (mapped in `/etc/hosts` and `prime-materia/server/apps.json` → port `3005`)
- **TLS / Proxy:** Served via `prime-server` (`PRIME_TLS=true` on `8443`, forwarded from `443` via `iptables`) with `prime-server-root-ca.crt` trusted in `/etc/pki/ca-trust/source/anchors/`
- **Unified CLI:** `av` (`prime-forge/crates/av-cli`) for `av init`, `av build`, `av check`, `av run`, `av atlas --verify`

## Run Locally

1. Install dependencies:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Set `GEMINI_API_KEY` in `.env.local` if using Gemini features.
3. Start Vite directly on port `3005`:
   ```bash
   npx vite --port 3005 --host
   ```
   Or start the Express + Vite server:
   ```bash
   PORT=3005 npm run dev
   ```
