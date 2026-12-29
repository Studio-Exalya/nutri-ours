import { FoodItem } from "../types";

interface OpenFoodFactsNutriments {
  "energy-kcal_100g"?: number;
  energy_100g?: number;
  fat_100g?: number;
  sugars_100g?: number;
  proteins_100g?: number;
  carbohydrates_100g?: number;
  fiber_100g?: number;
}

interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  product_name_fr?: string;
  product_name_en?: string;
  brands?: string;
  nutriments?: OpenFoodFactsNutriments;
  nutriscore_grade?: string;
  serving_quantity?: number;
}

const FIELDS =
  "code,product_name,product_name_fr,product_name_en,brands,nutriments,nutriscore_grade,serving_quantity";

function round1(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.round(value * 10) / 10;
}

function normalizeProduct(product: OpenFoodFactsProduct): FoodItem | null {
  const rawName = (
    product.product_name_fr ||
    product.product_name ||
    product.product_name_en ||
    ""
  ).trim();
  if (!rawName || !product.nutriments) return null;

  const n = product.nutriments;
  const fat = round1(n.fat_100g);
  const sugar = round1(n.sugars_100g);
  const protein = round1(n.proteins_100g);
  const carbs = round1(n.carbohydrates_100g);
  const fiber = round1(n.fiber_100g);

  let kcal = typeof n["energy-kcal_100g"] === "number" ? n["energy-kcal_100g"] : 0;
  if (!kcal && typeof n.energy_100g === "number" && n.energy_100g > 0) {
    kcal = n.energy_100g / 4.184;
  }
  if (!kcal && (protein > 0 || carbs > 0 || fat > 0)) {
    kcal = protein * 4 + carbs * 4 + fat * 9;
  }
  const caloriesPer100g = Math.max(0, Math.round(kcal));

  if (caloriesPer100g === 0 && protein === 0 && fat === 0 && carbs === 0 && sugar === 0) {
    return null;
  }

  const brand = product.brands?.split(",")[0]?.trim() || undefined;
  const code = product.code || `${rawName}-${caloriesPer100g}`;
  const validGrades = ["a", "b", "c", "d", "e"];
  const nutriScore =
    product.nutriscore_grade && validGrades.includes(product.nutriscore_grade.toLowerCase())
      ? product.nutriscore_grade.toUpperCase()
      : undefined;

  return {
    id: `off-${code}`,
    barcode: product.code || undefined,
    name: rawName,
    brand,
    caloriesPer100g,
    proteinPer100g: protein,
    fatPer100g: fat,
    sugarPer100g: sugar,
    carbsPer100g: carbs,
    fiberPer100g: fiber,
    nutriScore,
    servingGrams:
      typeof product.serving_quantity === "number" && product.serving_quantity > 0
        ? Math.round(product.serving_quantity)
        : 100,
    source: "api",
  };
}

export async function searchOpenFoodFacts(
  query: string,
  signal?: AbortSignal
): Promise<FoodItem[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    search_terms: trimmed,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: "24",
    fields: FIELDS,
  });

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 9000);
  const combinedSignal = signal
    ? (AbortSignal as unknown as { any?: (signals: AbortSignal[]) => AbortSignal }).any
      ? (AbortSignal as unknown as { any?: (signals: AbortSignal[]) => AbortSignal }).any([
          signal,
          controller.signal,
        ])
      : controller.signal
    : controller.signal;

  try {
    const res = await fetch(`https://fr.openfoodfacts.org/cgi/search.pl?${params.toString()}`, {
      signal: combinedSignal,
    });
    if (!res.ok) {
      throw new Error(`Open Food Facts a renvoyé le statut ${res.status}`);
    }
    const data = await res.json();
    const products: OpenFoodFactsProduct[] = Array.isArray(data?.products) ? data.products : [];
    const seen = new Set<string>();
    const results: FoodItem[] = [];

    for (const p of products) {
      const item = normalizeProduct(p);
      if (!item) continue;
      const dedupeKey = `${item.name.toLowerCase()}|${item.brand?.toLowerCase() ?? ""}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      results.push(item);
    }
    return results;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function lookupBarcodeOpenFoodFacts(barcode: string): Promise<FoodItem | null> {
  const clean = barcode.replace(/\D/g, "");
  if (clean.length < 8) {
    throw new Error("Saisissez un code-barres valide (8 à 14 chiffres).");
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(
      `https://fr.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json?fields=${FIELDS}`,
      { signal: controller.signal }
    );
    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error(`Open Food Facts a renvoyé le statut ${res.status}`);
    }
    const data = await res.json();
    if (data?.status !== 1 || !data?.product) {
      return null;
    }
    return normalizeProduct(data.product);
  } finally {
    window.clearTimeout(timeoutId);
  }
}
