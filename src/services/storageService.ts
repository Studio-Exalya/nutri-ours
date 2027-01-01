import { format } from "date-fns";
import {
  ActivityEntry,
  DiaryLayout,
  DiaryPanelId,
  FastingState,
  FoodItem,
  GoogleSheetConfig,
  LogEntry,
  MealType,
  PlannedMeal,
  Recipe,
  ShoppingItem,
  UserObjectives,
  WeightEntry,
  WeightGoal,
  WorkoutProgram,
} from "../types";
import { DEFAULT_FOOD_ITEMS } from "../data/defaultFoods";

const STORAGE_KEYS = {
  FOOD_ITEMS: "weightwise_food_items",
  LOG_ENTRIES: "weightwise_log_entries",
  WEIGHT_ENTRIES: "weightwise_weight_entries",
  OBJECTIVES: "weightwise_objectives",
  ACTIVITIES: "weightwise_activities",
  WATER_LOGS: "weightwise_water_logs",
  FASTING: "weightwise_fasting",
  WEIGHT_GOAL: "weightwise_weight_goal",
  ACTIVE_DIET: "weightwise_active_diet",
  FAVORITE_RECIPES: "weightwise_favorite_recipes",
  SHOPPING_LIST: "weightwise_shopping_list",
  GOOGLE_SHEET_CONFIG: "weightwise_google_sheet_config",
  DIARY_LAYOUT: "weightwise_diary_layout",
  MEAL_PLAN: "weightwise_meal_plan",
  CUSTOM_RECIPES: "weightwise_custom_recipes",
  CUSTOM_WORKOUTS: "weightwise_custom_workouts",
};

export const ALL_DIARY_PANELS: DiaryPanelId[] = [
  "energy",
  "meals",
  "goal",
  "fasting",
  "water",
  "activity",
];

export const DEFAULT_DIARY_LAYOUT: DiaryLayout = {
  main: ["energy", "meals"],
  side: ["goal", "fasting", "water", "activity"],
  hiddenMeals: [],
};

export function toDateKey(date: Date | number): string {
  return format(typeof date === "number" ? new Date(date) : date, "yyyy-MM-dd");
}

const DEFAULT_OBJECTIVES: UserObjectives = {
  calories: 1700,
  protein: 155,
  fat: 55,
  sugar: 30,
  carbs: 145,
  waterMl: 2500,
};

function defaultWeightGoal(): WeightGoal {
  return {
    startWeight: 100,
    targetWeight: 80,
    startDateKey: toDateKey(new Date()),
    durationWeeks: 26,
    estimatedTdee: 2550,
  };
}

const DEFAULT_FASTING: FastingState = {
  protocolHours: 16,
  isFasting: false,
  startTime: null,
  completedCount: 0,
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  proteins: "Protéines",
  protein: "Protéines",
  dairy: "Laitiers",
  grains: "Céréales",
  legumes: "Légumineuses",
  vegetables: "Légumes",
  vegetable: "Légumes",
  fruit: "Fruits",
  fruits: "Fruits",
  fats: "Lipides",
  fat: "Lipides",
  nuts: "Noix",
  nut: "Noix",
  extras: "Extras",
  extra: "Extras",
  custom: "Personnalisé",
  "imported via api": "Importé via API",
};

function normalizeCategory(category: string | undefined, source?: FoodItem["source"]): string {
  const trimmed = (category || "").trim();
  if (!trimmed) {
    return source === "api" ? "Importé via API" : "Personnalisé";
  }
  return LEGACY_CATEGORY_MAP[trimmed.toLowerCase()] || trimmed;
}

function mergeFoodItemsWithDefaults(stored: Partial<FoodItem>[]): {
  items: FoodItem[];
  changed: boolean;
} {
  if (stored.length === 0) {
    return { items: [...DEFAULT_FOOD_ITEMS], changed: true };
  }

  const defaultById = new Map(DEFAULT_FOOD_ITEMS.map((d) => [d.id, d]));
  let changed = false;

  const migrated: FoodItem[] = stored.map((item) => {
    const def = item.id ? defaultById.get(item.id) : undefined;
    if (def) {
      if (
        item.name !== def.name ||
        item.category !== def.category ||
        item.caloriesPer100g !== def.caloriesPer100g ||
        item.proteinPer100g !== def.proteinPer100g ||
        item.fatPer100g !== def.fatPer100g ||
        item.carbsPer100g !== def.carbsPer100g ||
        item.source !== def.source
      ) {
        changed = true;
      }
      return def;
    }
    const source = item.source || "custom";
    const category = normalizeCategory(item.category, source);
    if (category !== item.category) {
      changed = true;
    }
    return {
      id: item.id || crypto.randomUUID(),
      name: item.name || "Aliment",
      brand: item.brand,
      barcode: item.barcode,
      category,
      caloriesPer100g: Number(item.caloriesPer100g) || 0,
      proteinPer100g: Number(item.proteinPer100g) || 0,
      fatPer100g: Number(item.fatPer100g) || 0,
      sugarPer100g: Number(item.sugarPer100g) || 0,
      carbsPer100g: Number(item.carbsPer100g ?? 0),
      fiberPer100g: item.fiberPer100g,
      nutriScore: item.nutriScore,
      servingGrams: item.servingGrams || 100,
      source,
    };
  });

  const existingIds = new Set(migrated.map((f) => f.id));
  for (const def of DEFAULT_FOOD_ITEMS) {
    if (!existingIds.has(def.id)) {
      migrated.push(def);
      changed = true;
    }
  }

  return { items: migrated, changed };
}

export const storageService = {
  mergeWithDefaultFoods: (items: Partial<FoodItem>[]): FoodItem[] =>
    mergeFoodItemsWithDefaults(items).items,

  getFoodItems: (): FoodItem[] => {
    const stored = safeParse<Partial<FoodItem>[]>(
      localStorage.getItem(STORAGE_KEYS.FOOD_ITEMS),
      []
    );
    const { items, changed } = mergeFoodItemsWithDefaults(stored);
    if (changed) {
      localStorage.setItem(STORAGE_KEYS.FOOD_ITEMS, JSON.stringify(items));
    }
    return items;
  },

  saveFoodItem: (item: FoodItem): FoodItem[] => {
    const items = storageService.getFoodItems();
    const existsIndex = items.findIndex((i) => i.id === item.id);
    if (existsIndex >= 0) {
      items[existsIndex] = item;
    } else {
      items.unshift(item);
    }
    localStorage.setItem(STORAGE_KEYS.FOOD_ITEMS, JSON.stringify(items));
    return items;
  },

  saveFoodItemsBatch: (newItems: FoodItem[]): FoodItem[] => {
    if (newItems.length === 0) return storageService.getFoodItems();
    const items = storageService.getFoodItems();
    const mapById = new Map<string, number>();
    items.forEach((it, idx) => mapById.set(it.id, idx));

    const toPrepend: FoodItem[] = [];
    for (const item of newItems) {
      const existingIdx = mapById.get(item.id);
      if (existingIdx !== undefined) {
        items[existingIdx] = item;
      } else {
        toPrepend.push(item);
      }
    }
    const next = [...toPrepend, ...items];
    localStorage.setItem(STORAGE_KEYS.FOOD_ITEMS, JSON.stringify(next));
    return next;
  },

  saveFoodItems: (items: FoodItem[]) => {
    localStorage.setItem(STORAGE_KEYS.FOOD_ITEMS, JSON.stringify(items));
  },

  deleteFoodItem: (id: string): FoodItem[] => {
    const items = storageService.getFoodItems().filter((i) => i.id !== id);
    localStorage.setItem(STORAGE_KEYS.FOOD_ITEMS, JSON.stringify(items));
    return items;
  },

  getLogEntries: (): LogEntry[] => {
    const raw = safeParse<Partial<LogEntry>[]>(
      localStorage.getItem(STORAGE_KEYS.LOG_ENTRIES),
      []
    );
    return raw.map((e) => {
      const ts = typeof e.timestamp === "number" ? e.timestamp : Date.now();
      return {
        id: e.id || crypto.randomUUID(),
        dateKey: e.dateKey || toDateKey(ts),
        mealType: (e.mealType as MealType) || "lunch",
        foodId: e.foodId || "custom",
        foodName: e.foodName || "Aliment enregistré",
        brand: e.brand,
        weightGrams: Number(e.weightGrams) || 100,
        timestamp: ts,
        fat: Number(e.fat) || 0,
        sugar: Number(e.sugar) || 0,
        protein: Number(e.protein) || 0,
        carbs: Number(e.carbs) || 0,
        calories: Number(e.calories) || 0,
        recipeGroupId: e.recipeGroupId,
        recipeId: e.recipeId,
        recipeName: e.recipeName,
        recipeServings: e.recipeServings,
      };
    });
  },

  saveLogEntries: (entries: LogEntry[]) => {
    localStorage.setItem(STORAGE_KEYS.LOG_ENTRIES, JSON.stringify(entries));
  },

  getWeightEntries: (): WeightEntry[] => {
    const raw = safeParse<Partial<WeightEntry>[]>(
      localStorage.getItem(STORAGE_KEYS.WEIGHT_ENTRIES),
      []
    );
    if (raw.length === 0) {
      const now = Date.now();
      const seed: WeightEntry[] = [
        {
          id: "seed-start-100",
          weight: 100,
          dateKey: toDateKey(now),
          timestamp: now,
          note: "Poids de départ",
        },
      ];
      localStorage.setItem(STORAGE_KEYS.WEIGHT_ENTRIES, JSON.stringify(seed));
      return seed;
    }
    return raw.map((e) => {
      const ts = typeof e.timestamp === "number" ? e.timestamp : Date.now();
      return {
        id: e.id || crypto.randomUUID(),
        weight: Number(e.weight) || 100,
        dateKey: e.dateKey || toDateKey(ts),
        timestamp: ts,
        note: e.note === "Starting weight" ? "Poids de départ" : e.note,
      };
    });
  },

  saveWeightEntries: (entries: WeightEntry[]) => {
    localStorage.setItem(STORAGE_KEYS.WEIGHT_ENTRIES, JSON.stringify(entries));
  },

  getActivities: (): ActivityEntry[] => {
    return safeParse<ActivityEntry[]>(localStorage.getItem(STORAGE_KEYS.ACTIVITIES), []);
  },

  saveActivities: (entries: ActivityEntry[]) => {
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(entries));
  },

  getWaterLogs: (): Record<string, number> => {
    return safeParse<Record<string, number>>(
      localStorage.getItem(STORAGE_KEYS.WATER_LOGS),
      {}
    );
  },

  saveWaterLogs: (logs: Record<string, number>) => {
    localStorage.setItem(STORAGE_KEYS.WATER_LOGS, JSON.stringify(logs));
  },

  getFastingState: (): FastingState => {
    return {
      ...DEFAULT_FASTING,
      ...safeParse<Partial<FastingState>>(
        localStorage.getItem(STORAGE_KEYS.FASTING),
        {}
      ),
    };
  },

  saveFastingState: (state: FastingState) => {
    localStorage.setItem(STORAGE_KEYS.FASTING, JSON.stringify(state));
  },

  getObjectives: (): UserObjectives => {
    const stored = safeParse<Partial<UserObjectives>>(
      localStorage.getItem(STORAGE_KEYS.OBJECTIVES),
      {}
    );
    return {
      ...DEFAULT_OBJECTIVES,
      ...stored,
    };
  },

  saveObjectives: (objectives: UserObjectives) => {
    localStorage.setItem(STORAGE_KEYS.OBJECTIVES, JSON.stringify(objectives));
  },

  getWeightGoal: (): WeightGoal => {
    const def = defaultWeightGoal();
    const stored = safeParse<Partial<WeightGoal>>(
      localStorage.getItem(STORAGE_KEYS.WEIGHT_GOAL),
      {}
    );
    return {
      ...def,
      ...stored,
    };
  },

  saveWeightGoal: (goal: WeightGoal) => {
    localStorage.setItem(STORAGE_KEYS.WEIGHT_GOAL, JSON.stringify(goal));
  },

  getActiveDietId: (): string => {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_DIET);
    if (!raw || raw === "mediterranean-high-protein") {
      return "if-16-8-high-protein";
    }
    return raw;
  },

  saveActiveDietId: (id: string) => {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_DIET, id);
  },

  getFavoriteRecipes: (): string[] => {
    return safeParse<string[]>(
      localStorage.getItem(STORAGE_KEYS.FAVORITE_RECIPES),
      []
    );
  },

  saveFavoriteRecipes: (ids: string[]) => {
    localStorage.setItem(STORAGE_KEYS.FAVORITE_RECIPES, JSON.stringify(ids));
  },

  getShoppingList: (): ShoppingItem[] => {
    return safeParse<ShoppingItem[]>(
      localStorage.getItem(STORAGE_KEYS.SHOPPING_LIST),
      []
    );
  },

  saveShoppingList: (items: ShoppingItem[]) => {
    localStorage.setItem(STORAGE_KEYS.SHOPPING_LIST, JSON.stringify(items));
  },

  getGoogleSheetConfig: (): GoogleSheetConfig | null => {
    return safeParse<GoogleSheetConfig | null>(
      localStorage.getItem(STORAGE_KEYS.GOOGLE_SHEET_CONFIG),
      null
    );
  },

  saveGoogleSheetConfig: (config: GoogleSheetConfig | null) => {
    if (!config) {
      localStorage.removeItem(STORAGE_KEYS.GOOGLE_SHEET_CONFIG);
      return;
    }
    localStorage.setItem(
      STORAGE_KEYS.GOOGLE_SHEET_CONFIG,
      JSON.stringify(config)
    );
  },

  getDiaryLayout: (): DiaryLayout => {
    const raw = safeParse<Partial<DiaryLayout> | null>(
      localStorage.getItem(STORAGE_KEYS.DIARY_LAYOUT),
      null
    );
    if (!raw || (!Array.isArray(raw.main) && !Array.isArray(raw.side))) {
      return {
        main: [...DEFAULT_DIARY_LAYOUT.main],
        side: [...DEFAULT_DIARY_LAYOUT.side],
        hiddenMeals: [],
      };
    }
    const valid = new Set<string>(ALL_DIARY_PANELS);
    const seen = new Set<DiaryPanelId>();
    const sanitize = (arr: unknown): DiaryPanelId[] => {
      if (!Array.isArray(arr)) return [];
      const out: DiaryPanelId[] = [];
      for (const id of arr) {
        if (typeof id === "string" && valid.has(id) && !seen.has(id as DiaryPanelId)) {
          seen.add(id as DiaryPanelId);
          out.push(id as DiaryPanelId);
        }
      }
      return out;
    };
    const validMeals = new Set<string>(["breakfast", "lunch", "dinner", "snacks"]);
    const seenMeals = new Set<MealType>();
    const hiddenMeals: MealType[] = [];
    if (Array.isArray(raw.hiddenMeals)) {
      for (const m of raw.hiddenMeals) {
        if (typeof m === "string" && validMeals.has(m) && !seenMeals.has(m as MealType)) {
          seenMeals.add(m as MealType);
          hiddenMeals.push(m as MealType);
        }
      }
    }
    return {
      main: sanitize(raw.main),
      side: sanitize(raw.side),
      hiddenMeals,
    };
  },

  saveDiaryLayout: (layout: DiaryLayout) => {
    localStorage.setItem(STORAGE_KEYS.DIARY_LAYOUT, JSON.stringify(layout));
  },

  getMealPlan: (): PlannedMeal[] => {
    const raw = safeParse<PlannedMeal[]>(
      localStorage.getItem(STORAGE_KEYS.MEAL_PLAN),
      []
    );
    return Array.isArray(raw) ? raw : [];
  },

  saveMealPlan: (meals: PlannedMeal[]) => {
    localStorage.setItem(STORAGE_KEYS.MEAL_PLAN, JSON.stringify(meals));
  },

  getCustomRecipes: (): Recipe[] => {
    const raw = safeParse<Recipe[]>(
      localStorage.getItem(STORAGE_KEYS.CUSTOM_RECIPES),
      []
    );
    return Array.isArray(raw) ? raw : [];
  },

  saveCustomRecipes: (recipes: Recipe[]) => {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_RECIPES, JSON.stringify(recipes));
  },

  getCustomWorkouts: (): WorkoutProgram[] => {
    const raw = safeParse<WorkoutProgram[]>(
      localStorage.getItem(STORAGE_KEYS.CUSTOM_WORKOUTS),
      []
    );
    return Array.isArray(raw) ? raw : [];
  },

  saveCustomWorkouts: (workouts: WorkoutProgram[]) => {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_WORKOUTS, JSON.stringify(workouts));
  },
};
