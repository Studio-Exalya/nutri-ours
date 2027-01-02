import {
  ActivityEntry,
  AppBackupData,
  DiaryLayout,
  FastingState,
  FoodItem,
  LogEntry,
  Recipe,
  UserObjectives,
  WeightEntry,
  WeightGoal,
  WorkoutProgram,
} from "../types";
import { DEFAULT_FOOD_ITEMS } from "../data/defaultFoods";

const DEFAULT_FOOD_IDS = new Set(DEFAULT_FOOD_ITEMS.map((f) => f.id));

export function isUserAddedFood(food: FoodItem): boolean {
  if (food.source === "custom" || food.source === "api") return true;
  return !DEFAULT_FOOD_IDS.has(food.id);
}

export function getCustomFoodsForBackup(foodItems: FoodItem[]): FoodItem[] {
  return foodItems.filter(isUserAddedFood);
}

export const LOG_SHEET_DEFAULT_TITLE = "logs";

export const LOG_SHEET_HEADER = [
  "Type",
  "Date",
  "Résumé",
  "ID",
  "Maj",
  "Données (JSON)",
];

export interface BackupCounts {
  meals: number;
  weights: number;
  activities: number;
  waterDays: number;
  foods: number;
  customRecipes: number;
  customWorkouts: number;
  settings: number;
  totalRows: number;
}

const MAX_CELL_CHARS = 45000;

export function sanitizeLogSheetName(
  raw: string,
  reservedNames: string[] = []
): string | null {
  const cleaned = raw
    .replace(/[\[\]\*\?:\/\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  if (reservedNames.some((r) => r.toLowerCase() === lower)) {
    return null;
  }
  return cleaned;
}

function safeJson(value: unknown): string | null {
  try {
    const str = JSON.stringify(value);
    if (str.length > MAX_CELL_CHARS) return null;
    return str;
  } catch {
    return null;
  }
}

export function backupToRows(backup: AppBackupData): (string | number)[][] {
  const now = Date.now();
  const rows: (string | number)[][] = [];

  const push = (
    type: string,
    date: string,
    summary: string,
    id: string,
    payload: unknown
  ) => {
    const json = safeJson(payload);
    if (!json) return;
    rows.push([type, date, summary, id, now, json]);
  };

  push(
    "objectif",
    "",
    `${backup.objectives.calories} kcal · ${backup.objectives.protein} g P`,
    "objectives",
    backup.objectives
  );
  push(
    "objectif_poids",
    backup.weightGoal.startDateKey || "",
    `${backup.weightGoal.startWeight} → ${backup.weightGoal.targetWeight} kg`,
    "weight_goal",
    backup.weightGoal
  );
  push(
    "jeune",
    "",
    `Protocole ${backup.fasting.protocolHours}:${24 - backup.fasting.protocolHours} (${backup.fasting.completedCount} terminé(s))`,
    "fasting",
    backup.fasting
  );
  push("regime_actif", "", backup.activeDietId, "active_diet", backup.activeDietId);
  push(
    "favoris",
    "",
    `${backup.favoriteRecipeIds.length} recette(s) favorite(s)`,
    "favorite_recipes",
    backup.favoriteRecipeIds
  );
  push(
    "disposition_journal",
    "",
    `${backup.diaryLayout.main.length + backup.diaryLayout.side.length} panneau(x) affiché(s)`,
    "diary_layout",
    backup.diaryLayout
  );

  const customFoods = getCustomFoodsForBackup(backup.foodItems);
  for (const food of customFoods) {
    push(
      "aliment",
      "",
      `${food.name} (${Math.round(food.caloriesPer100g)} kcal/100g)`,
      food.id,
      food
    );
  }

  for (const recipe of backup.customRecipes || []) {
    let kcal = 0;
    let protein = 0;
    for (const ing of recipe.ingredients || []) {
      const f = (Number(ing.grams) || 0) / 100;
      kcal += (Number(ing.caloriesPer100g) || 0) * f;
      protein += (Number(ing.proteinPer100g) || 0) * f;
    }
    push(
      "recette",
      "",
      `${recipe.title} (${Math.round(kcal)} kcal · ${Math.round(protein)} g P)`,
      recipe.id,
      recipe
    );
  }

  for (const workout of backup.customWorkouts || []) {
    push(
      "programme_exercice",
      "",
      `${workout.title} (${workout.durationMin} min · ${workout.exercises.length} ex.)`,
      workout.id,
      workout
    );
  }

  const sortedLogs = [...backup.logEntries].sort((a, b) =>
    a.dateKey === b.dateKey ? a.timestamp - b.timestamp : a.dateKey.localeCompare(b.dateKey)
  );
  for (const entry of sortedLogs) {
    const recipePrefix = entry.recipeName ? `[${entry.recipeName}] ` : "";
    push(
      "repas",
      entry.dateKey,
      `${recipePrefix}${entry.foodName} — ${Math.round(entry.weightGrams)} g (${Math.round(entry.calories)} kcal)`,
      entry.id,
      entry
    );
  }

  const sortedWeights = [...backup.weightEntries].sort((a, b) =>
    a.dateKey === b.dateKey ? a.timestamp - b.timestamp : a.dateKey.localeCompare(b.dateKey)
  );
  for (const w of sortedWeights) {
    push(
      "poids",
      w.dateKey,
      `${w.weight.toFixed(1)} kg${w.note ? ` · ${w.note}` : ""}`,
      w.id,
      w
    );
  }

  const sortedActs = [...backup.activities].sort((a, b) =>
    a.dateKey === b.dateKey ? a.timestamp - b.timestamp : a.dateKey.localeCompare(b.dateKey)
  );
  for (const a of sortedActs) {
    push(
      "activite",
      a.dateKey,
      `${a.name} · ${a.durationMin} min (${Math.round(a.caloriesBurned)} kcal)`,
      a.id,
      a
    );
  }

  const waterEntries = Object.entries(backup.waterLogs).sort(([a], [b]) =>
    a.localeCompare(b)
  );
  for (const [dateKey, waterMl] of waterEntries) {
    if (!Number.isFinite(waterMl) || waterMl <= 0) continue;
    push("eau", dateKey, `${waterMl} ml`, `water-${dateKey}`, {
      dateKey,
      waterMl,
    });
  }

  return rows;
}

export function rowsToBackup(rows: string[][]): {
  data: Partial<AppBackupData>;
  counts: BackupCounts;
  totalRows: number;
} {
  const emptyCounts: BackupCounts = {
    meals: 0,
    weights: 0,
    activities: 0,
    waterDays: 0,
    foods: 0,
    customRecipes: 0,
    customWorkouts: 0,
    settings: 0,
    totalRows: 0,
  };
  if (rows.length === 0) {
    return { data: {}, counts: emptyCounts, totalRows: 0 };
  }

  const firstCell = (rows[0]?.[0] || "").trim().toLowerCase();
  const hasHeader = firstCell === "type";
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const foodItems: FoodItem[] = [];
  const customRecipes: Recipe[] = [];
  const customWorkouts: WorkoutProgram[] = [];
  const logEntries: LogEntry[] = [];
  const weightEntries: WeightEntry[] = [];
  const activities: ActivityEntry[] = [];
  const waterLogs: Record<string, number> = {};
  let objectives: UserObjectives | undefined;
  let weightGoal: WeightGoal | undefined;
  let fasting: FastingState | undefined;
  let activeDietId: string | undefined;
  let favoriteRecipeIds: string[] | undefined;
  let diaryLayout: DiaryLayout | undefined;
  let settings = 0;

  for (const row of dataRows) {
    const type = (row[0] || "").trim().toLowerCase();
    const rawJson = (row[5] || "").trim();
    if (!type || !rawJson) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      continue;
    }

    switch (type) {
      case "objectif":
        if (parsed && typeof parsed === "object") {
          objectives = parsed as UserObjectives;
          settings += 1;
        }
        break;
      case "objectif_poids":
        if (parsed && typeof parsed === "object") {
          weightGoal = parsed as WeightGoal;
          settings += 1;
        }
        break;
      case "jeune":
        if (parsed && typeof parsed === "object") {
          fasting = parsed as FastingState;
          settings += 1;
        }
        break;
      case "regime_actif":
        if (typeof parsed === "string" && parsed.trim()) {
          activeDietId = parsed;
          settings += 1;
        }
        break;
      case "favoris":
        if (Array.isArray(parsed)) {
          favoriteRecipeIds = parsed.filter((x): x is string => typeof x === "string");
          settings += 1;
        }
        break;
      case "disposition_journal":
        if (parsed && typeof parsed === "object") {
          diaryLayout = parsed as DiaryLayout;
          settings += 1;
        }
        break;
      case "aliment":
        if (parsed && typeof parsed === "object" && "name" in parsed) {
          const item = parsed as FoodItem;
          if (isUserAddedFood(item)) {
            foodItems.push(item);
          }
        }
        break;
      case "recette":
        if (
          parsed &&
          typeof parsed === "object" &&
          "title" in parsed &&
          "ingredients" in parsed
        ) {
          customRecipes.push(parsed as Recipe);
        }
        break;
      case "programme_exercice":
        if (
          parsed &&
          typeof parsed === "object" &&
          "title" in parsed &&
          "exercises" in parsed
        ) {
          customWorkouts.push(parsed as WorkoutProgram);
        }
        break;
      case "repas":
        if (parsed && typeof parsed === "object" && "dateKey" in parsed) {
          logEntries.push(parsed as LogEntry);
        }
        break;
      case "poids":
        if (parsed && typeof parsed === "object" && "weight" in parsed) {
          weightEntries.push(parsed as WeightEntry);
        }
        break;
      case "activite":
        if (parsed && typeof parsed === "object" && "name" in parsed) {
          activities.push(parsed as ActivityEntry);
        }
        break;
      case "eau":
        if (parsed && typeof parsed === "object") {
          const w = parsed as { dateKey?: string; waterMl?: number };
          if (w.dateKey && Number.isFinite(Number(w.waterMl))) {
            waterLogs[w.dateKey] = Number(w.waterMl);
          }
        }
        break;
      default:
        break;
    }
  }

  const data: Partial<AppBackupData> = {};
  if (foodItems.length > 0) data.foodItems = foodItems;
  if (customRecipes.length > 0) data.customRecipes = customRecipes;
  if (customWorkouts.length > 0) data.customWorkouts = customWorkouts;
  if (logEntries.length > 0) data.logEntries = logEntries;
  if (weightEntries.length > 0) data.weightEntries = weightEntries;
  if (activities.length > 0) data.activities = activities;
  if (Object.keys(waterLogs).length > 0) data.waterLogs = waterLogs;
  if (objectives) data.objectives = objectives;
  if (weightGoal) data.weightGoal = weightGoal;
  if (fasting) data.fasting = fasting;
  if (activeDietId) data.activeDietId = activeDietId;
  if (favoriteRecipeIds) data.favoriteRecipeIds = favoriteRecipeIds;
  if (diaryLayout) data.diaryLayout = diaryLayout;

  const waterDays = Object.keys(waterLogs).length;
  const totalRows =
    logEntries.length +
    weightEntries.length +
    activities.length +
    waterDays +
    foodItems.length +
    customRecipes.length +
    customWorkouts.length +
    settings;

  return {
    data,
    counts: {
      meals: logEntries.length,
      weights: weightEntries.length,
      activities: activities.length,
      waterDays,
      foods: foodItems.length,
      customRecipes: customRecipes.length,
      customWorkouts: customWorkouts.length,
      settings,
      totalRows,
    },
    totalRows,
  };
}

export function formatBackupSummary(counts: BackupCounts): string {
  const parts: string[] = [];
  if (counts.meals > 0) parts.push(`${counts.meals} repas`);
  if (counts.weights > 0) parts.push(`${counts.weights} pesée${counts.weights > 1 ? "s" : ""}`);
  if (counts.activities > 0) parts.push(`${counts.activities} activité${counts.activities > 1 ? "s" : ""}`);
  if (counts.waterDays > 0) parts.push(`${counts.waterDays} j. d’eau`);
  if (counts.foods > 0) {
    parts.push(
      `${counts.foods} aliment${counts.foods > 1 ? "s" : ""} perso.`
    );
  }
  if (counts.customRecipes > 0) {
    parts.push(`${counts.customRecipes} recette${counts.customRecipes > 1 ? "s" : ""}`);
  }
  if (counts.customWorkouts > 0) {
    parts.push(`${counts.customWorkouts} programme${counts.customWorkouts > 1 ? "s" : ""}`);
  }
  if (parts.length === 0 && counts.settings > 0) {
    parts.push(`${counts.settings} réglage${counts.settings > 1 ? "s" : ""}`);
  }
  return parts.join(" · ");
}
