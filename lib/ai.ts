import { getAiConfigs, type AiConfig } from './ai-settings';

export type FoodGuess = { name: string; portion: string; calories: number; protein: number; carbs: number; fat: number };

export class AiError extends Error {
  constructor(public code: 'not-configured' | 'rate-limited' | 'failed', message: string) {
    super(message);
  }
}

const PROMPTS = {
  meal:
    'You are a nutrition assistant. Identify each food in this photo and estimate the portion shown. ' +
    'Reply with JSON only, no other text: {"items":[{"name":string,"portion":string,"calories":number,"protein":number,"carbs":number,"fat":number}]} ' +
    'Calories in kcal, macros in grams, for the portion in the photo. If there is no food, reply {"items":[]}.',
  label:
    'This is a photo of a food package or nutrition label. Read the product name and the nutrition values for ONE serving ' +
    '(or 100 g if no serving is given; say which in "portion"). Reply with JSON only, no other text: ' +
    '{"items":[{"name":string,"portion":string,"calories":number,"protein":number,"carbs":number,"fat":number}]} ' +
    'Calories in kcal, macros in grams. If you cannot read it, reply {"items":[]}.',
};

const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN);
const round1 = (n: number) => Math.round(n * 10) / 10;
const macro = (v: unknown) => {
  const n = num(v);
  return Number.isFinite(n) && n > 0 ? round1(Math.min(n, 1000)) : 0;
};

export function parseFoodGuesses(text: string): FoodGuess[] {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  let data: unknown;
  try {
    data = JSON.parse(cleaned);
  } catch {
    const start = cleaned.search(/[[{]/);
    const end = Math.max(cleaned.lastIndexOf(']'), cleaned.lastIndexOf('}'));
    if (start < 0 || end <= start) return [];
    try {
      data = JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return [];
    }
  }
  const items = Array.isArray(data) ? data : (data as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((it): FoodGuess[] => {
    const name = typeof it?.name === 'string' ? it.name.trim().slice(0, 100) : '';
    const calories = num(it?.calories);
    if (!name || !Number.isFinite(calories) || calories < 0 || calories > 10000) return [];
    return [{
      name,
      portion: typeof it.portion === 'string' ? it.portion.trim().slice(0, 60) : '',
      calories: Math.round(calories),
      protein: macro(it.protein),
      carbs: macro(it.carbs),
      fat: macro(it.fat),
    }];
  });
}

/** One request to one service. Throws { status, message } on any failure so the caller can try the next one. */
async function callOne(cfg: AiConfig, content: unknown, fetchFn: typeof fetch, maxTokens?: number): Promise<string> {
  let res: Response;
  try {
    res = await fetchFn(`${cfg.baseUrl}chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({ model: cfg.model, messages: [{ role: 'user', content }], max_tokens: maxTokens }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (e) {
    throw { status: 0, message: (e as Error).name === 'TimeoutError' ? 'timed out' : 'no connection' };
  }
  if (!res.ok) {
    const detail = await res.json().then((j) => j?.error?.message ?? j?.[0]?.error?.message, () => undefined);
    throw { status: res.status, message: `${res.status}${detail ? ` (${String(detail).slice(0, 120)})` : ''}` };
  }
  const json = await res.json().catch(() => null);
  return String(json?.choices?.[0]?.message?.content ?? '');
}

/** Tries each service in the admin's order and returns the first answer. Any failure moves on to the next. */
async function chat(content: unknown, fetchFn: typeof fetch): Promise<string> {
  const configs = await getAiConfigs();
  if (configs.length === 0) throw new AiError('not-configured', 'AI is not set up yet.');
  const failures: { name: string; status: number; message: string }[] = [];
  for (const cfg of configs) {
    try {
      return await callOne(cfg, content, fetchFn);
    } catch (e) {
      const f = e as { status: number; message: string };
      failures.push({ name: cfg.name, status: f.status, message: f.message });
    }
  }
  const summary = failures.map((f) => `${f.name}: ${f.message}`).join('; ');
  if (failures.every((f) => f.status === 429)) throw new AiError('rate-limited', `Every AI service hit its limit. ${summary}`);
  throw new AiError('failed', `No AI service answered. ${summary}`);
}

export async function analyzeFoodImage(
  imageDataUrl: string,
  mode: 'meal' | 'label',
  fetchFn: typeof fetch = fetch,
): Promise<FoodGuess[]> {
  const text = await chat(
    [
      { type: 'text', text: PROMPTS[mode] },
      { type: 'image_url', image_url: { url: imageDataUrl } },
    ],
    fetchFn,
  );
  return parseFoodGuesses(text);
}

/** Checks a single service (no fallback), for the admin page's Test button. */
export async function testAi(providerId: number, fetchFn: typeof fetch = fetch): Promise<{ ok: boolean; message: string }> {
  const cfg = (await getAiConfigs()).find((c) => c.id === providerId);
  if (!cfg) return { ok: false, message: "That service isn't saved, or its key can't be read." };
  try {
    await callOne(cfg, 'Reply with the single word: ok', fetchFn, 5);
    return { ok: true, message: 'Connected! The AI replied.' };
  } catch (e) {
    return { ok: false, message: `${cfg.name} said ${(e as { message: string }).message}` };
  }
}
