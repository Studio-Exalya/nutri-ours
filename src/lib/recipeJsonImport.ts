import { DietMealItem, MealType, Recipe, RecipeCategory } from "../types";

export const SAMPLE_RECIPE_JSON = `[
  {
    "title": "Bol poulet grillé, quinoa & légumes verts",
    "category": "plat",
    "defaultMeal": "lunch",
    "prepMinutes": 20,
    "summary": "Un bol complet riche en protéines et fibres, idéal pour un déjeuner rassasiant.",
    "fastingTip": "Parfait pour une rupture de jeûne en douceur ou un déjeuner post-séance.",
    "ingredients": [
      {
        "name": "Blanc de poulet (cuit)",
        "grams": 160,
        "caloriesPer100g": 165,
        "proteinPer100g": 31,
        "fatPer100g": 3.6,
        "sugarPer100g": 0,
        "carbsPer100g": 0
      },
      {
        "name": "Quinoa (cuit)",
        "grams": 150,
        "caloriesPer100g": 120,
        "proteinPer100g": 4.4,
        "fatPer100g": 1.9,
        "sugarPer100g": 0.9,
        "carbsPer100g": 21.3
      },
      {
        "name": "Brocoli vapeur",
        "grams": 150,
        "caloriesPer100g": 35,
        "proteinPer100g": 2.4,
        "fatPer100g": 0.4,
        "sugarPer100g": 1.4,
        "carbsPer100g": 7.2
      },
      {
        "name": "Huile d'olive vierge extra",
        "grams": 10,
        "caloriesPer100g": 884,
        "proteinPer100g": 0,
        "fatPer100g": 100,
        "sugarPer100g": 0,
        "carbsPer100g": 0
      }
    ],
    "steps": [
      "Faites cuire le quinoa puis égouttez-le.",
      "Grillez le blanc de poulet émincé à la poêle avec les épices de votre choix.",
      "Faites cuire les fleurettes de brocoli à la vapeur pendant 5 à 7 minutes.",
      "Dressez dans un bol et arrosez d'un filet d'huile d'olive avant de servir."
    ]
  }
]`;

export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s,;"'<>]+/gi);
  if (!matches) return [];
  return Array.from(
    new Set(matches.map((u) => u.trim().replace(/[.,;:!?)\]]+$/, "")))
  ).filter(Boolean);
}

export function buildGeminiRecipePrompt(sourceInput?: string): string {
  const trimmed = sourceInput?.trim() || "";
  const urls = extractUrls(trimmed);

  const count = urls.length;
  const sourceBlock =
    count > 0
      ? urls.map((u, idx) => `${idx + 1}. ${u}`).join("\n")
      : trimmed || "[COLLE ICI L'URL DE LA OU DES RECETTES, OU LEUR NOM]";

  const multiRule =
    count > 1
      ? `- OBLIGATOIRE : il y a EXACTEMENT ${count} URLs numérotées ci-dessous. Le tableau JSON final DOIT contenir EXACTEMENT ${count} objets recette (1 objet complet par URL, dans l'ordre 1 à ${count}). Ne t'arrête pas après la première recette et n'en saute aucune.\n- Si une des pages est difficile d'accès, fais tout de même un objet recette pour cette URL (en te basant sur les informations accessibles ou le titre de l'URL) et précise-le brièvement dans "fastingTip".\n`
      : count === 1
        ? `- Consulte et récupère fidèlement la recette à partir de l'URL fournie (ingrédients, quantités, temps de préparation et étapes). Si un ingrédient est exprimé en cuillères, tasses ou pièces, convertis-le en grammes réalistes.\n`
        : `- Si je te fournis plusieurs URLs ou noms de recettes, le tableau JSON final DOIT contenir 1 objet complet pour CHAQUE recette demandée (ne t'arrête jamais à la première).\n- Si je te fournis une URL, consulte la page pour extraire la recette (ingrédients convertis en grammes, quantités, temps et étapes). Si je te donne un nom de recette, propose une version équilibrée.\n`;

  const exampleShape =
    count > 1
      ? `[\n  {\n    "title": "Titre de la recette 1",\n    "category": "plat",\n    "defaultMeal": "lunch",\n    "prepMinutes": 20,\n    "summary": "Courte description en 1 phrase",\n    "fastingTip": "Conseil pratique (jeûne, satiété ou conservation)",\n    "ingredients": [\n      {\n        "name": "Blanc de poulet (cuit)",\n        "grams": 150,\n        "caloriesPer100g": 165,\n        "proteinPer100g": 31,\n        "fatPer100g": 3.6,\n        "sugarPer100g": 0,\n        "carbsPer100g": 0\n      }\n    ],\n    "steps": ["Étape 1 claire.", "Étape 2 claire."]\n  },\n  {\n    "title": "Titre de la recette 2",\n    "...": "Même structure complète pour chacune des ${count} recettes"\n  }\n]`
      : `[\n  {\n    "title": "Nom de la recette",\n    "category": "plat",\n    "defaultMeal": "lunch",\n    "prepMinutes": 20,\n    "summary": "Courte description en 1 phrase",\n    "fastingTip": "Conseil pratique (jeûne, satiété ou conservation)",\n    "ingredients": [\n      {\n        "name": "Blanc de poulet (cuit)",\n        "grams": 150,\n        "caloriesPer100g": 165,\n        "proteinPer100g": 31,\n        "fatPer100g": 3.6,\n        "sugarPer100g": 0,\n        "carbsPer100g": 0\n      }\n    ],\n    "steps": [\n      "Étape 1 claire et concise.",\n      "Étape 2 claire et concise."\n    ]\n  }\n]`;

  return `Tu es un assistant nutritionniste et chef cuisinier. Prépare un UNIQUE tableau JSON valide pour importer TOUTES les recettes ci-dessous dans mon application de suivi nutritionnel.

Règles strictes :
- Réponds UNIQUEMENT avec un seul tableau JSON valide [...], dans un seul bloc, sans texte avant ni après.
${multiRule}- Pour chaque recette, récupère fidèlement les ingrédients, quantités, temps de préparation et étapes. Convertis les cuillères, tasses ou pièces en grammes réalistes.
- Ramène les quantités d'ingrédients à 1 portion individuelle (en grammes, "grams").
- Pour chaque ingrédient, indique les valeurs nutritionnelles réalistes pour 100 g (tables CIQUAL / moyennes usuelles), en nombres avec un point décimal (jamais de virgule ni d'unité "g"/"kcal").
- "category" doit être EXACTEMENT l'une de ces valeurs : "rupture" (rupture de jeûne / petit-déjeuner léger), "plat" (déjeuner / dîner) ou "collation".
- "defaultMeal" doit être EXACTEMENT l'une de ces valeurs : "breakfast", "lunch", "dinner" ou "snacks".
- N'invente pas d'URL d'image. Omets "image" si tu n'as pas d'URL réelle.
- Rédige tout le contenu en français.

Format attendu${count > 1 ? ` (tableau de ${count} recettes)` : ""} :
${exampleShape}

Recette(s) / URL(s) à récupérer${count > 0 ? ` (${count} au total)` : ""} :
${sourceBlock}`;
}

export interface ParsedRecipeCandidate {
  key: string;
  recipe: Recipe;
  duplicateReason?: "library" | "batch";
}

export interface ParseRecipesJsonResult {
  items: ParsedRecipeCandidate[];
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

function resolveRecipeCategory(raw: unknown): RecipeCategory {
  if (typeof raw !== "string" || !raw.trim()) return "plat";
  const norm = normalizeText(raw);
  if (norm === "rupture" || norm.includes("rupture") || norm.includes("jeune") || norm.includes("petit")) {
    return "rupture";
  }
  if (norm === "collation" || norm.includes("snack") || norm.includes("gouter") || norm.includes("dessert")) {
    return "collation";
  }
  return "plat";
}

function resolveMealType(raw: unknown, fallbackCategory: RecipeCategory): MealType {
  if (typeof raw === "string" && raw.trim()) {
    const norm = normalizeText(raw);
    if (norm === "breakfast" || norm.includes("matin") || norm.includes("petit") || norm.includes("rupture")) {
      return "breakfast";
    }
    if (norm === "lunch" || norm.includes("dejeuner") || norm.includes("midi")) {
      return "lunch";
    }
    if (norm === "dinner" || norm.includes("diner") || norm.includes("soir") || norm.includes("souper")) {
      return "dinner";
    }
    if (norm === "snacks" || norm === "snack" || norm.includes("collation") || norm.includes("gouter")) {
      return "snacks";
    }
  }
  if (fallbackCategory === "rupture") return "breakfast";
  if (fallbackCategory === "collation") return "snacks";
  return "lunch";
}

function sanitizeImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function extractEntries(parsed: unknown): unknown[] | null {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.recipes)) return obj.recipes;
    if (Array.isArray(obj.recettes)) return obj.recettes;
    if (Array.isArray(obj.items)) return obj.items;
    return [obj];
  }
  return null;
}

function extractFencedBlocks(raw: string): string[] {
  const blocks: string[] = [];
  const regex = /```(?:json)?\s*([\s\S]*?)\s*```/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    const content = match[1].trim();
    if (content) blocks.push(content);
  }
  return blocks;
}

function parseEntriesLenient(raw: string): {
  entries: unknown[] | null;
  errorMessage?: string;
} {
  const trimmed = raw.trim();
  const blocks = extractFencedBlocks(trimmed);

  // Si l'utilisateur a collé plusieurs blocs ```json ... ``` séparés, on les fusionne
  if (blocks.length > 1) {
    const combined: unknown[] = [];
    for (const block of blocks) {
      try {
        const parsedBlock = JSON.parse(block);
        const extracted = extractEntries(parsedBlock);
        if (extracted) combined.push(...extracted);
      } catch (err) {
        return {
          entries: null,
          errorMessage: err instanceof Error ? err.message : "Syntaxe JSON invalide.",
        };
      }
    }
    return { entries: combined };
  }

  const single = blocks.length === 1 ? blocks[0] : stripMarkdownFences(trimmed);
  try {
    const parsed = JSON.parse(single);
    return { entries: extractEntries(parsed) };
  } catch (err) {
    return {
      entries: null,
      errorMessage: err instanceof Error ? err.message : "Syntaxe JSON invalide.",
    };
  }
}

export function parseRecipesFromJson(
  raw: string,
  existingRecipes: Recipe[]
): ParseRecipesJsonResult {
  if (!raw.trim()) {
    return { items: [], errors: [] };
  }

  const { entries, errorMessage } = parseEntriesLenient(raw);
  if (errorMessage) {
    return {
      items: [],
      errors: [],
      fatalError: `JSON invalide : ${errorMessage}. Vérifiez les virgules, accolades et guillemets.`,
    };
  }

  if (!entries) {
    return {
      items: [],
      errors: [],
      fatalError:
        "Le JSON doit être un objet { ... } (une recette) ou un tableau [ { ... } ] (plusieurs recettes).",
    };
  }

  if (entries.length === 0) {
    return {
      items: [],
      errors: [],
      fatalError: "Le tableau JSON est vide.",
    };
  }

  const existingTitles = new Set(existingRecipes.map((r) => normalizeText(r.title)));
  const seenInBatch = new Set<string>();
  const items: ParsedRecipeCandidate[] = [];
  const errors: string[] = [];

  entries.forEach((entry, index) => {
    const label = `Recette #${index + 1}`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${label} : doit être un objet JSON.`);
      return;
    }

    const obj = entry as Record<string, unknown>;
    const rawTitle = obj.title ?? obj.titre ?? obj.name ?? obj.nom;
    const title = typeof rawTitle === "string" ? rawTitle.trim() : "";
    if (!title) {
      errors.push(`${label} : champ "title" manquant ou vide.`);
      return;
    }

    const rawIngredients = obj.ingredients ?? obj.aliments;
    if (!Array.isArray(rawIngredients) || rawIngredients.length === 0) {
      errors.push(`${label} (« ${title} ») : liste "ingredients" manquante ou vide.`);
      return;
    }

    const ingredients: DietMealItem[] = [];
    let invalidIngredientCount = 0;

    rawIngredients.forEach((ing) => {
      if (!ing || typeof ing !== "object" || Array.isArray(ing)) {
        invalidIngredientCount++;
        return;
      }
      const iObj = ing as Record<string, unknown>;
      const rawName = iObj.name ?? iObj.nom;
      const name = typeof rawName === "string" ? rawName.trim() : "";
      const grams = parseNumberField(iObj.grams ?? iObj.grammes ?? iObj.quantityGrams);

      if (!name || grams === null || grams <= 0) {
        invalidIngredientCount++;
        return;
      }

      const protein = Math.max(0, parseNumberField(iObj.proteinPer100g ?? iObj.proteines ?? iObj.protein, 0) ?? 0);
      const fat = Math.max(0, parseNumberField(iObj.fatPer100g ?? iObj.lipides ?? iObj.fat, 0) ?? 0);
      const sugar = Math.max(0, parseNumberField(iObj.sugarPer100g ?? iObj.sucres ?? iObj.sugar, 0) ?? 0);
      const carbs = Math.max(0, parseNumberField(iObj.carbsPer100g ?? iObj.glucides ?? iObj.carbs, 0) ?? 0);
      const rawCalories = parseNumberField(iObj.caloriesPer100g ?? iObj.calories ?? iObj.kcal);
      const calories =
        rawCalories !== null && rawCalories >= 0
          ? Math.round(rawCalories)
          : Math.round(protein * 4 + carbs * 4 + fat * 9);

      ingredients.push({
        name,
        grams: Math.max(1, Math.round(grams)),
        caloriesPer100g: calories,
        proteinPer100g: roundOne(protein),
        fatPer100g: roundOne(fat),
        sugarPer100g: roundOne(sugar),
        carbsPer100g: roundOne(carbs),
      });
    });

    if (ingredients.length === 0) {
      errors.push(
        `${label} (« ${title} ») : aucun ingrédient valide (chaque ingrédient doit avoir "name" et "grams" > 0).`
      );
      return;
    }

    if (invalidIngredientCount > 0) {
      errors.push(
        `${label} (« ${title} ») : ${invalidIngredientCount} ingrédient${invalidIngredientCount > 1 ? "s" : ""} incomplet${invalidIngredientCount > 1 ? "s" : ""} ignoré${invalidIngredientCount > 1 ? "s" : ""}.`
      );
    }

    const category = resolveRecipeCategory(obj.category ?? obj.categorie);
    const defaultMeal = resolveMealType(obj.defaultMeal ?? obj.repas, category);
    const prepMinutes = Math.max(
      1,
      Math.round(parseNumberField(obj.prepMinutes ?? obj.temps ?? obj.prepTime, 15) ?? 15)
    );

    const rawSummary = obj.summary ?? obj.resume ?? obj.description;
    const summary =
      typeof rawSummary === "string" && rawSummary.trim()
        ? rawSummary.trim()
        : `${ingredients.length} ingrédients · importée en JSON.`;

    const rawTip = obj.fastingTip ?? obj.conseil ?? obj.tip;
    const fastingTip =
      typeof rawTip === "string" && rawTip.trim()
        ? rawTip.trim()
        : "Ajustez les portions selon vos objectifs quotidiens.";

    const rawSteps = obj.steps ?? obj.etapes ?? obj.instructions;
    const steps = Array.isArray(rawSteps)
      ? rawSteps
          .map((s) => (typeof s === "string" ? s.trim() : ""))
          .filter(Boolean)
      : [];

    const image = sanitizeImageUrl(obj.image);

    const normTitle = normalizeText(title);
    let duplicateReason: "library" | "batch" | undefined;
    if (existingTitles.has(normTitle)) {
      duplicateReason = "library";
    } else if (seenInBatch.has(normTitle)) {
      duplicateReason = "batch";
    }
    seenInBatch.add(normTitle);

    const recipe: Recipe = {
      id: `custom-${crypto.randomUUID()}`,
      title,
      category,
      defaultMeal,
      prepMinutes,
      ...(image ? { image } : {}),
      summary,
      fastingTip,
      ingredients,
      steps:
        steps.length > 0
          ? steps
          : ["Préparez et assemblez les ingrédients selon vos préférences."],
    };

    items.push({
      key: `${index}-${normTitle}`,
      recipe,
      duplicateReason,
    });
  });

  return { items, errors };
}
