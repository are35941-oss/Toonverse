import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import net from 'net';
import dns from 'dns/promises';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

interface CueInput {
  id: string;
  englishText: string;
}

interface TranslateRequestBody {
  cues?: unknown;
  tone?: unknown;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeTone(raw: unknown): string {
  if (raw === 'dramatic') {
    return 'dramatic, heroic anime Hindi dubbing dialogue (energetic, cinematic Hindi with natural phrasing)';
  }
  if (raw === 'formal') {
    return 'clear, polite, standard Shuddh Hindi dubbing dialogue suitable for educational narration';
  }
  return 'natural, lively cartoon Hindi dubbing dialogue (expressive Hinglish/Hindi spoken naturally by voice actors)';
}

function validateCues(raw: unknown): CueInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 80) {
    return null;
  }
  const cleaned: CueInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const id = (item as Record<string, unknown>).id;
    const englishText = (item as Record<string, unknown>).englishText;
    if (typeof id !== 'string' || typeof englishText !== 'string') return null;
    const trimmed = englishText.trim();
    if (!trimmed || trimmed.length > 500) continue;
    cleaned.push({ id: id.slice(0, 64), englishText: trimmed });
  }
  return cleaned.length > 0 ? cleaned : null;
}

interface VoiceCloneCueInput {
  id: string;
  hindiText: string;
}

const ALLOWED_HF_HOST_SUFFIXES = ['.hf.space', '.huggingface.co', '.gradio.live'];

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    return isPrivateOrReservedIpv4(ip);
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIpv4(lower.slice(7));
    }
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
    return false;
  }
  return true;
}

/**
 * Strict SSRF guard for user-supplied Hugging Face / Gradio Space URLs.
 */
async function validateExternalVoiceCloneUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid endpoint URL format.');
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS voice cloning endpoints are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Endpoint URL must not include embedded credentials.');
  }
  if (parsed.port && parsed.port !== '443') {
    throw new Error('Custom ports are not permitted on voice cloning endpoints.');
  }

  const host = parsed.hostname.toLowerCase();
  if (net.isIP(host) !== 0) {
    throw new Error('Direct IP addresses are not permitted.');
  }
  const isAllowlistedHost = ALLOWED_HF_HOST_SUFFIXES.some(
    (suffix) => host.endsWith(suffix) && host.length > suffix.length
  );
  if (!isAllowlistedHost) {
    throw new Error(
      'Endpoint must be hosted on an allowed domain (*.hf.space, *.huggingface.co, or *.gradio.live).'
    );
  }

  const records = await dns.lookup(host, { all: true });
  if (!records.length || records.some((r) => isPrivateOrReservedIp(r.address))) {
    throw new Error('Endpoint resolved to a restricted network address.');
  }

  return new URL(parsed.origin + parsed.pathname.replace(/\/+$/, ''));
}

function validateCloneCues(raw: unknown): VoiceCloneCueInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 15) {
    return null;
  }
  const cleaned: VoiceCloneCueInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const id = (item as Record<string, unknown>).id;
    const hindiText = (item as Record<string, unknown>).hindiText;
    if (typeof id !== 'string' || typeof hindiText !== 'string') return null;
    const trimmed = hindiText.trim();
    if (!trimmed || trimmed.length > 500) continue;
    cleaned.push({ id: id.slice(0, 64), hindiText: trimmed });
  }
  return cleaned.length > 0 ? cleaned : null;
}

function decodeBase64Wav(rawBase64: unknown): Buffer | null {
  if (typeof rawBase64 !== 'string' || !rawBase64.trim()) return null;
  const cleaned = rawBase64.replace(/^data:audio\/[a-z0-9.+-]+;base64,/i, '').trim();
  if (cleaned.length > 4_000_000) return null;
  try {
    const buf = Buffer.from(cleaned, 'base64');
    return buf.length > 44 && buf.length <= 3_000_000 ? buf : null;
  } catch {
    return null;
  }
}

async function synthesizeWithHuggingFaceSpace(
  baseUrl: URL,
  hindiText: string,
  referenceWav: Buffer | null
): Promise<string | null> {
  const refDataUri = referenceWav
    ? `data:audio/wav;base64,${referenceWav.toString('base64')}`
    : null;

  // Attempt standard Gradio REST predict endpoint used by XTTS-v2 / OpenVoice Spaces
  const predictUrl = new URL(`${baseUrl.origin}${baseUrl.pathname}/api/predict`);
  const payloadVariants = [
    { data: [hindiText, 'hi', refDataUri] },
    { data: [hindiText, refDataUri, 'hi'] },
  ];

  for (const payload of payloadVariants) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const resp = await fetch(predictUrl.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'manual',
        signal: controller.signal,
      });
      if (!resp.ok) continue;

      const json = (await resp.json().catch(() => null)) as {
        data?: unknown[];
      } | null;
      const firstOutput = json?.data?.[0];

      if (typeof firstOutput === 'string' && firstOutput.startsWith('data:audio/')) {
        return firstOutput;
      }

      if (firstOutput && typeof firstOutput === 'object') {
        const obj = firstOutput as Record<string, unknown>;
        if (typeof obj.data === 'string' && obj.data.startsWith('data:audio/')) {
          return obj.data;
        }
        const filePath =
          typeof obj.url === 'string'
            ? obj.url
            : typeof obj.name === 'string'
              ? `${baseUrl.origin}/file=${encodeURIComponent(obj.name)}`
              : null;

        if (filePath) {
          const audioUrl = await validateExternalVoiceCloneUrl(filePath);
          const audioResp = await fetch(audioUrl.toString(), {
            redirect: 'manual',
          });
          if (audioResp.ok) {
            const arr = Buffer.from(await audioResp.arrayBuffer());
            const rawMime = (audioResp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
            const safeMime = /^audio\/[a-z0-9.+-]+$/.test(rawMime) ? rawMime : 'audio/wav';
            return `data:${safeMime};base64,${arr.toString('base64')}`;
          }
        }
      }
    } catch {
      // Try next variant or fall back gracefully
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, geminiConfigured });
  });

  app.post('/api/translate', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as TranslateRequestBody;
    const cues = validateCues(body.cues);
    if (!cues) {
      res.status(400).json({
        error: 'Please provide 1 to 80 subtitle lines (up to 500 characters each).',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets or use Demo Translation Mode.',
        code: 'NO_API_KEY',
      });
      return;
    }

    const toneGuidance = sanitizeTone(body.tone);
    const promptLines = cues.map((c, idx) => `${idx + 1}. [id:${c.id}] ${c.englishText}`).join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Translate these timed animated video dialogue lines from English into Hindi (Devanagari script) suited for spoken voiceover dubbing. Preserve the exact id for each line and keep sentence length similar for lip-sync timing.\n\nLines:\n${promptLines}`,
        system_instruction: `You are an expert Indian animation dubbing director. Translate English dialogue into ${toneGuidance}. Output ONLY valid JSON matching the schema with Devanagari Hindi text. Do not omit or merge lines.`,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', description: 'The exact line id from input.' },
                hindiText: {
                  type: 'string',
                  description: 'Spoken Hindi translation in Devanagari script.',
                },
              },
              required: ['id', 'hindiText'],
            },
          },
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({
          error: 'Gemini returned an empty response. Please try again.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawOutput) as Array<{ id?: unknown; hindiText?: unknown }>;
      if (!Array.isArray(parsed)) {
        res.status(502).json({
          error: 'Unexpected translation format from Gemini.',
          code: 'BAD_FORMAT',
        });
        return;
      }

      const translations = parsed
        .filter(
          (entry): entry is { id: string; hindiText: string } =>
            Boolean(entry) &&
            typeof entry.id === 'string' &&
            typeof entry.hindiText === 'string'
        )
        .map((entry) => ({
          id: entry.id,
          hindiText: entry.hindiText.trim(),
        }));

      res.json({
        translations,
        source: 'gemini',
        model: 'gemini-helium',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Translation request failed.';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : 502;
      res.status(status).json({
        error: message,
        code: status === 429 ? 'RATE_LIMITED' : status === 403 ? 'AUTH_ERROR' : 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/voice-clone/test', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      provider?: unknown;
      hfSpaceUrl?: unknown;
      elevenLabsApiKey?: unknown;
    };

    if (body.provider === 'elevenlabs') {
      const apiKey = typeof body.elevenLabsApiKey === 'string' ? body.elevenLabsApiKey.trim() : '';
      if (!apiKey || apiKey.length < 10 || apiKey.length > 256) {
        res.status(400).json({ ok: false, error: 'Enter a valid ElevenLabs API key.' });
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const resp = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
          headers: { 'xi-api-key': apiKey },
          redirect: 'manual',
          signal: controller.signal,
        });
        if (!resp.ok) {
          res.status(resp.status === 401 ? 401 : 502).json({
            ok: false,
            error:
              resp.status === 401
                ? 'ElevenLabs rejected this API key.'
                : `ElevenLabs returned HTTP ${resp.status}.`,
          });
          return;
        }
        const sub = (await resp.json().catch(() => ({}))) as { tier?: string };
        res.json({
          ok: true,
          provider: 'elevenlabs',
          detail: sub.tier ? `Connected (${sub.tier} plan)` : 'ElevenLabs key verified',
        });
      } catch {
        res.status(502).json({ ok: false, error: 'Could not reach api.elevenlabs.io.' });
      } finally {
        clearTimeout(timer);
      }
      return;
    }

    const rawUrl = typeof body.hfSpaceUrl === 'string' ? body.hfSpaceUrl : '';
    if (!rawUrl.trim()) {
      res.status(400).json({ ok: false, error: 'Enter an HTTPS Hugging Face Space URL.' });
      return;
    }

    try {
      const safeUrl = await validateExternalVoiceCloneUrl(rawUrl);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const resp = await fetch(safeUrl.toString(), {
          method: 'HEAD',
          redirect: 'manual',
          signal: controller.signal,
        });
        res.json({
          ok: resp.status < 500,
          provider: 'huggingface',
          detail:
            resp.status < 400
              ? `Reachable (${safeUrl.hostname})`
              : `Space responded HTTP ${resp.status} (${safeUrl.hostname})`,
        });
      } finally {
        clearTimeout(timer);
      }
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Endpoint validation failed.',
      });
    }
  });

  app.post('/api/voice-clone', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      provider?: unknown;
      hfSpaceUrl?: unknown;
      elevenLabsApiKey?: unknown;
      elevenLabsVoiceId?: unknown;
      cues?: unknown;
      referenceWavBase64?: unknown;
    };

    const cues = validateCloneCues(body.cues);
    if (!cues) {
      res.status(400).json({
        error: 'Provide 1 to 15 non-empty Hindi dialogue lines (max 500 chars each).',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const referenceWav = decodeBase64Wav(body.referenceWavBase64);

    if (body.provider === 'elevenlabs') {
      const apiKey = typeof body.elevenLabsApiKey === 'string' ? body.elevenLabsApiKey.trim() : '';
      if (!apiKey || apiKey.length < 10 || apiKey.length > 256) {
        res.status(400).json({
          error: 'ElevenLabs API key is missing.',
          code: 'NO_CLONE_KEY',
        });
        return;
      }

      const customVoiceId =
        typeof body.elevenLabsVoiceId === 'string' &&
        /^[a-zA-Z0-9_-]{6,64}$/.test(body.elevenLabsVoiceId.trim())
          ? body.elevenLabsVoiceId.trim()
          : '';

      let tempVoiceId: string | null = null;
      let targetVoiceId = customVoiceId;

      try {
        // Clone voice directly from extracted WAV reference if no fixed Voice ID was provided
        if (!targetVoiceId && referenceWav) {
          const form = new FormData();
          form.append('name', `ToonVerse-Ref-${Date.now()}`);
          form.append('description', 'Temporary voice reference from ToonVerse Hindi Studio');
          form.append(
            'files',
            new Blob([new Uint8Array(referenceWav)], { type: 'audio/wav' }),
            'reference.wav'
          );

          const addResp = await fetch('https://api.elevenlabs.io/v1/voices/add', {
            method: 'POST',
            headers: { 'xi-api-key': apiKey },
            body: form,
            redirect: 'manual',
          });

          if (addResp.ok) {
            const added = (await addResp.json().catch(() => ({}))) as { voice_id?: string };
            if (added.voice_id && /^[a-zA-Z0-9_-]{6,64}$/.test(added.voice_id)) {
              tempVoiceId = added.voice_id;
              targetVoiceId = added.voice_id;
            }
          }
        }

        // Default multilingual voice fallback if user key lacks instant voice cloning slots
        if (!targetVoiceId) {
          targetVoiceId = '21m00Tcm4TlvDq8ikWAM';
        }

        const clonedCues: Array<{ id: string; audioDataUrl: string }> = [];
        for (const cue of cues.slice(0, 8)) {
          const ttsResp = await fetch(
            `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoiceId)}`,
            {
              method: 'POST',
              headers: {
                'xi-api-key': apiKey,
                'Content-Type': 'application/json',
                Accept: 'audio/mpeg',
              },
              body: JSON.stringify({
                text: cue.hindiText,
                model_id: 'eleven_multilingual_v2',
                voice_settings: { stability: 0.45, similarity_boost: 0.8 },
              }),
              redirect: 'manual',
            }
          );

          if (!ttsResp.ok) {
            const errMsg = `ElevenLabs TTS failed (HTTP ${ttsResp.status}).`;
            res.status(ttsResp.status === 401 ? 401 : 502).json({
              error: errMsg,
              code: 'ELEVENLABS_ERROR',
            });
            return;
          }

          const mp3Buf = Buffer.from(await ttsResp.arrayBuffer());
          clonedCues.push({
            id: cue.id,
            audioDataUrl: `data:audio/mpeg;base64,${mp3Buf.toString('base64')}`,
          });
        }

        res.json({
          provider: 'elevenlabs',
          usedClonedReference: Boolean(tempVoiceId || customVoiceId),
          clonedCues,
        });
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'ElevenLabs cloning request failed.',
          code: 'ELEVENLABS_ERROR',
        });
      } finally {
        if (tempVoiceId) {
          fetch(`https://api.elevenlabs.io/v1/voices/${encodeURIComponent(tempVoiceId)}`, {
            method: 'DELETE',
            headers: { 'xi-api-key': apiKey },
            redirect: 'manual',
          }).catch(() => {});
        }
      }
      return;
    }

    // Hugging Face Space (XTTS-v2 / OpenVoice Gradio endpoint)
    const rawSpaceUrl = typeof body.hfSpaceUrl === 'string' ? body.hfSpaceUrl : '';
    if (!rawSpaceUrl.trim()) {
      res.status(400).json({
        error: 'Hugging Face Space URL is not configured.',
        code: 'NO_CLONE_ENDPOINT',
      });
      return;
    }

    try {
      const safeUrl = await validateExternalVoiceCloneUrl(rawSpaceUrl);
      const clonedCues: Array<{ id: string; audioDataUrl: string }> = [];

      for (const cue of cues.slice(0, 6)) {
        const audioDataUrl = await synthesizeWithHuggingFaceSpace(
          safeUrl,
          cue.hindiText,
          referenceWav
        );
        if (audioDataUrl) {
          clonedCues.push({ id: cue.id, audioDataUrl });
        }
      }

      if (clonedCues.length === 0) {
        res.status(502).json({
          error:
            'Hugging Face Space did not return cloned audio (the Space may be sleeping or using a different Gradio input schema).',
          code: 'HF_SPACE_UNAVAILABLE',
        });
        return;
      }

      res.json({
        provider: 'huggingface',
        usedClonedReference: Boolean(referenceWav),
        clonedCues,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid Hugging Face Space endpoint.',
        code: 'INVALID_ENDPOINT',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ToonVerse Hindi Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
