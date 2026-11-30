import { query } from './db';
import { decryptSecret, encryptSecret } from './crypto';

// All three accept the OpenAI-style chat completions request.
export const PRESETS = {
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/',
  groq: 'https://api.groq.com/openai/v1/',
  openrouter: 'https://openrouter.ai/api/v1/',
} as const;
export type Preset = keyof typeof PRESETS;
export const DEFAULT_MODEL = 'gemini-flash-latest';

export const isPreset = (p: unknown): p is Preset => typeof p === 'string' && p in PRESETS;

type Row = { preset: Preset; model: string; api_key_enc: string | null };

async function row(): Promise<Row | undefined> {
  return (await query<Row>('select preset, model, api_key_enc from ai_settings where id = 1'))[0];
}

export async function saveAiSettings(s: { preset: Preset; model: string; apiKey?: string }): Promise<void> {
  if (!isPreset(s.preset)) throw new Error('Unknown AI service');
  const model = s.model.trim() || DEFAULT_MODEL;
  const newKey = s.apiKey?.trim();
  await query(
    `insert into ai_settings (id, preset, model, api_key_enc) values (1, $1, $2, $3)
     on conflict (id) do update set preset = $1, model = $2, api_key_enc = coalesce($3, ai_settings.api_key_enc)`,
    [s.preset, model, newKey ? encryptSecret(newKey) : null],
  );
}

/** The saved key, or null when there is none or it can't be decrypted (ENCRYPTION_KEY changed or missing). */
function readKey(blob: string | null): string | null {
  if (!blob) return null;
  try {
    return decryptSecret(blob);
  } catch {
    return null;
  }
}

export async function getAiSettingsPublic(): Promise<{
  preset: Preset;
  model: string;
  keyLast4: string | null;
  keyUnreadable: boolean;
}> {
  const r = await row();
  if (!r) return { preset: 'gemini', model: DEFAULT_MODEL, keyLast4: null, keyUnreadable: false };
  const key = readKey(r.api_key_enc);
  return { preset: r.preset, model: r.model, keyLast4: key?.slice(-4) ?? null, keyUnreadable: !!r.api_key_enc && !key };
}

export async function getAiConfig(): Promise<{ baseUrl: string; model: string; apiKey: string } | null> {
  const r = await row();
  const apiKey = readKey(r?.api_key_enc ?? null);
  return r && apiKey ? { baseUrl: PRESETS[r.preset], model: r.model, apiKey } : null;
}
