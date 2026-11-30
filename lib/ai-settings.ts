import { query } from './db';
import { decryptSecret, encryptSecret } from './crypto';

// All three accept the OpenAI-style chat completions request.
export const PRESETS = {
  gemini: { name: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/', defaultModel: 'gemini-flash-latest' },
  groq: { name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1/', defaultModel: '' },
  openrouter: { name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1/', defaultModel: '' },
} as const;
export type Preset = keyof typeof PRESETS;
export const isPreset = (p: unknown): p is Preset => typeof p === 'string' && p in PRESETS;

export class SettingsError extends Error {}

export type ProviderPublic = { id: number; preset: Preset; model: string; keyLast4: string | null; keyUnreadable: boolean };
export type AiConfig = { id: number; preset: Preset; name: string; baseUrl: string; model: string; apiKey: string };

type Row = { id: number; preset: Preset; model: string; api_key_enc: string };

/** The saved key, or null when it can't be decrypted (ENCRYPTION_KEY changed or missing). */
function readKey(blob: string): string | null {
  try {
    return decryptSecret(blob);
  } catch {
    return null;
  }
}

async function rows(): Promise<Row[]> {
  return query<Row>('select id, preset, model, api_key_enc from ai_providers order by position, id');
}

export async function listProviders(): Promise<ProviderPublic[]> {
  return (await rows()).map((r) => {
    const key = readKey(r.api_key_enc);
    return { id: r.id, preset: r.preset, model: r.model, keyLast4: key?.slice(-4) ?? null, keyUnreadable: !key };
  });
}

export async function addProvider(p: { preset: Preset; model: string; apiKey: string }): Promise<number> {
  if (!isPreset(p.preset)) throw new SettingsError('Pick an AI service');
  const apiKey = p.apiKey.trim();
  if (!apiKey) throw new SettingsError('Paste the API key');
  const model = p.model.trim() || PRESETS[p.preset].defaultModel;
  if (!model) throw new SettingsError('Enter a model name for this service');
  const [row] = await query<{ id: number }>(
    `insert into ai_providers (position, preset, model, api_key_enc)
     values ((select coalesce(max(position), 0) + 1 from ai_providers), $1, $2, $3) returning id`,
    [p.preset, model.slice(0, 200), encryptSecret(apiKey)],
  );
  return row.id;
}

export async function removeProvider(id: number): Promise<void> {
  await query('delete from ai_providers where id = $1', [id]);
}

export async function moveProvider(id: number, dir: 'up' | 'down'): Promise<void> {
  const list = await rows();
  const i = list.findIndex((r) => r.id === id);
  const j = dir === 'up' ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  // Renumber everything so positions stay unique and gap-free.
  for (const [pos, r] of list.entries()) await query('update ai_providers set position = $2 where id = $1', [r.id, pos + 1]);
}

/** Usable services in the order to try them. Services whose key can't be decrypted are skipped. */
export async function getAiConfigs(): Promise<AiConfig[]> {
  return (await rows()).flatMap((r) => {
    const apiKey = readKey(r.api_key_enc);
    if (!apiKey || !isPreset(r.preset)) return [];
    const p = PRESETS[r.preset];
    return [{ id: r.id, preset: r.preset, name: p.name, baseUrl: p.baseUrl, model: r.model, apiKey }];
  });
}
