import { test, expect, beforeEach, afterEach } from 'vitest';
import { randomBytes } from 'node:crypto';
import { freshDb } from './helpers/db';
import { encryptSecret, decryptSecret } from '@/lib/crypto';
import { saveAiSettings, getAiSettingsPublic, getAiConfig } from '@/lib/ai-settings';
import { parseFoodGuesses, analyzeFoodImage, testAi, AiError } from '@/lib/ai';

const KEY = 'AIzaFAKE-test-key-1234';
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

function fakeFetch(status: number, body: unknown, calls: { url: string; init: RequestInit }[] = []) {
  return (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}
const reply = (content: string) => ({ choices: [{ message: { content } }] });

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

test('settings show only the last 4 characters and keep the key on blank save', async () => {
  expect(await getAiSettingsPublic()).toEqual({ preset: 'gemini', model: 'gemini-flash-latest', keyLast4: null, keyUnreadable: false });
  expect(await getAiConfig()).toBeNull();
  await saveAiSettings({ preset: 'gemini', model: 'gemini-flash-latest', apiKey: KEY });
  const pub = await getAiSettingsPublic();
  expect(pub.keyLast4).toBe('1234');
  expect(JSON.stringify(pub)).not.toContain('FAKE');
  await saveAiSettings({ preset: 'groq', model: 'some-model', apiKey: '  ' });
  expect(await getAiConfig()).toEqual({ baseUrl: 'https://api.groq.com/openai/v1/', model: 'some-model', apiKey: KEY });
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

test('analyzeFoodImage without settings is not-configured', async () => {
  await expect(analyzeFoodImage(IMG, 'meal', fakeFetch(200, reply('[]')))).rejects.toMatchObject({ code: 'not-configured' });
});

test('analyzeFoodImage maps 429 to rate-limited and 500 to failed', async () => {
  await saveAiSettings({ preset: 'gemini', model: 'gemini-flash-latest', apiKey: KEY });
  await expect(analyzeFoodImage(IMG, 'meal', fakeFetch(429, {}))).rejects.toMatchObject({ code: 'rate-limited' });
  await expect(analyzeFoodImage(IMG, 'meal', fakeFetch(500, {}))).rejects.toBeInstanceOf(AiError);
  await expect(analyzeFoodImage(IMG, 'meal', fakeFetch(500, {}))).rejects.toMatchObject({ code: 'failed' });
});

test('analyzeFoodImage sends the key and image and parses the reply', async () => {
  await saveAiSettings({ preset: 'gemini', model: 'gemini-flash-latest', apiKey: KEY });
  const calls: { url: string; init: RequestInit }[] = [];
  const out = await analyzeFoodImage(IMG, 'label', fakeFetch(200, reply('[{"name":"Bar","calories":200}]'), calls));
  expect(out).toEqual([{ name: 'Bar', portion: '', calories: 200, protein: 0, carbs: 0, fat: 0 }]);
  expect(calls[0].url).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
  expect((calls[0].init.headers as Record<string, string>).Authorization).toBe(`Bearer ${KEY}`);
  const body = JSON.parse(String(calls[0].init.body));
  expect(body.model).toBe('gemini-flash-latest');
  expect(JSON.stringify(body.messages)).toContain(IMG);
});

test('testAi reports success and failure', async () => {
  expect((await testAi(fakeFetch(200, reply('ok')))).ok).toBe(false);
  await saveAiSettings({ preset: 'gemini', model: 'gemini-flash-latest', apiKey: KEY });
  expect(await testAi(fakeFetch(200, reply('ok')))).toEqual({ ok: true, message: 'Connected! The AI replied.' });
  const bad = await testAi(fakeFetch(401, { error: { message: 'API key not valid' } }));
  expect(bad.ok).toBe(false);
  expect(bad.message).toContain('401');
});
