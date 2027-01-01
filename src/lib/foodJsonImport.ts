import { FoodItem } from "../types";

export const FOOD_CATEGORIES = [
  "Protéines",
  "Laitiers",
  "Céréales",
  "Légumineuses",
  "Légumes",
  "Fruits",
  "Lipides",
  "Noix",
  "Extras",
  "Personnalisé",
] as const;

export const SAMPLE_FOOD_JSON = `[
  {
    "name": "Skyr nature 0 % (pot)",
    "brand": "Exemple",
    "category": "Laitiers",
    "caloriesPer100g": 63,
    "proteinPer100g": 11,
    "fatPer100g": 0.2,
    "sugarPer100g": 4,
    "carbsPer100g": 4,
    "fiberPer100g": 0,
    "servingGrams": 150
  },
  {
    "name": "Pain complet au levain",
    "category": "Céréales",
    "caloriesPer100g": 247,
    "proteinPer100g": 9,
    "fatPer100g": 2.4,
    "sugarPer100g": 2.1,
    "carbsPer100g": 45,
    "fiberPer100g": 6.5,
    "servingGrams": 60
  }
]`;

export function buildGeminiFoodPrompt(desiredFoods?: string): string {
  const foodsSection = desiredFoods?.trim()
    ? desiredFoods.trim()
    : "[ÉCRIS ICI LE OU LES ALIMENTS À AJOUTER]";

  return `Tu es un assistant nutritionniste. Prépare un JSON valide pour importer les aliments suivants dans mon application de suivi nutritionnel.

Règles strictes :
- Réponds UNIQUEMENT avec du JSON valide (un tableau JSON [...] même s'il n'y a qu'un seul aliment), sans texte avant ni après.
- Toutes les valeurs nutritionnelles doivent être pour 100 g (ou 100 ml pour un liquide), en nombres avec un point décimal (jamais de virgule, jamais d'unité "g" ou "kcal").
- N'invente pas de code-barres si tu ne le connais pas avec certitude.
- "category" doit être EXACTEMENT l'une de ces valeurs : "Protéines", "Laitiers", "Céréales", "Légumineuses", "Légumes", "Fruits", "Lipides", "Noix", "Extras", "Personnalisé".
- Base-toi sur des valeurs réalistes (tables CIQUAL / moyennes usuelles).

Format attendu pour chaque objet :
{
  "name": "Nom clair en français",
  "brand": "Marque (optionnel, omets si générique)",
  "category": "Protéines",
  "caloriesPer100g": 165,
  "proteinPer100g": 31,
  "fatPer100g": 3.6,
  "sugarPer100g": 0,
  "carbsPer100g": 0,
  "fiberPer100g": 0,
  "servingGrams": 150,
  "nutriScore": "A"
}
(Les champs "brand", "fiberPer100g", "servingGrams", "nutriScore" et "barcode" sont optionnels.)

Aliments à préparer :
${foodsSection}`;
}

export interface ParsedFoodCandidate {
  key: string;
  food: FoodItem;
  duplicateReason?: "library" | "batch";
}

export interface ParseFoodsJsonResult {
  items: ParsedFoodCandidate[];
  errors: string[];
  fatalError?: string;
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  return trimmed;
}

function parseNumberField(value: unknown, fallback?: number): number | null {
  if (value === undefined || value === null || value === "") {
    return fallback !== undefined ? fallback : null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const cleaned = value.trim().replace(",", ".").replace(/[^\d.-]/g, "");
    if (!cleaned) return fallback !== undefined ? fallback : null;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function roundOne(val: number): number {
  return Math.round(val * 10) / 10;
}

function resolveCategory(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) return "Personnalisé";
  const norm = normalizeText(raw);
  const exact = FOOD_CATEGORIES.find((c) => normalizeText(c) === norm);
  if (exact) return exact;

  // Tolérance légère pour les variantes courantes
  if (norm.includes("viande") || norm.includes("poisson") || norm.includes("prot")) {
    return "Protéines";
  }
  if (norm.includes("lait") || norm.includes("yaourt") || norm.includes("fromage")) {
    return "Laitiers";
  }
  if (norm.includes("cereal") || norm.includes("feculent") || norm.includes("pain") || norm.includes("pate")) {
    return "Céréales";
  }
  if (norm.includes("legumineuse") || norm.includes("lentille") || norm.includes("pois chiche")) {
    return "Légumineuses";
  }
  if (norm.includes("legume")) return "Légumes";
  if (norm.includes("fruit")) return "Fruits";
  if (norm.includes("huile") || norm.includes("lipide") || norm.includes("beurre") || norm.includes("gras")) {
    return "Lipides";
  }
  if (norm.includes("noix") || norm.includes("graine") || norm.includes("oleagineux")) {
    return "Noix";
  }
  if (norm.includes("extra") || norm.includes("condiment") || norm.includes("sauce") || norm.includes("sucre")) {
    return "Extras";
  }
  return "Personnalisé";
}

function extractEntries(parsed: unknown): unknown[] | null {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.foods)) return obj.foods;
    if (Array.isArray(obj.aliments)) return obj.aliments;
    if (Array.isArray(obj.items)) return obj.items;
    return [obj];
  }
  return null;
}

export function parseFoodsFromJson(
  raw: string,
  existingFoods: FoodItem[]
): ParseFoodsJsonResult {
  const cleaned = stripMarkdownFences(raw);
  if (!cleaned) {
    return { items: [], errors: [] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Syntaxe JSON invalide.";
    return {
      items: [],
      errors: [],
      fatalError: `JSON invalide : ${msg}. Vérifiez les virgules, accolades et guillemets.`,
    };
  }

  const entries = extractEntries(parsed);
  if (!entries) {
    return {
      items: [],
      errors: [],
      fatalError:
        "Le JSON doit être un objet { ... } (un aliment) ou un tableau [ { ... } ] (plusieurs aliments).",
    };
  }

  if (entries.length === 0) {
    return {
      items: [],
      errors: [],
      fatalError: "Le tableau JSON est vide.",
    };
  }

  const existingNames = new Set(existingFoods.map((f) => normalizeText(f.name)));
  const seenInBatch = new Set<string>();
  const items: ParsedFoodCandidate[] = [];
  const errors: string[] = [];

  entries.forEach((entry, index) => {
    const label = `Aliment #${index + 1}`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${label} : doit être un objet JSON.`);
      return;
    }

    const obj = entry as Record<string, unknown>;
    const rawName = obj.name ?? obj.nom;
    const name = typeof rawName === "string" ? rawName.trim() : "";
    if (!name) {
      errors.push(`${label} : champ "name" manquant ou vide.`);
      return;
    }

    const protein = parseNumberField(obj.proteinPer100g ?? obj.proteines ?? obj.protein, 0);
    const fat = parseNumberField(obj.fatPer100g ?? obj.lipides ?? obj.fat, 0);
    const sugar = parseNumberField(obj.sugarPer100g ?? obj.sucres ?? obj.sugar, 0);
    const carbs = parseNumberField(obj.carbsPer100g ?? obj.glucides ?? obj.carbs, 0);
    const fiber = parseNumberField(obj.fiberPer100g ?? obj.fibres ?? obj.fiber);
    const servingGrams = parseNumberField(
      obj.servingGrams ?? obj.portionGrams ?? obj.portion,
      100
    );

    if (protein === null || protein < 0) {
      errors.push(`${label} (« ${name} ») : protéines invalides.`);
      return;
    }
    if (fat === null || fat < 0) {
      errors.push(`${label} (« ${name} ») : lipides invalides.`);
      return;
    }
    if (sugar === null || sugar < 0) {
      errors.push(`${label} (« ${name} ») : sucres invalides.`);
      return;
    }
    if (carbs === null || carbs < 0) {
      errors.push(`${label} (« ${name} ») : glucides invalides.`);
      return;
    }
    if (fiber !== null && fiber < 0) {
      errors.push(`${label} (« ${name} ») : fibres invalides.`);
      return;
    }
    if (servingGrams === null || servingGrams <= 0) {
      errors.push(`${label} (« ${name} ») : portion (servingGrams) invalide.`);
      return;
    }

    const rawCalories = parseNumberField(
      obj.caloriesPer100g ?? obj.calories ?? obj.kcal
    );
    const calories =
      rawCalories !== null && rawCalories >= 0
        ? Math.round(rawCalories)
        : Math.round(protein * 4 + carbs * 4 + fat * 9);

    const rawBrand = obj.brand ?? obj.marque;
    const brand =
      typeof rawBrand === "string" && rawBrand.trim() ? rawBrand.trim() : undefined;

    const rawBarcode = obj.barcode ?? obj.codeBarres;
    const barcode =
      typeof rawBarcode === "string" && rawBarcode.trim()
        ? rawBarcode.trim()
        : typeof rawBarcode === "number"
          ? String(rawBarcode)
          : undefined;

    const rawNutriScore = obj.nutriScore ?? obj.nutriscore;
    const nutriScore =
      typeof rawNutriScore === "string" && /^[a-eA-E]$/.test(rawNutriScore.trim())
        ? rawNutriScore.trim().toUpperCase()
        : undefined;

    const normName = normalizeText(name);
    let duplicateReason: "library" | "batch" | undefined;
    if (existingNames.has(normName)) {
      duplicateReason = "library";
    } else if (seenInBatch.has(normName)) {
      duplicateReason = "batch";
    }
    seenInBatch.add(normName);

    const food: FoodItem = {
      id: `custom-${crypto.randomUUID()}`,
      name,
      brand,
      barcode,
      category: resolveCategory(obj.category ?? obj.categorie),
      caloriesPer100g: calories,
      proteinPer100g: roundOne(protein),
      fatPer100g: roundOne(fat),
      sugarPer100g: roundOne(sugar),
      carbsPer100g: roundOne(carbs),
      ...(fiber !== null ? { fiberPer100g: roundOne(fiber) } : {}),
      servingGrams: Math.max(1, Math.round(servingGrams)),
      ...(nutriScore ? { nutriScore } : {}),
      source: "custom",
    };

    items.push({
      key: `${index}-${normName}`,
      food,
      duplicateReason,
    });
  });

  return { items, errors };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback ci-dessous
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
