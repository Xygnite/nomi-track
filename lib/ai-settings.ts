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

export async function getAiSettingsPublic(): Promise<{ preset: Preset; model: string; keyLast4: string | null }> {
  const r = await row();
  if (!r) return { preset: 'gemini', model: DEFAULT_MODEL, keyLast4: null };
  return { preset: r.preset, model: r.model, keyLast4: r.api_key_enc ? decryptSecret(r.api_key_enc).slice(-4) : null };
}

export async function getAiConfig(): Promise<{ baseUrl: string; model: string; apiKey: string } | null> {
  const r = await row();
  if (!r?.api_key_enc) return null;
  return { baseUrl: PRESETS[r.preset], model: r.model, apiKey: decryptSecret(r.api_key_enc) };
}
