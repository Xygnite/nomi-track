export type Per100g = { calories: number; protein: number; carbs: number; fat: number };
export type Product = { code: string; name: string; servingGrams: number | null; per100g: Per100g };

const round1 = (n: number) => Math.round(n * 10) / 10;
const n = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN);
const nonNeg = (v: unknown) => {
  const x = n(v);
  return Number.isFinite(x) && x > 0 ? x : 0;
};

export const isBarcode = (s: string) => /^\d{8,14}$/.test(s);

export function parseOffProduct(json: unknown): Product | null {
  const j = json as { status?: number; code?: string; product?: Record<string, unknown> } | null;
  if (!j || j.status !== 1 || !j.product) return null;
  const nut = (j.product.nutriments ?? {}) as Record<string, unknown>;
  let kcal = n(nut['energy-kcal_100g']);
  if (!Number.isFinite(kcal)) kcal = n(nut.energy_100g) / 4.184;
  if (!Number.isFinite(kcal) || kcal < 0) return null;
  const code = String(j.code ?? '');
  const name = typeof j.product.product_name === 'string' && j.product.product_name.trim();
  const serving = n(j.product.serving_quantity);
  return {
    code,
    name: name || `Product ${code}`,
    servingGrams: Number.isFinite(serving) && serving > 0 ? serving : null,
    per100g: {
      calories: Math.round(kcal),
      protein: round1(nonNeg(nut.proteins_100g)),
      carbs: round1(nonNeg(nut.carbohydrates_100g)),
      fat: round1(nonNeg(nut.fat_100g)),
    },
  };
}

export async function lookupBarcode(code: string, fetchFn: typeof fetch = fetch): Promise<Product | null> {
  if (!isBarcode(code)) return null;
  const res = await fetchFn(
    `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,nutriments,serving_quantity`,
    { headers: { 'User-Agent': 'NutriTrack/1.0' }, signal: AbortSignal.timeout(8000) },
  );
  if (!res.ok) return null;
  return parseOffProduct({ code, ...(await res.json()) });
}

export function nutritionFor(per100g: Per100g, grams: number): Per100g {
  const f = grams / 100;
  return {
    calories: Math.round(per100g.calories * f),
    protein: round1(per100g.protein * f),
    carbs: round1(per100g.carbs * f),
    fat: round1(per100g.fat * f),
  };
}
