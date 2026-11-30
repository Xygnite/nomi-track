import { getAiConfig } from './ai-settings';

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

async function chat(content: unknown, fetchFn: typeof fetch, maxTokens?: number): Promise<string> {
  const cfg = await getAiConfig();
  if (!cfg) throw new AiError('not-configured', 'AI is not set up yet.');
  let res: Response;
  try {
    res = await fetchFn(`${cfg.baseUrl}chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify({ model: cfg.model, messages: [{ role: 'user', content }], max_tokens: maxTokens }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch (e) {
    throw new AiError('failed', `Could not reach the AI service (${(e as Error).name}).`);
  }
  if (res.status === 429) throw new AiError('rate-limited', 'The AI usage limit was reached.');
  if (!res.ok) {
    const detail = await res.json().then((j) => j?.error?.message ?? j?.[0]?.error?.message, () => undefined);
    throw new AiError('failed', `The AI service said ${res.status}${detail ? `: ${String(detail).slice(0, 200)}` : ''}`);
  }
  const json = await res.json();
  return String(json?.choices?.[0]?.message?.content ?? '');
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

export async function testAi(fetchFn: typeof fetch = fetch): Promise<{ ok: boolean; message: string }> {
  try {
    await chat('Reply with the single word: ok', fetchFn, 5);
    return { ok: true, message: 'Connected! The AI replied.' };
  } catch (e) {
    if (e instanceof AiError) return { ok: false, message: e.code === 'not-configured' ? 'No API key saved yet.' : e.message };
    throw e;
  }
}
