export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";

export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  category?: string;
  fatPer100g: number;
  sugarPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fiberPer100g?: number;
  caloriesPer100g: number;
  nutriScore?: string;
  servingGrams?: number;
  source?: "local" | "custom" | "api";
}

export interface LogEntry {
  id: string;
  dateKey: string; // yyyy-MM-dd
  mealType: MealType;
  foodId: string;
  foodName: string;
  brand?: string;
  weightGrams: number;
  timestamp: number;
  fat: number;
  sugar: number;
  protein: number;
  carbs: number;
  calories: number;
  recipeGroupId?: string;
  recipeId?: string;
  recipeName?: string;
  recipeServings?: number;
}

export interface LoggedRecipeGroup {
  recipeGroupId: string;
  recipeId?: string;
  recipeName: string;
  mealType: MealType;
  dateKey: string;
  entries: LogEntry[];
}

export interface WeightEntry {
  id: string;
  weight: number;
  dateKey: string; // yyyy-MM-dd
  timestamp: number;
  note?: string;
}

export interface ActivityEntry {
  id: string;
  dateKey: string; // yyyy-MM-dd
  name: string;
  durationMin: number;
  caloriesBurned: number;
  timestamp: number;
}

export interface FastingState {
  protocolHours: number; // e.g., 16 for 16:8
  isFasting: boolean;
  startTime: number | null; // epoch ms
  completedCount: number;
}

export interface UserObjectives {
  calories: number;
  protein: number;
  fat: number;
  sugar: number;
  carbs: number;
  waterMl: number;
}

export interface WeightGoal {
  startWeight: number;
  targetWeight: number;
  startDateKey: string; // yyyy-MM-dd
  durationWeeks: number; // 26 weeks ≈ 6 months
  estimatedTdee: number;
}

export interface DailyTotals {
  fat: number;
  sugar: number;
  protein: number;
  carbs: number;
  calories: number;
}

export interface DietMealItem {
  name: string;
  grams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  sugarPer100g: number;
  carbsPer100g: number;
}

export interface DietPlan {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  image: string;
  bestFor: string;
  fastingHours: number | null;
  eatingWindow?: string;
  objectives: UserObjectives;
  rulesFavor: string[];
  rulesAvoid: string[];
  sampleDay: Record<MealType, DietMealItem[]>;
}

export type RecipeCategory = "rupture" | "plat" | "collation";

export interface Recipe {
  id: string;
  title: string;
  category: RecipeCategory;
  defaultMeal: MealType;
  prepMinutes: number;
  image?: string;
  summary: string;
  fastingTip: string;
  ingredients: DietMealItem[];
  steps: string[];
}

export type ShoppingCategory =
  | "Fruits & Légumes"
  | "Protéines & Viandes"
  | "Poissons & Fruits de mer"
  | "Œufs & Produits laitiers"
  | "Épicerie & Féculents"
  | "Noix, Graines & Whey"
  | "Autres";

export interface ShoppingItem {
  id: string;
  name: string;
  quantityGrams: number;
  unitLabel?: string; // e.g., "g", "ml", "pièce(s)"
  category: ShoppingCategory;
  checked: boolean;
  source?: string; // e.g., recipe title or "Manuel"
  updatedAt: number;
}

export interface GoogleSheetConfig {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheetName: string;
  planningSheetName?: string;
  logSheetName?: string;
  logLastSyncedAt?: number | null;
  lastSyncedAt: number | null;
}

export type DiaryPanelId =
  | "energy"
  | "meals"
  | "goal"
  | "fasting"
  | "water"
  | "activity";

export interface DiaryLayout {
  main: DiaryPanelId[];
  side: DiaryPanelId[];
  hiddenMeals?: MealType[];
}

export interface PlannedMeal {
  id: string;
  dateKey: string; // yyyy-MM-dd
  mealType: MealType;
  recipeId?: string;
  title: string;
  calories: number;
  protein: number;
  fat: number;
  sugar: number;
  carbs: number;
  servings: number;
  disabled?: boolean;
  updatedAt?: number;
}

export type WorkoutGoal =
  | "weight_loss"
  | "muscle_gain"
  | "maintenance"
  | "light_activity";

export type WorkoutLevel = "debutant" | "intermediaire" | "avance";

export interface WorkoutExercise {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
  videoUrl?: string;
}

export interface WorkoutProgram {
  id: string;
  title: string;
  goal: WorkoutGoal;
  level: WorkoutLevel;
  equipment: string;
  durationMin: number;
  frequencyPerWeek: number;
  estimatedCalories: number;
  summary: string;
  warmup: string;
  cooldown: string;
  exercises: WorkoutExercise[];
  sources?: string[];
  isCustom?: boolean;
}

export interface AppBackupData {
  foodItems: FoodItem[];
  logEntries: LogEntry[];
  weightEntries: WeightEntry[];
  activities: ActivityEntry[];
  waterLogs: Record<string, number>;
  fasting: FastingState;
  objectives: UserObjectives;
  weightGoal: WeightGoal;
  activeDietId: string;
  favoriteRecipeIds: string[];
  diaryLayout: DiaryLayout;
  customRecipes?: Recipe[];
  customWorkouts?: WorkoutProgram[];
}
