import { test, expect } from 'vitest';
import fixture from './fixtures/off-product.json';
import { parseOffProduct, nutritionFor, isBarcode, lookupBarcode } from '@/lib/off';

const clone = () => JSON.parse(JSON.stringify(fixture));

test('parses a product', () => {
  expect(parseOffProduct(fixture)).toEqual({
    code: '3017620422003',
    name: 'Hazelnut spread',
    servingGrams: 15,
    per100g: { calories: 539, protein: 6.3, carbs: 57.5, fat: 30.9 },
  });
});

test('nutritionFor scales and rounds', () => {
  const p = parseOffProduct(fixture)!;
  expect(nutritionFor(p.per100g, 15)).toEqual({ calories: 81, protein: 0.9, carbs: 8.6, fat: 4.6 });
  expect(nutritionFor(p.per100g, 0)).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
});

test('kJ-only product is converted to kcal', () => {
  const j = clone();
  delete j.product.nutriments['energy-kcal_100g'];
  expect(parseOffProduct(j)?.per100g.calories).toBe(539);
});

test('missing name, serving and macros fall back', () => {
  const j = clone();
  delete j.product.product_name;
  delete j.product.serving_quantity;
  delete j.product.nutriments.fat_100g;
  const p = parseOffProduct(j)!;
  expect(p.name).toBe('Product 3017620422003');
  expect(p.servingGrams).toBeNull();
  expect(p.per100g.fat).toBe(0);
});

test('not found or no energy gives null', () => {
  expect(parseOffProduct({ status: 0, code: '1' })).toBeNull();
  const j = clone();
  j.product.nutriments = {};
  expect(parseOffProduct(j)).toBeNull();
  expect(parseOffProduct(null)).toBeNull();
});

test('isBarcode', () => {
  expect(isBarcode('123')).toBe(false);
  expect(isBarcode('3017620422003')).toBe(true);
  expect(isBarcode('12345678')).toBe(true);
  expect(isBarcode('123456789012345')).toBe(false);
  expect(isBarcode('30176204x2003')).toBe(false);
});

test('lookupBarcode calls Open Food Facts with a generic User-Agent', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchFn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(fixture), { status: 200 });
  }) as unknown as typeof fetch;
  const p = await lookupBarcode('3017620422003', fetchFn);
  expect(p?.name).toBe('Hazelnut spread');
  expect(calls[0].url).toBe(
    'https://world.openfoodfacts.org/api/v2/product/3017620422003.json?fields=product_name,nutriments,serving_quantity',
  );
  expect((calls[0].init.headers as Record<string, string>)['User-Agent']).toBe('NutriTrack/1.0');
});

test('lookupBarcode returns null on 404 and rejects bad codes without calling out', async () => {
  let called = 0;
  const notFound = (async () => {
    called++;
    return new Response(JSON.stringify({ status: 0 }), { status: 404 });
  }) as unknown as typeof fetch;
  expect(await lookupBarcode('3017620422003', notFound)).toBeNull();
  expect(await lookupBarcode('../etc', notFound)).toBeNull();
  expect(called).toBe(1);
});
