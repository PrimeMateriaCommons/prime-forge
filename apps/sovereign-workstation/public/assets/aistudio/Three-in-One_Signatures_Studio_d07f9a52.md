# Portal Menu Cleanup & Three-in-One Signatures Studio

Streamline the user account dropdown by removing redundant portal shortcut buttons (`Quantum Lab`, `Workflows`, `EchoBraid Space`), and add a dedicated `Signatures` item and workspace to the Q-Calculator vertical navigation menu combining three local-first cryptographic signing tools—2FA TOTP Authenticator, Digital Signature Generator, and Analog Signature Ingest—backed by an on-device Signature Vault.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Your Phase 1 choices are incorporated below. Please review and approve to begin implementation.

- **Confirmed Dropdown Cleanup**: Remove the `Quantum Lab`, `Workflows`, and `EchoBraid Space` buttons from the signed-in user dropdown menu, keeping `Open Q-Calculator Portal`, user settings, and `Sign Out`.
- **Confirmed Portal Placement**: Add `Signatures` to Q-Calculator's left vertical navigation menu, routing to the new Signatures page.
- **Confirmed 2FA Mode**: Standard **RFC 6238 TOTP Authenticator** with local secret provisioning, scannable QR code, live 6-digit rolling codes with 30-second countdown, and live verification check.
- **Confirmed Digital Signature Generator**: Captures **Full Name**, **Date**, **Location**, and **Optional Document Memo**, hashes the canonical payload using user-selected **SHA-256**, **SHA-384**, **SHA-512**, **SHA3-256**, or **BLAKE2s-256**, and saves records to the local device vault.
- **Confirmed Analog Signature Ingest**: Generates a cryptographically derived execution hash truncated to **9 alphanumeric characters** to write on the physical paper signature line, supports **both file upload and live device camera capture**, and persists each entry locally on the device.
- **Confirmed Layout**: **Segmented tool tabs** (`2FA Authenticator`, `Digital Signature`, `Analog Ingest`) paired with a **shared local Device Signature Vault** directly below.

> [!NOTE]
> **On-Device Privacy & Camera Permission**: All TOTP secrets, cryptographic digests, and captured paper signature images remain 100% on the user's device using browser IndexedDB (for photo blobs) and `localStorage` (for lightweight 2FA/settings metadata)—nothing is transmitted to external servers. We will also register the `"camera"` frame permission so the live camera viewfinder works cleanly inside the preview environment.

---

## 1. Overview & Core Concept

- **What It Does**: Declutters the top-right account menu so users enter Q-Calculator cleanly, then equips Q-Calculator's vertical menu with a unified **Signatures** instrument suite for authenticating sessions (2FA), generating verifiable cryptographic hashes of personal attestation metadata (Digital Signature), and bridging physical wet-ink paper signatures into tamper-evident local records (Analog Signature Ingest).
- **Target Audience / Persona**: Agents, students, and researchers inside Q-Calculator who need deterministic local identity attestation, cryptographic document signing, and auditable physical-to-digital signature records without relying on third-party signing clouds.
- **Key Value**: Brings all three attestation primitives—time-based 2FA, multi-algorithm digital hashing, and wet-ink execution-code binding—into one fast, offline-capable, local-first workspace.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Streamlined Account Dropdown**: Clicking the signed-in profile button opens a clean account menu featuring only the single primary `Open Q-Calculator Portal` button (without `Quantum Lab`, `Workflows`, or `EchoBraid Space`), alongside profile/portal settings and `Sign Out`.
2. **Navigating to Signatures**: Inside Q-Calculator, clicking **Signatures** in the left vertical menu opens the Signatures workspace with a compact segmented tool bar (`2FA Authenticator` · `Digital Signature` · `Analog Ingest`) above the active tool panel and the shared **Local Signature Vault** below.
3. **2FA Authenticator (RFC 6238 TOTP)**:
   - On first visit (or when clicking **New Secret**), the tool generates a cryptographically random 160-bit Base32 secret stored locally on the device. Users can customize Account Name / Issuer or paste an existing Base32 secret to import.
   - Displays a real-time **6-digit TOTP code** (`tabular-nums`, grouped `XXX XXX`) with a smooth 30-second countdown bar, copy button, and locally rendered QR matrix + `otpauth://` URI for pairing with any external authenticator app.
   - Entering a 6-digit code into the **Verify Code** panel checks the current and adjacent ±30s time steps via Web Crypto HMAC-SHA1 and displays explicit verified/invalid status (text + icon, never color alone) and records a session verification timestamp that can optionally be attached to saved signatures.
4. **Digital Signature Generator**:
   - Users enter **Full Name** (pre-filled from signed-in profile if available), **Date & Time** (auto-filled with quick "Now" refresh), **Location**, and an **Optional Document Memo / Subject**.
   - Users choose their preferred hash algorithm (**SHA-256**, **SHA-384**, **SHA-512**, **SHA3-256**, or **BLAKE2s-256**) and immediately inspect the canonical structured payload and exact hexadecimal digest (`font-mono`).
   - Clicking **Copy Hash** copies the digest; clicking **Save to Local Vault** stores the signed record locally on-device with confirmation feedback and immediately refreshes the vault table below.
5. **Analog Signature Ingest**:
   - Selecting the **Analog Ingest** tab immediately generates a fresh cryptographic **Execution Hash** (SHA-256 of timestamp + 128-bit random nonce + signer info) and prominently displays its **9-character alphanumeric code** (formatted cleanly for handwriting, e.g. `K7M9P2X4Q` with spaced reading guide `K7M · 9P2 · X4Q`), alongside a **Regenerate Code** button and the full underlying hash.
   - Clear step instructions prompt the user to write the 9-character code onto the physical paper signature line before capturing.
   - Users either **Upload a File** (drag-and-drop or browse image/scan) or open the **Live Camera** viewfinder to snap a photo directly from their device camera (with retake, preview, and graceful permission-denied fallback prompting file upload).
   - Optionally adding Signer Name, Document Title, and Location, users click **Save Analog Entry Locally**. The app hashes the captured image bytes (SHA-256 file fingerprint), binds it to the 9-character execution code and full execution hash, and saves the complete entry locally in IndexedDB.
6. **Shared Local Device Signature Vault**:
   - Sits directly beneath the active tool workspace in a high-density, scannable table showing all locally saved **Digital** and **Analog** entries (`Type`, `Code / Algorithm`, `Signer & Location`, `Digest Fingerprint`, `Timestamp`, and actions).
   - Supports live client-side filtering (`All`, `Analog Ingest`, `Digital Hash`), search by 9-character code, name, location, or hash, clicking any row to open a clean detail drawer/preview (displaying the captured paper signature photo, 9-char code, full hashes, and canonical payload), exporting a JSON proof receipt, or deleting individual entries.

### Visual Identity & Theme

- **Aesthetic Direction**: High-precision enterprise security & cryptographic workbench matching Q-Calculator's obsidian dark console (`#09090b` / `#0c0c0e`)—crisp 1px hairline structure, zero nested card clutter, and tabular typographic rigor.
- **Color Palette & Mood (60-30-10 Budget)**:
  - **60% Neutral Obsidian Canvas**: `#09090b` and `#0c0c0e` background fields matching the existing Q-Calculator shell.
  - **30% Structural Surfaces**: Flat `#111216` / `#18181b` panels with crisp `1px` `border-zinc-800` dividers and high-legibility `#e4e4e7` / `#a1a1aa` text hierarchy.
  - **10% Functional Telemetry Accents**: Sky/Cyan (`#38BDF8` / `#06B6D4`) for primary actions, active tool tabs, and the prominent 9-character execution code display; semantic Emerald (`#10B981`) paired with explicit text/check icons for verified 2FA & integrity confirmations; Amber (`#F59E0B`) for expiring TOTP windows; Crimson (`#F43F5E`) for invalid codes or delete actions.
- **Typography & Hierarchy**:
  - Interface labels and section titles in Q-Calculator's geometric sans with natural title case (no `//` comment prefixes or all-caps micro-shouting).
  - All 6-digit TOTP codes, 9-character alphanumeric execution codes, cryptographic hex hashes, Base32 keys, timestamps, and byte counts rendered in `JetBrains Mono` with `tabular-nums`.
  - Clean unboxed metadata using `·` separators instead of pill badge clusters; segmented tool tabs and filter buttons styled as functional controls.
- **Interactive Feedback & Motion**:
  - Fast $\le 180\text{ms}$ compositor transitions for tab switches, copy confirmations, and vault record inspection.
  - Complete state coverage: populated vault table, clear empty state with quick action prompt, live camera permission/error recovery state, and TOTP countdown visual indicator.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Genuine Client-Side Cryptography (Web Crypto + Pure-TS SHA3-256 & BLAKE2s-256)**
  - *Chosen Approach*: Use browser native `crypto.subtle` for `SHA-256`, `SHA-384`, `SHA-512`, and `HMAC-SHA1` (RFC 6238 TOTP), and implement standard FIPS 202 **SHA3-256** and RFC 7693 **BLAKE2s-256** directly in TypeScript—no external APIs or mock hashing.
  - *Why*: Web Crypto does not natively expose SHA-3 or BLAKE2s; implementing both mathematically in-browser guarantees 100% offline, verifiable, test-vector-accurate cryptographic digests across all five algorithms.
  - *Alternatives Considered*: Server-side hashing API (unnecessarily transmits personal signature metadata over the network) or restricting only to SHA-2 family (omits user-requested SHA3-256 and BLAKE2s).
- **Decision 2: IndexedDB Primary Persistence for Local Signature Vault**
  - *Chosen Approach*: Store vault entries (including captured paper signature images/data URLs or Blobs) in a dedicated browser IndexedDB database on the user's device, with an automatic fallback to `localStorage` if IndexedDB is restricted in private browsing contexts.
  - *Why*: Captured camera photos and scanned paper signatures easily exceed `localStorage`'s ~5 MB ceiling after a handful of entries; IndexedDB handles tens of megabytes reliably on-device while remaining 100% local.
  - *Alternatives Considered*: `localStorage` only (risks silent `QuotaExceededError` once multiple paper signature photos are saved).
- **Decision 3: Unambiguous 9-Character Alphanumeric Execution Code**
  - *Chosen Approach*: Derive the execution hash via `SHA-256` over a fresh 128-bit cryptographic nonce + ISO timestamp + optional signer label, then encode the leading bytes into a **9-character uppercase alphanumeric string** using a human-legible alphabet (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`, avoiding look-alike `0/O` and `1/I`) so handwriting on a paper signature line stays completely unambiguous, while persisting both the 9-character code and the full 64-hex execution hash.
  - *Why*: Eliminates handwriting ambiguity between `0` vs `O` and `1` vs `I` on physical paper while remaining cryptographically derived from the full execution hash.
  - *Alternatives Considered*: Raw hex truncation (only 16 characters, lower entropy per character and easier to misread `0`/`8`/`B`).
- **Decision 4: Pure Client-Side QR Matrix Generation for TOTP Setup**
  - *Chosen Approach*: Render the `otpauth://totp/...` QR code locally as an inline SVG matrix rather than calling an external QR image API.
  - *Why*: Sending a user's TOTP secret key to a third-party QR URL would leak their 2FA seed; local rendering keeps the secret strictly on the user's device.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ Main App Top Bar                                                           │
│  └─ User Account Dropdown (Cleaned: Open Q-Calculator · Settings · Logout) │
└──────────────────────────────────────┬─────────────────────────────────────┘
                                       ▼
┌────────────────────────────────────────────────────────────────────────────┐
│ Q-Calculator Portal                                                        │
│  ├─ Left Vertical Menu (..., Arbitration, Quantum, [Signatures])           │
│  └─ Active Main Viewport: Signatures Studio                                │
│      ├─ Segmented Tool Switcher                                            │
│      │   ├─ [1] 2FA Authenticator (RFC 6238 TOTP · Local QR · Verify)      │
│      │   ├─ [2] Digital Signature (Form -> SHA-256/384/512/SHA3/BLAKE2s)   │
│      │   └─ [3] Analog Ingest (9-Char Exec Hash · Upload / Live Camera)    │
│      └─ Shared Local Device Signature Vault                                │
│          ├─ Filter (All / Analog / Digital) & Search                       │
│          ├─ Saved Entries Table + Detail Image/Hash Inspector Drawer       │
│          └─ JSON Proof Receipt Export & Local Delete                       │
└──────────────────────────┬──────────────────────────┬──────────────────────┘
                           ▼                          ▼
┌─────────────────────────────────────┐  ┌───────────────────────────────────┐
│ Client Crypto & Encoding Engine     │  │ On-Device Persistence Layer       │
│  ├─ Web Crypto (SHA-2, HMAC-SHA1)   │  │  ├─ IndexedDB (Vault + Images)    │
│  ├─ FIPS 202 SHA3-256 & BLAKE2s-256 │  │  └─ localStorage (TOTP Config &   │
│  ├─ 9-Char Execution Hash Generator │  │     IndexedDB Fallback)           │
│  └─ Local SVG QR Code Matrix        │  └───────────────────────────────────┘
└─────────────────────────────────────┘
```

### Data Model & State

- **TOTP Profile (`localStorage`)**:
  - `secretBase32`: 160-bit Base32 shared secret.
  - `issuer`: String (default `"Q-Calculator"`).
  - `accountLabel`: String (default signed-in user's email/name).
  - `lastVerifiedAt`: Optional ISO timestamp of most recent successful 6-digit verification.
- **Digital Signature Vault Entry (`IndexedDB` / fallback)**:
  - `id`, `kind: 'digital'`, `createdAt`, `name`, `date`, `location`, `memo`, `algorithm` (`'SHA-256' | 'SHA-384' | 'SHA-512' | 'SHA3-256' | 'BLAKE2s-256'`), `canonicalPayload`, `digestHex`, and optional `totpVerifiedAt`.
- **Analog Signature Ingest Vault Entry (`IndexedDB` / fallback)**:
  - `id`, `kind: 'analog'`, `createdAt`, `executionCode9` (exact 9-char alphanumeric string), `executionHashFull` (full 64-hex SHA-256), `signerName`, `documentTitle`, `location`, `notes`, `fileName`, `mimeType`, `fileSizeBytes`, `fileSha256` (hash of captured image/file bytes), `captureSource` (`'upload' | 'camera'`), `previewDataUrl` (locally compressed image for fast vault preview), and optional `totpVerifiedAt`.

### Interactive Component & State Mapping

- **User Account Dropdown**: Removes the `Quantum Lab`, `Workflows`, and `EchoBraid Space` buttons while preserving `Open Q-Calculator Portal`, settings, and `Sign Out`.
- **Q-Calculator Vertical Menu**: Adds `Signatures` with a crisp `lucide-react` / Heroicons icon, updating `activeView` to `'signatures'`.
- **2FA Tab**: 1-second interval updates the live 6-digit code and remaining window seconds (`30 - (epoch % 30)`). Users can copy the code, generate/import a Base32 secret, toggle secret visibility, scan the locally rendered QR SVG, and verify any entered 6-digit code with clear success/error feedback.
- **Digital Signature Tab**: Controlled inputs for Name, Date, Location, Memo, and Hash Algorithm recompute the canonical JSON payload and cryptographic digest live on every edit; clicking **Save to Local Vault** writes to IndexedDB and updates the shared vault immediately.
- **Analog Ingest Tab**: Mounts with a freshly generated 9-char execution code and full hash (with a **Generate New Code** control). Users either drag/browse an image file or click **Open Camera** (`getUserMedia`, facing environment preferred) to capture a live frame onto an HTML `<canvas>` and produce a JPEG snapshot, then confirm & save the entry locally—automatically refreshing the vault and generating a fresh code for the next paper document.
- **Shared Local Vault**: Loads persisted records on mount, supports live type filtering and text search, opens an inline/drawer detail view to inspect captured paper signature photos next to the 9-char code and file SHA-256, exports any entry as a downloadable `.json` attestation receipt, and deletes entries cleanly from device storage.
