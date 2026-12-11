import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const GEMINI_USER_AGENT = { headers: { 'User-Agent': 'aistudio-build' } };

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: GEMINI_USER_AGENT,
  });
}

function getGeminiTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: GEMINI_USER_AGENT,
  });
}

const ai = getGeminiClient();
const ttsAi = getGeminiTtsClient();

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err.trim();
  return 'Upstream Gemini request failed.';
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral HMAC signing secret (falls back to cryptographically strong random bytes in memory)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export type AuthProvider = 'email';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  provider: AuthProvider;
}

interface StoredEmailAccount {
  id: string;
  email: string;
  name: string;
  saltHex: string;
  hashHex: string;
  createdAt: number;
}

interface ActiveSession {
  user: AuthUser;
  expiresAt: number;
}

const emailAccounts = new Map<string, StoredEmailAccount>();
const activeSessions = new Map<string, ActiveSession>();

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

function hashPassword(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyPassword(password: string, saltHex: string, expectedHashHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, saltHex), 'hex');
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function issueSessionToken(user: AuthUser): string {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${user.id}:${nonce}`)
    .digest('hex');
  const token = `${nonce}.${sig}`;
  activeSessions.set(token, {
    user,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

function getSessionFromAuthHeader(authHeader: string | undefined): ActiveSession | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const session = activeSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  return session;
}

function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Route-scoped larger JSON body limit strictly for push-to-talk audio transcription fallback
  app.post('/api/gemini/transcribe', express.json({ limit: '10mb' }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const client = ai ?? getGeminiClient();
    if (!client) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    if (!audioBase64 || !mimeType.startsWith('audio/')) {
      res.status(400).json({ error: 'Valid audioBase64 and audio/* mimeType are required.' });
      return;
    }

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType, data: audioBase64 } },
              {
                text: 'Transcribe the spoken words verbatim in plain text. Output only the transcript with no extra labels or commentary. If silent, output an empty string.',
              },
            ],
          },
        ],
      });
      const transcript = (response.text ?? '').trim();
      res.json({ transcript });
    } catch (err) {
      res.status(502).json({ error: extractErrorMessage(err) });
    }
  });

  app.use(express.json({ limit: '64kb' }));
  app.use(['/api/auth', '/auth', '/api/gemini'], (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // VΛULT Co-Pilot Gemini Chat (gemini-4-hydrogen)
  app.post('/api/gemini/chat', async (req, res) => {
    const client = ai ?? getGeminiClient();
    if (!client) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'Message must be between 1 and 2000 characters.' });
      return;
    }

    const vaultContext =
      typeof req.body?.vaultContext === 'string' ? req.body.vaultContext.trim().slice(0, 320) : '';

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const item of rawHistory.slice(-12)) {
      if (!item || typeof item !== 'object') continue;
      const role = item.role === 'model' ? 'model' : item.role === 'user' ? 'user' : null;
      const text = typeof item.text === 'string' ? item.text.trim().slice(0, 1000) : '';
      if (role && text) {
        contents.push({ role, parts: [{ text }] });
      }
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    const systemInstruction = [
      'You are the VΛULT Co-Pilot running inside the read-only retro computer terminal on the ΛV-905 workstation.',
      'Respond clearly, directly, and concisely in plain text (1 to 3 short sentences, under 45 words when possible).',
      'Do not use markdown formatting, asterisks, bullet lists, or code fences so your response reads cleanly on a retro monospace CRT terminal and sounds natural when spoken aloud.',
      vaultContext ? `Current workstation context: ${vaultContext}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      const reply = (response.text ?? '').trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty response.' });
        return;
      }
      res.json({ reply });
    } catch (err) {
      res.status(502).json({ error: extractErrorMessage(err) });
    }
  });

  // VΛULT Co-Pilot Gemini TTS (gemini-3.8-flash-lite-tts -> WAV base64)
  app.post('/api/gemini/tts', async (req, res) => {
    const client = ttsAi ?? getGeminiTtsClient();
    if (!client) {
      res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText || rawText.length > 1000) {
      res.status(400).json({ error: 'Text must be between 1 and 1000 characters.' });
      return;
    }

    const voiceName =
      typeof req.body?.voiceName === 'string' && /^[A-Za-z]{2,24}$/.test(req.body.voiceName.trim())
        ? req.body.voiceName.trim()
        : 'Kore';

    // Normalize workstation glyphs for natural speech
    const speechText = rawText
      .replace(/VΛULT/g, 'Vault')
      .replace(/ΛV/g, 'A-V')
      .replace(/\.av\b/gi, 'A-V');

    try {
      const response = await client.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [{ parts: [{ text: speechText }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      if (!inlineData?.data) {
        res.status(502).json({ error: 'Gemini TTS did not return audio data.' });
        return;
      }

      res.json({
        audioBase64: inlineData.data,
        mimeType: inlineData.mimeType || 'audio/wav',
      });
    } catch (err) {
      res.status(502).json({ error: extractErrorMessage(err) });
    }
  });

  // Verify active Bearer session
  app.get('/api/auth/me', (req, res) => {
    const session = getSessionFromAuthHeader(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }
    res.json({ user: session.user });
  });

  // Revoke active Bearer session
  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeSessions.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // Email Sign-Up (server-side scrypt salted hash)
  app.post('/api/auth/email/register', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const nameRaw = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!isValidEmail(email) || email.length > 120) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (emailAccounts.has(email)) {
      res.status(409).json({ error: 'An account with this email already exists. Switch to Sign In.' });
      return;
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPassword(password, saltHex);
    const displayName = (nameRaw || email.split('@')[0] || 'Operator').slice(0, 48);
    const account: StoredEmailAccount = {
      id: `usr_${crypto.randomBytes(8).toString('hex')}`,
      email,
      name: displayName,
      saltHex,
      hashHex,
      createdAt: Date.now(),
    };
    emailAccounts.set(email, account);

    const user: AuthUser = {
      id: account.id,
      email: account.email,
      name: account.name,
      provider: 'email',
    };
    const token = issueSessionToken(user);
    res.status(201).json({ token, user });
  });

  // Email Sign-In (server-side scrypt verification)
  app.post('/api/auth/email/login', (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const existing = emailAccounts.get(email);
    if (!existing) {
      // First-time sign-in with valid email + strong password provisions the session account cleanly
      const saltHex = crypto.randomBytes(16).toString('hex');
      const hashHex = hashPassword(password, saltHex);
      const account: StoredEmailAccount = {
        id: `usr_${crypto.randomBytes(8).toString('hex')}`,
        email,
        name: (email.split('@')[0] || 'Operator').slice(0, 48),
        saltHex,
        hashHex,
        createdAt: Date.now(),
      };
      emailAccounts.set(email, account);
      const user: AuthUser = {
        id: account.id,
        email: account.email,
        name: account.name,
        provider: 'email',
      };
      const token = issueSessionToken(user);
      res.json({ token, user, provisioned: true });
      return;
    }

    if (!verifyPassword(password, existing.saltHex, existing.hashHex)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user: AuthUser = {
      id: existing.id,
      email: existing.email,
      name: existing.name,
      provider: 'email',
    };
    const token = issueSessionToken(user);
    res.json({ token, user });
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output missing');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ΛV-PRIME server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
