import { test, expect, beforeEach, afterEach } from 'vitest';
import { randomBytes } from 'node:crypto';
import { freshDb, rerunSchema } from './helpers/db';
import { query } from '@/lib/db';
import { encryptSecret, decryptSecret } from '@/lib/crypto';
import { addProvider, listProviders, removeProvider, moveProvider, getAiConfigs, SettingsError } from '@/lib/ai-settings';
import { parseFoodGuesses, analyzeFoodImage, analyzeFoodText, parseGoalSuggestion, suggestGoals, testAi } from '@/lib/ai';
import { parseGoalAnswers } from '@/lib/goal-profile';

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const OPENROUTER = 'https://openrouter.ai/api/v1/chat/completions';
const IMG = 'data:image/jpeg;base64,AAAA';
let savedEnv: string | undefined;

beforeEach(async () => {
  savedEnv = process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
  await freshDb();
});
afterEach(() => {
  if (savedEnv === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = savedEnv;
});

type Call = { url: string; auth: string };
const reply = (content: string) => ({ choices: [{ message: { content } }] });
/** Fake fetch answering by URL: a status number, or 'throw' for a network error. */
function fakeFetch(byUrl: Record<string, number | 'throw'>, calls: Call[] = [], content = '[{"name":"Rice","calories":206}]') {
  return (async (url: string, init: RequestInit) => {
    calls.push({ url, auth: (init.headers as Record<string, string>).Authorization });
    const r = byUrl[url];
    if (r === 'throw' || r === undefined) throw new TypeError('fetch failed');
    return new Response(JSON.stringify(r === 200 ? reply(content) : { error: { message: `status ${r}` } }), { status: r });
  }) as unknown as typeof fetch;
}

async function geminiThenOpenRouter() {
  await addProvider({ preset: 'gemini', model: '', apiKey: 'gem-key-1111' });
  await addProvider({ preset: 'openrouter', model: 'some/vision-model:free', apiKey: 'or-key-2222' });
}

test('encrypt/decrypt round-trip and tamper detection', () => {
  const blob = encryptSecret('hello secret');
  expect(blob).not.toContain('hello');
  expect(decryptSecret(blob)).toBe('hello secret');
  const parts = blob.split('.');
  const flipped = parts[2][0] === 'A' ? 'B' + parts[2].slice(1) : 'A' + parts[2].slice(1);
  expect(() => decryptSecret([parts[0], parts[1], flipped].join('.'))).toThrow();
});

test('missing or wrong-size ENCRYPTION_KEY throws', () => {
  delete process.env.ENCRYPTION_KEY;
  expect(() => encryptSecret('x')).toThrow('ENCRYPTION_KEY must be 32 bytes, base64');
  process.env.ENCRYPTION_KEY = randomBytes(16).toString('base64');
  expect(() => encryptSecret('x')).toThrow('ENCRYPTION_KEY must be 32 bytes, base64');
});

test('providers are listed in order with only the last 4 key characters', async () => {
  expect(await listProviders()).toEqual([]);
  await geminiThenOpenRouter();
  const list = await listProviders();
  expect(list.map((p) => [p.preset, p.model, p.keyLast4, p.keyUnreadable])).toEqual([
    ['gemini', 'gemini-flash-latest', '1111', false],
    ['openrouter', 'some/vision-model:free', '2222', false],
  ]);
  expect(JSON.stringify(list)).not.toContain('gem-key');
});

test('adding needs a key, a known service, and a model when the service has no default', async () => {
  await expect(addProvider({ preset: 'gemini', model: '', apiKey: '  ' })).rejects.toBeInstanceOf(SettingsError);
  await expect(addProvider({ preset: 'nope' as 'gemini', model: 'x', apiKey: 'k' })).rejects.toBeInstanceOf(SettingsError);
  await expect(addProvider({ preset: 'openrouter', model: ' ', apiKey: 'k' })).rejects.toThrow('Enter a model name');
});

test('move and remove change the order', async () => {
  await geminiThenOpenRouter();
  const [g, o] = await listProviders();
  await moveProvider(o.id, 'up');
  expect((await listProviders()).map((p) => p.preset)).toEqual(['openrouter', 'gemini']);
  await moveProvider(o.id, 'up'); // already first: no change
  expect((await listProviders()).map((p) => p.preset)).toEqual(['openrouter', 'gemini']);
  await moveProvider(o.id, 'down');
  expect((await listProviders()).map((p) => p.preset)).toEqual(['gemini', 'openrouter']);
  await removeProvider(g.id);
  expect((await listProviders()).map((p) => p.preset)).toEqual(['openrouter']);
});

test('an old single AI setting is carried over into the list', async () => {
  await query("insert into ai_settings (id, preset, model, api_key_enc) values (1, 'gemini', 'gemini-flash-latest', $1)", [encryptSecret('old-key-7777')]);
  await rerunSchema();
  await rerunSchema(); // running the migration twice must not duplicate it
  expect((await listProviders()).map((p) => [p.preset, p.keyLast4])).toEqual([['gemini', '7777']]);
});

test('a key that can no longer be decrypted is flagged and skipped', async () => {
  await geminiThenOpenRouter();
  process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
  expect((await listProviders()).map((p) => [p.keyLast4, p.keyUnreadable])).toEqual([[null, true], [null, true]]);
  expect(await getAiConfigs()).toEqual([]);
});

test('parseFoodGuesses handles fenced JSON with string numbers', () => {
  const text = '```json\n{"items":[{"name":"Rice","portion":"1 cup","calories":"206","protein":4.3,"carbs":45,"fat":0.4}]}\n```';
  expect(parseFoodGuesses(text)).toEqual([{ name: 'Rice', portion: '1 cup', calories: 206, protein: 4.3, carbs: 45, fat: 0.4 }]);
});

test('parseFoodGuesses handles a bare array', () => {
  const text = '[{"name":"Rice","portion":"1 cup","calories":206,"protein":4.3,"carbs":45,"fat":0.4}]';
  expect(parseFoodGuesses(text)).toEqual([{ name: 'Rice', portion: '1 cup', calories: 206, protein: 4.3, carbs: 45, fat: 0.4 }]);
});

test('parseFoodGuesses drops bad items, defaults and rounds', () => {
  const text = JSON.stringify({
    items: [
      { name: '', calories: 100 },
      { name: 'Ghost', calories: -5 },
      { name: 'Huge', calories: 10001 },
      { name: 'Apple', calories: 94.6, protein: 0.47, carbs: '25.13' },
    ],
  });
  expect(parseFoodGuesses(text)).toEqual([{ name: 'Apple', portion: '', calories: 95, protein: 0.5, carbs: 25.1, fat: 0 }]);
});

test('parseFoodGuesses returns [] for non-JSON', () => {
  expect(parseFoodGuesses('sorry, I cannot help')).toEqual([]);
  expect(parseFoodGuesses('{"items": "nope"}')).toEqual([]);
});

test('no services set up is not-configured', async () => {
  await expect(analyzeFoodImage(IMG, 'meal', fakeFetch({}))).rejects.toMatchObject({ code: 'not-configured' });
});

test('the first service answers: the second is never called', async () => {
  await geminiThenOpenRouter();
  const calls: Call[] = [];
  const out = await analyzeFoodImage(IMG, 'meal', fakeFetch({ [GEMINI]: 200, [OPENROUTER]: 200 }, calls));
  expect(out[0]).toMatchObject({ name: 'Rice', calories: 206 });
  expect(calls).toEqual([{ url: GEMINI, auth: 'Bearer gem-key-1111' }]);
});

test('Gemini 503 falls back to OpenRouter with its own key and model', async () => {
  await geminiThenOpenRouter();
  const calls: Call[] = [];
  const out = await analyzeFoodImage(IMG, 'label', fakeFetch({ [GEMINI]: 503, [OPENROUTER]: 200 }, calls));
  expect(out[0]).toMatchObject({ name: 'Rice' });
  expect(calls).toEqual([
    { url: GEMINI, auth: 'Bearer gem-key-1111' },
    { url: OPENROUTER, auth: 'Bearer or-key-2222' },
  ]);
});

test('rate limits, bad keys and network errors all fall through to the next service', async () => {
  await geminiThenOpenRouter();
  for (const first of [429, 401, 500, 'throw'] as const) {
    const calls: Call[] = [];
    await analyzeFoodImage(IMG, 'meal', fakeFetch({ [GEMINI]: first, [OPENROUTER]: 200 }, calls));
    expect(calls.map((c) => c.url)).toEqual([GEMINI, OPENROUTER]);
  }
});

test('when every service is rate limited the error says so', async () => {
  await geminiThenOpenRouter();
  await expect(analyzeFoodImage(IMG, 'meal', fakeFetch({ [GEMINI]: 429, [OPENROUTER]: 429 }))).rejects.toMatchObject({ code: 'rate-limited' });
});

test('when every service fails the error names each one', async () => {
  await geminiThenOpenRouter();
  const err = await analyzeFoodImage(IMG, 'meal', fakeFetch({ [GEMINI]: 503, [OPENROUTER]: 'throw' })).catch((e) => e);
  expect(err.code).toBe('failed');
  expect(err.message).toContain('Google Gemini: 503');
  expect(err.message).toContain('OpenRouter: no connection');
  expect(err.message).not.toContain('or-key');
});

test('the order set in admin is the order tried', async () => {
  await geminiThenOpenRouter();
  const [, o] = await listProviders();
  await moveProvider(o.id, 'up');
  const calls: Call[] = [];
  await analyzeFoodImage(IMG, 'meal', fakeFetch({ [GEMINI]: 200, [OPENROUTER]: 200 }, calls));
  expect(calls.map((c) => c.url)).toEqual([OPENROUTER]);
});

test('testAi checks one service on its own', async () => {
  await geminiThenOpenRouter();
  const [g, o] = await listProviders();
  const calls: Call[] = [];
  expect(await testAi(o.id, fakeFetch({ [GEMINI]: 200, [OPENROUTER]: 200 }, calls, 'ok'))).toEqual({ ok: true, message: 'Connected! The AI replied.' });
  expect(calls.map((c) => c.url)).toEqual([OPENROUTER]);
  const bad = await testAi(g.id, fakeFetch({ [GEMINI]: 401 }));
  expect(bad.ok).toBe(false);
  expect(bad.message).toContain('401');
  expect((await testAi(9999, fakeFetch({}))).ok).toBe(false);
});

test('a typed description is sent as text and comes back as guesses with a portion', async () => {
  await geminiThenOpenRouter();
  let sent: unknown;
  const fetchFn = (async (_url: string, init: RequestInit) => {
    sent = JSON.parse(String(init.body)).messages[0].content;
    return new Response(JSON.stringify(reply('{"items":[{"name":"Fried rice","portion":"1 plate, 300 g","calories":520,"protein":12,"carbs":70,"fat":20}]}')));
  }) as unknown as typeof fetch;
  expect(await analyzeFoodText('a plate of fried rice', fetchFn)).toEqual([
    { name: 'Fried rice', portion: '1 plate, 300 g', calories: 520, protein: 12, carbs: 70, fat: 20 },
  ]);
  expect(typeof sent).toBe('string');
  expect(sent).toContain('What they ate: a plate of fried rice');
});

test('a goal suggestion is held to the Settings limits and keeps its reason', async () => {
  const good = '```json\n{"calories":1850.4,"protein":120,"carbs":200,"fat":60,"water":2300,"reason":"A 400 kcal deficit for steady loss."}\n```';
  expect(parseGoalSuggestion(good)).toEqual({
    goals: { calories: 1850, protein: 120, carbs: 200, fat: 60, water: 2300 },
    reason: 'A 400 kcal deficit for steady loss.',
  });
  expect(parseGoalSuggestion('{"calories":300,"protein":50,"carbs":20,"fat":10,"water":2000}')).toBeNull(); // under 500 kcal
  expect(parseGoalSuggestion('{"calories":2000,"protein":100}')).toBeNull(); // missing fields
  expect(parseGoalSuggestion('no idea')).toBeNull();
});

test('suggestGoals sends the body, activity and aim to the AI', async () => {
  await geminiThenOpenRouter();
  let sent = '';
  const fetchFn = (async (_url: string, init: RequestInit) => {
    sent = JSON.parse(String(init.body)).messages[0].content;
    return new Response(JSON.stringify(reply('{"calories":2100,"protein":110,"carbs":250,"fat":70,"water":2400,"reason":"Maintenance."}')));
  }) as unknown as typeof fetch;
  const out = await suggestGoals({ sex: 'female', age: 30, activity: 'active', aim: 'keep', kg: 68.4, heightCm: 172 }, fetchFn);
  expect(out?.goals.calories).toBe(2100);
  expect(sent).toContain('Weight: 68.4 kg. BMI: 23.1 (Healthy)');
  expect(sent).toContain('Aim: Keep my weight');
});

test('goal answers are checked before any AI call', () => {
  expect(parseGoalAnswers({ age: 30, sex: 'male', activity: 'light', aim: 'lose' })).toEqual({ age: 30, sex: 'male', activity: 'light', aim: 'lose' });
  expect(parseGoalAnswers({ age: 15, sex: 'male', activity: 'light', aim: 'lose' })).toMatch(/Age/);
  expect(parseGoalAnswers({ age: 30, sex: 'x', activity: 'light', aim: 'lose' })).toMatch(/female or male/);
  expect(parseGoalAnswers({ age: 30, sex: 'male', activity: 'couch', aim: 'lose' })).toMatch(/active/);
  expect(parseGoalAnswers({ age: 30, sex: 'male', activity: 'light', aim: 'toString' })).toMatch(/aim/);
});
