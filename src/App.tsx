import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  Dumbbell,
  FileSpreadsheet,
  Plus,
  Scale,
  ShoppingCart,
  SlidersHorizontal,
  UtensilsCrossed,
} from "lucide-react";
import { subDays } from "date-fns";
import {
  ActivityEntry,
  AppBackupData,
  DietMealItem,
  DietPlan,
  FastingState,
  FoodItem,
  GoogleSheetConfig,
  LogEntry,
  LoggedRecipeGroup,
  MealType,
  PlannedMeal,
  Recipe,
  ShoppingItem,
  UserObjectives,
  WeightEntry,
  WeightGoal,
  WorkoutProgram,
} from "./types";
import { RECIPES } from "./data/recipes";
import { mergeShoppingItems, recipeToShoppingAdditions } from "./lib/shopping";
import {
  DISABLED_SLOT_TITLE,
  disabledSlotId,
  isDisabledSlot,
} from "./lib/planning";
import { storageService, toDateKey } from "./services/storageService";
import { useGoogleSheetsSync } from "./hooks/useGoogleSheetsSync";
import { DiaryView } from "./components/DiaryView";
import { WeeklyPlanView } from "./components/WeeklyPlanView";
import { DietPlansView } from "./components/DietPlansView";
import { WorkoutsView } from "./components/WorkoutsView";
import { FoodsView } from "./components/FoodsView";
import { ShoppingListView } from "./components/ShoppingListView";
import { WeightView } from "./components/WeightView";
import { LogFoodModal } from "./components/LogFoodModal";
import { EditLoggedRecipeModal } from "./components/EditLoggedRecipeModal";
import { CreateRecipeModal } from "./components/CreateRecipeModal";
import { NewFoodModal } from "./components/NewFoodModal";
import { ObjectivesModal } from "./components/ObjectivesModal";
import { GoogleSheetsSyncModal } from "./components/GoogleSheetsSyncModal";
import { BearLogo, BearPawIcon } from "./components/BearLogo";
import { cn } from "./lib/utils";

type TabId = "diary" | "planner" | "diets" | "workouts" | "foods" | "shopping" | "weight";

const NAV_ITEMS: {
  id: TabId;
  label: string;
  mobileLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "diary", label: "Journal", icon: CalendarDays },
  { id: "planner", label: "Planning", mobileLabel: "Planning", icon: CalendarRange },
  { id: "diets", label: "Régimes", icon: BookOpen },
  { id: "workouts", label: "Exercices", mobileLabel: "Sport", icon: Dumbbell },
  { id: "foods", label: "Aliments", icon: UtensilsCrossed },
  { id: "shopping", label: "Courses", icon: ShoppingCart },
  { id: "weight", label: "Poids", icon: Scale },
];

function getDefaultMealTypeByHour(date: Date = new Date()): MealType {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return "breakfast";
  if (hour >= 12 && hour < 16) return "lunch";
  if (hour >= 16 && hour < 19) return "snacks";
  if (hour >= 19 && hour < 23) return "dinner";
  return "snacks";
}

const MEAL_TOAST_LABEL: Record<MealType, string> = {
  breakfast: "au petit-déjeuner",
  lunch: "au déjeuner",
  dinner: "au dîner",
  snacks: "aux collations",
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("diary");
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    toDateKey(new Date())
  );

  const [foodItems, setFoodItems] = useState<FoodItem[]>(() =>
    storageService.getFoodItems()
  );
  const [logEntries, setLogEntries] = useState<LogEntry[]>(() =>
    storageService.getLogEntries()
  );
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>(() =>
    storageService.getWeightEntries()
  );
  const [activities, setActivities] = useState<ActivityEntry[]>(() =>
    storageService.getActivities()
  );
  const [waterLogs, setWaterLogs] = useState<Record<string, number>>(() =>
    storageService.getWaterLogs()
  );
  const [fasting, setFasting] = useState<FastingState>(() =>
    storageService.getFastingState()
  );
  const [objectives, setObjectives] = useState<UserObjectives>(() =>
    storageService.getObjectives()
  );
  const [weightGoal, setWeightGoal] = useState<WeightGoal>(() =>
    storageService.getWeightGoal()
  );
  const [activeDietId, setActiveDietId] = useState<string>(() =>
    storageService.getActiveDietId()
  );
  const [favoriteRecipeIds, setFavoriteRecipeIds] = useState<string[]>(() =>
    storageService.getFavoriteRecipes()
  );
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>(() =>
    storageService.getCustomRecipes()
  );
  const [customWorkouts, setCustomWorkouts] = useState<WorkoutProgram[]>(() =>
    storageService.getCustomWorkouts()
  );
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(() =>
    storageService.getShoppingList()
  );
  const [sheetConfig, setSheetConfig] = useState<GoogleSheetConfig | null>(() =>
    storageService.getGoogleSheetConfig()
  );
  const [plannedMeals, setPlannedMeals] = useState<PlannedMeal[]>(() =>
    storageService.getMealPlan()
  );
  const shoppingItemsRef = useRef<ShoppingItem[]>(shoppingItems);
  shoppingItemsRef.current = shoppingItems;
  const plannedMealsRef = useRef<PlannedMeal[]>(plannedMeals);
  plannedMealsRef.current = plannedMeals;

  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [logModalMealType, setLogModalMealType] = useState<MealType>(() =>
    getDefaultMealTypeByHour()
  );
  const [logModalFood, setLogModalFood] = useState<FoodItem | null>(null);
  const [logModalInitialRecipe, setLogModalInitialRecipe] = useState<Recipe | null>(null);
  const [editingEntry, setEditingEntry] = useState<LogEntry | null>(null);
  const [editingRecipeGroup, setEditingRecipeGroup] =
    useState<LoggedRecipeGroup | null>(null);
  const [isNewFoodModalOpen, setIsNewFoodModalOpen] = useState(false);
  const [isNewRecipeFromLogOpen, setIsNewRecipeFromLogOpen] = useState(false);
  const [pendingRecipeMealType, setPendingRecipeMealType] = useState<MealType>("lunch");
  const [isObjectivesModalOpen, setIsObjectivesModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [diaryLayoutVersion, setDiaryLayoutVersion] = useState(0);

  const backupDataRef = useRef<AppBackupData>({
    foodItems,
    logEntries,
    weightEntries,
    activities,
    waterLogs,
    fasting,
    objectives,
    weightGoal,
    activeDietId,
    favoriteRecipeIds,
    diaryLayout: storageService.getDiaryLayout(),
    customRecipes,
    customWorkouts,
  });
  backupDataRef.current = {
    foodItems,
    logEntries,
    weightEntries,
    activities,
    waterLogs,
    fasting,
    objectives,
    weightGoal,
    activeDietId,
    favoriteRecipeIds,
    diaryLayout: storageService.getDiaryLayout(),
    customRecipes,
    customWorkouts,
  };
  const isInitialBackupMountRef = useRef(true);
  const skipNextBackupRef = useRef(false);

  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const streakDays = useMemo(() => {
    const loggedDates = new Set(logEntries.map((e) => e.dateKey));
    let count = 0;
    const today = new Date();
    const startOffset = loggedDates.has(toDateKey(today)) ? 0 : 1;
    for (let i = startOffset; i < 365; i++) {
      const key = toDateKey(subDays(today, i));
      if (loggedDates.has(key)) {
        count += 1;
      } else {
        break;
      }
    }
    return count;
  }, [logEntries]);

  const latestWeight = useMemo(() => {
    const sorted = [...weightEntries].sort((a, b) => b.timestamp - a.timestamp);
    return sorted[0]?.weight ?? weightGoal.startWeight;
  }, [weightEntries, weightGoal.startWeight]);

  const openAddFood = (mealType?: MealType, food: FoodItem | null = null) => {
    setEditingEntry(null);
    setLogModalInitialRecipe(null);
    setLogModalMealType(mealType ?? getDefaultMealTypeByHour());
    setLogModalFood(food);
    setIsLogModalOpen(true);
  };

  const handleConfirmLog = (food: FoodItem, grams: number, mealType: MealType) => {
    const factor = grams / 100;
    const entry: LogEntry = {
      id: crypto.randomUUID(),
      dateKey: selectedDateKey,
      mealType,
      foodId: food.id,
      foodName: food.name,
      brand: food.brand,
      weightGrams: grams,
      timestamp: Date.now(),
      calories: food.caloriesPer100g * factor,
      protein: food.proteinPer100g * factor,
      fat: food.fatPer100g * factor,
      sugar: food.sugarPer100g * factor,
      carbs: food.carbsPer100g * factor,
    };
    const next = [...logEntries, entry];
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setIsLogModalOpen(false);
    setToast(`${food.name} (${grams} g) ajouté ${MEAL_TOAST_LABEL[mealType]}`);
  };

  const handleUpdateLog = (entryId: string, grams: number, mealType: MealType) => {
    const next = logEntries.map((entry) => {
      if (entry.id !== entryId) return entry;
      const ratio = entry.weightGrams > 0 ? grams / entry.weightGrams : 1;
      return {
        ...entry,
        mealType,
        weightGrams: grams,
        calories: entry.calories * ratio,
        protein: entry.protein * ratio,
        fat: entry.fat * ratio,
        sugar: entry.sugar * ratio,
        carbs: entry.carbs * ratio,
      };
    });
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setIsLogModalOpen(false);
    setEditingEntry(null);
    setToast("Entrée mise à jour");
  };

  const handleDeleteLogEntry = (id: string) => {
    const next = logEntries.filter((e) => e.id !== id);
    setLogEntries(next);
    storageService.saveLogEntries(next);
  };

  const handleAdjustWater = (deltaMl: number) => {
    const current = waterLogs[selectedDateKey] || 0;
    const updated = Math.max(0, current + deltaMl);
    const next = { ...waterLogs, [selectedDateKey]: updated };
    setWaterLogs(next);
    storageService.saveWaterLogs(next);
  };

  const handleAddActivity = (
    name: string,
    durationMin: number,
    caloriesBurned: number
  ) => {
    const entry: ActivityEntry = {
      id: crypto.randomUUID(),
      dateKey: selectedDateKey,
      name,
      durationMin,
      caloriesBurned,
      timestamp: Date.now(),
    };
    const next = [...activities, entry];
    setActivities(next);
    storageService.saveActivities(next);
    setToast(`${name} enregistré (+${caloriesBurned} kcal)`);
  };

  const handleDeleteActivity = (id: string) => {
    const next = activities.filter((a) => a.id !== id);
    setActivities(next);
    storageService.saveActivities(next);
  };

  const handleUpdateFasting = (next: FastingState) => {
    setFasting(next);
    storageService.saveFastingState(next);
  };

  const handleSaveObjectives = (next: UserObjectives) => {
    setObjectives(next);
    storageService.saveObjectives(next);
    setToast("Objectifs quotidiens mis à jour");
  };

  const handleCreateCustomFood = (food: FoodItem) => {
    const next = storageService.saveFoodItem(food);
    setFoodItems(next);
    setToast(`${food.name} ajouté à Mes aliments`);
  };

  const handleSaveFoodToLibrary = (food: FoodItem) => {
    const saved: FoodItem = { ...food, category: food.category || "Importé via API" };
    const next = storageService.saveFoodItem(saved);
    setFoodItems(next);
    setToast(`${food.name} enregistré dans Mes aliments`);
  };

  const handleImportFoods = (foods: FoodItem[]) => {
    const next = storageService.saveFoodItemsBatch(foods);
    setFoodItems(next);
    setToast(
      foods.length === 1
        ? `${foods[0].name} importé dans Mes aliments`
        : `${foods.length} aliments importés dans Mes aliments`
    );
  };

  const handleDeleteFood = (id: string) => {
    const next = storageService.deleteFoodItem(id);
    setFoodItems(next);
    setToast("Aliment supprimé de Mes aliments");
  };

  const handleAddWeight = (weight: number, dateKey: string, note?: string) => {
    const entry: WeightEntry = {
      id: crypto.randomUUID(),
      weight,
      dateKey,
      timestamp: Date.now(),
      note,
    };
    const next = [...weightEntries, entry];
    setWeightEntries(next);
    storageService.saveWeightEntries(next);
    setToast(`Pesée enregistrée : ${weight.toFixed(1)} kg`);
  };

  const handleDeleteWeight = (id: string) => {
    if (weightEntries.length <= 1) return;
    const next = weightEntries.filter((w) => w.id !== id);
    setWeightEntries(next);
    storageService.saveWeightEntries(next);
  };

  const handleUpdateGoal = (next: WeightGoal) => {
    setWeightGoal(next);
    storageService.saveWeightGoal(next);
    setToast("Objectif de poids mis à jour");
  };

  const handleApplyDietPlan = (plan: DietPlan) => {
    setActiveDietId(plan.id);
    storageService.saveActiveDietId(plan.id);
    setObjectives(plan.objectives);
    storageService.saveObjectives(plan.objectives);
    if (plan.fastingHours) {
      const nextFasting = { ...fasting, protocolHours: plan.fastingHours };
      setFasting(nextFasting);
      storageService.saveFastingState(nextFasting);
    }
    setToast(`Objectifs du régime « ${plan.name} » appliqués`);
  };

  const createEntriesFromMeal = (
    plan: DietPlan,
    mealType: MealType
  ): LogEntry[] => {
    return plan.sampleDay[mealType].map((item) => {
      const factor = item.grams / 100;
      return {
        id: crypto.randomUUID(),
        dateKey: selectedDateKey,
        mealType,
        foodId: `plan-${plan.id}-${item.name.toLowerCase().replace(/\s+/g, "-")}`,
        foodName: item.name,
        weightGrams: item.grams,
        timestamp: Date.now(),
        calories: item.caloriesPer100g * factor,
        protein: item.proteinPer100g * factor,
        fat: item.fatPer100g * factor,
        sugar: item.sugarPer100g * factor,
        carbs: item.carbsPer100g * factor,
      };
    });
  };

  const handleLogPlanMeal = (plan: DietPlan, mealType: MealType) => {
    const entries = createEntriesFromMeal(plan, mealType);
    if (entries.length === 0) return;
    const next = [...logEntries, ...entries];
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setToast(`Repas ajouté ${MEAL_TOAST_LABEL[mealType]}`);
  };

  const handleLogFullPlanDay = (plan: DietPlan) => {
    const meals: MealType[] = ["breakfast", "lunch", "dinner", "snacks"];
    const entries = meals.flatMap((m) => createEntriesFromMeal(plan, m));
    const next = [...logEntries, ...entries];
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setActiveTab("diary");
    setToast(`Journée complète « ${plan.name} » ajoutée au journal`);
  };

  const buildRecipeLogEntries = (
    recipe: Recipe,
    dateKey: string,
    mealType: MealType,
    servings = 1
  ): LogEntry[] => {
    const recipeGroupId = crypto.randomUUID();
    const baseTimestamp = Date.now();
    return recipe.ingredients.map((item, idx) => {
      const factor = (item.grams * servings) / 100;
      return {
        id: crypto.randomUUID(),
        dateKey,
        mealType,
        foodId: `recipe-${recipe.id}-${item.name.toLowerCase().replace(/\s+/g, "-")}`,
        foodName: item.name,
        weightGrams: Math.round(item.grams * servings),
        timestamp: baseTimestamp + idx,
        calories: item.caloriesPer100g * factor,
        protein: item.proteinPer100g * factor,
        fat: item.fatPer100g * factor,
        sugar: item.sugarPer100g * factor,
        carbs: item.carbsPer100g * factor,
        recipeGroupId,
        recipeId: recipe.id,
        recipeName: recipe.title,
        recipeServings: servings,
      };
    });
  };

  const handleLogRecipe = (recipe: Recipe, mealType: MealType) => {
    const entries = buildRecipeLogEntries(recipe, selectedDateKey, mealType, 1);
    const next = [...logEntries, ...entries];
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setToast(`Recette « ${recipe.title} » ajoutée ${MEAL_TOAST_LABEL[mealType]}`);
  };

  const handleConfirmLogRecipe = (
    recipe: Recipe,
    servings: number,
    mealType: MealType,
    variant?: { title: string; ingredients: DietMealItem[] }
  ) => {
    const entries = variant
      ? buildRecipeLogEntries(
          { ...recipe, title: variant.title, ingredients: variant.ingredients },
          selectedDateKey,
          mealType,
          1
        ).map((entry) => ({ ...entry, recipeServings: servings }))
      : buildRecipeLogEntries(recipe, selectedDateKey, mealType, servings);
    const displayName = variant?.title || recipe.title;
    const next = [...logEntries, ...entries];
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setIsLogModalOpen(false);
    setLogModalInitialRecipe(null);
    setToast(`Recette « ${displayName} » ajoutée ${MEAL_TOAST_LABEL[mealType]}`);
  };

  const handleSaveRecipeGroupVariant = (
    recipeGroupId: string,
    updatedEntries: LogEntry[]
  ) => {
    const firstIdx = logEntries.findIndex(
      (e) => e.recipeGroupId === recipeGroupId
    );
    const withoutGroup = logEntries.filter(
      (e) => e.recipeGroupId !== recipeGroupId
    );
    const next =
      firstIdx >= 0
        ? [
            ...withoutGroup.slice(0, firstIdx),
            ...updatedEntries,
            ...withoutGroup.slice(firstIdx),
          ]
        : [...withoutGroup, ...updatedEntries];
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setEditingRecipeGroup(null);
    setToast("Variante du repas mise à jour (recette de base inchangée)");
  };

  const handleDeleteRecipeGroup = (recipeGroupId: string) => {
    const next = logEntries.filter((e) => e.recipeGroupId !== recipeGroupId);
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setToast("Recette retirée du journal");
  };

  const handleToggleFavoriteRecipe = (recipeId: string) => {
    const exists = favoriteRecipeIds.includes(recipeId);
    const next = exists
      ? favoriteRecipeIds.filter((id) => id !== recipeId)
      : [...favoriteRecipeIds, recipeId];
    setFavoriteRecipeIds(next);
    storageService.saveFavoriteRecipes(next);
  };

  const handleSaveCustomRecipe = (recipe: Recipe) => {
    const exists = customRecipes.some((r) => r.id === recipe.id);
    const next = exists
      ? customRecipes.map((r) => (r.id === recipe.id ? recipe : r))
      : [recipe, ...customRecipes];
    setCustomRecipes(next);
    storageService.saveCustomRecipes(next);
    setToast(
      exists
        ? `Recette « ${recipe.title} » mise à jour`
        : `Recette « ${recipe.title} » créée`
    );
  };

  const handleImportCustomRecipes = (recipes: Recipe[]) => {
    if (recipes.length === 0) return;
    const next = [...recipes, ...customRecipes];
    setCustomRecipes(next);
    storageService.saveCustomRecipes(next);
    setToast(
      recipes.length === 1
        ? `Recette « ${recipes[0].title} » importée`
        : `${recipes.length} recettes importées`
    );
  };

  const handleDeleteCustomRecipe = (id: string) => {
    const next = customRecipes.filter((r) => r.id !== id);
    setCustomRecipes(next);
    storageService.saveCustomRecipes(next);
    if (favoriteRecipeIds.includes(id)) {
      const nextFavs = favoriteRecipeIds.filter((fid) => fid !== id);
      setFavoriteRecipeIds(nextFavs);
      storageService.saveFavoriteRecipes(nextFavs);
    }
    setToast("Recette supprimée");
  };

  const handleSaveCustomWorkout = (program: WorkoutProgram) => {
    const exists = customWorkouts.some((w) => w.id === program.id);
    const next = exists
      ? customWorkouts.map((w) => (w.id === program.id ? program : w))
      : [program, ...customWorkouts];
    setCustomWorkouts(next);
    storageService.saveCustomWorkouts(next);
    setToast(
      exists
        ? `Programme « ${program.title} » mis à jour`
        : `Programme « ${program.title} » créé`
    );
  };

  const handleDeleteCustomWorkout = (id: string) => {
    const next = customWorkouts.filter((w) => w.id !== id);
    setCustomWorkouts(next);
    storageService.saveCustomWorkouts(next);
    setToast("Programme supprimé");
  };

  const handleLogWorkout = (program: WorkoutProgram) => {
    handleAddActivity(
      program.title,
      program.durationMin,
      program.estimatedCalories
    );
  };

  const handleReplaceShoppingItems = useCallback((next: ShoppingItem[]) => {
    shoppingItemsRef.current = next;
    setShoppingItems(next);
    storageService.saveShoppingList(next);
  }, []);

  const handleReplacePlannedMeals = useCallback((next: PlannedMeal[]) => {
    plannedMealsRef.current = next;
    setPlannedMeals(next);
    storageService.saveMealPlan(next);
  }, []);

  const handleUpdateSheetConfig = useCallback(
    (config: GoogleSheetConfig | null) => {
      setSheetConfig(config);
      storageService.saveGoogleSheetConfig(config);
    },
    []
  );

  const getCurrentShoppingItems = useCallback(
    () => shoppingItemsRef.current,
    []
  );

  const getCurrentPlannedMeals = useCallback(
    () => plannedMealsRef.current,
    []
  );

  const getCurrentBackup = useCallback((): AppBackupData => {
    return {
      ...backupDataRef.current,
      diaryLayout: storageService.getDiaryLayout(),
    };
  }, []);

  const handleApplyBackup = useCallback((data: Partial<AppBackupData>) => {
    const updatesWatchedState = Boolean(
      data.foodItems ||
        data.logEntries ||
        (data.weightEntries && data.weightEntries.length > 0) ||
        data.activities ||
        data.waterLogs ||
        data.fasting ||
        data.objectives ||
        data.weightGoal ||
        data.activeDietId ||
        data.favoriteRecipeIds ||
        data.customRecipes ||
        data.customWorkouts
    );
    if (updatesWatchedState) {
      skipNextBackupRef.current = true;
    }
    if (data.foodItems) {
      const mergedFoods = storageService.mergeWithDefaultFoods(data.foodItems);
      setFoodItems(mergedFoods);
      storageService.saveFoodItems(mergedFoods);
    }
    if (data.logEntries) {
      setLogEntries(data.logEntries);
      storageService.saveLogEntries(data.logEntries);
    }
    if (data.weightEntries && data.weightEntries.length > 0) {
      setWeightEntries(data.weightEntries);
      storageService.saveWeightEntries(data.weightEntries);
    }
    if (data.activities) {
      setActivities(data.activities);
      storageService.saveActivities(data.activities);
    }
    if (data.waterLogs) {
      setWaterLogs(data.waterLogs);
      storageService.saveWaterLogs(data.waterLogs);
    }
    if (data.fasting) {
      setFasting(data.fasting);
      storageService.saveFastingState(data.fasting);
    }
    if (data.objectives) {
      setObjectives(data.objectives);
      storageService.saveObjectives(data.objectives);
    }
    if (data.weightGoal) {
      setWeightGoal(data.weightGoal);
      storageService.saveWeightGoal(data.weightGoal);
    }
    if (data.activeDietId) {
      setActiveDietId(data.activeDietId);
      storageService.saveActiveDietId(data.activeDietId);
    }
    if (data.favoriteRecipeIds) {
      setFavoriteRecipeIds(data.favoriteRecipeIds);
      storageService.saveFavoriteRecipes(data.favoriteRecipeIds);
    }
    if (data.customRecipes) {
      setCustomRecipes(data.customRecipes);
      storageService.saveCustomRecipes(data.customRecipes);
    }
    if (data.customWorkouts) {
      setCustomWorkouts(data.customWorkouts);
      storageService.saveCustomWorkouts(data.customWorkouts);
    }
    if (data.diaryLayout) {
      storageService.saveDiaryLayout(data.diaryLayout);
      setDiaryLayoutVersion((v) => v + 1);
    }
  }, []);

  const sheetsSync = useGoogleSheetsSync({
    sheetConfig,
    onUpdateSheetConfig: handleUpdateSheetConfig,
    onReplaceItems: handleReplaceShoppingItems,
    getCurrentItems: getCurrentShoppingItems,
    onReplacePlannedMeals: handleReplacePlannedMeals,
    getCurrentPlannedMeals: getCurrentPlannedMeals,
    getCurrentBackup,
    onApplyBackup: handleApplyBackup,
    onNotify: setToast,
  });

  useEffect(() => {
    if (isInitialBackupMountRef.current) {
      isInitialBackupMountRef.current = false;
      return;
    }
    if (skipNextBackupRef.current) {
      skipNextBackupRef.current = false;
      return;
    }
    sheetsSync.scheduleLogBackup();
  }, [
    foodItems,
    logEntries,
    weightEntries,
    activities,
    waterLogs,
    fasting,
    objectives,
    weightGoal,
    activeDietId,
    favoriteRecipeIds,
    customRecipes,
    customWorkouts,
    sheetsSync.scheduleLogBackup,
  ]);

  const commitShoppingList = (next: ShoppingItem[], removedIds: string[] = []) => {
    shoppingItemsRef.current = next;
    setShoppingItems(next);
    storageService.saveShoppingList(next);
    sheetsSync.scheduleBackgroundSync(removedIds);
  };

  const handleAddShoppingItem = (
    item: Omit<ShoppingItem, "id" | "updatedAt">
  ) => {
    const next = mergeShoppingItems(shoppingItemsRef.current, [item]);
    commitShoppingList(next);
    setToast(`${item.name} ajouté à la liste de courses`);
  };

  const handleToggleShoppingItem = (id: string) => {
    const now = Date.now();
    const next = shoppingItemsRef.current.map((item) =>
      item.id === id
        ? { ...item, checked: !item.checked, updatedAt: now }
        : item
    );
    commitShoppingList(next);
  };

  const handleUpdateShoppingQty = (id: string, qty: number) => {
    const now = Date.now();
    const next = shoppingItemsRef.current.map((item) =>
      item.id === id
        ? { ...item, quantityGrams: Math.max(0.5, qty), updatedAt: now }
        : item
    );
    commitShoppingList(next);
  };

  const handleRemoveShoppingItem = (id: string) => {
    const next = shoppingItemsRef.current.filter((item) => item.id !== id);
    commitShoppingList(next, [id]);
  };

  const handleClearCheckedShopping = () => {
    const removedIds = shoppingItemsRef.current
      .filter((item) => item.checked)
      .map((item) => item.id);
    const next = shoppingItemsRef.current.filter((item) => !item.checked);
    commitShoppingList(next, removedIds);
    setToast("Articles cochés retirés de la liste");
  };

  const handleAddRecipeToShoppingList = (recipe: Recipe, servings = 1) => {
    const additions = recipeToShoppingAdditions(recipe, servings);
    const next = mergeShoppingItems(shoppingItemsRef.current, additions);
    commitShoppingList(next);
    setToast(
      `${additions.length} ingrédient${additions.length > 1 ? "s" : ""} ajouté${
        additions.length > 1 ? "s" : ""
      } à la liste de courses`
    );
  };

  const commitMealPlan = (next: PlannedMeal[], removedIds: string[] = []) => {
    plannedMealsRef.current = next;
    setPlannedMeals(next);
    storageService.saveMealPlan(next);
    sheetsSync.schedulePlanningSync(removedIds);
  };

  const handleAddPlannedMeals = (additions: PlannedMeal[]) => {
    const now = Date.now();
    const stamped = additions.map((m) => ({
      ...m,
      disabled: undefined,
      updatedAt: now,
    }));
    const reenabledIds = new Set(
      stamped.map((m) => disabledSlotId(m.dateKey, m.mealType))
    );
    const removedIds: string[] = [];
    const base = plannedMealsRef.current.filter((m) => {
      if (isDisabledSlot(m) && reenabledIds.has(m.id)) {
        removedIds.push(m.id);
        return false;
      }
      return true;
    });
    const next = [...base, ...stamped];
    commitMealPlan(next, removedIds);
    setToast(
      stamped.length === 1
        ? `« ${stamped[0].title} » ajouté au planning`
        : `${stamped.length} repas ajoutés au planning`
    );
  };

  const handleRemovePlannedMeal = (id: string) => {
    const next = plannedMealsRef.current.filter((m) => m.id !== id);
    commitMealPlan(next, [id]);
  };

  const handleToggleDisabledMealSlots = (
    slots: { dateKey: string; mealType: MealType }[],
    disabled: boolean
  ) => {
    if (slots.length === 0) return;
    const now = Date.now();
    const targetIds = new Set(
      slots.map((s) => disabledSlotId(s.dateKey, s.mealType))
    );

    if (disabled) {
      const existingIds = new Set(plannedMealsRef.current.map((m) => m.id));
      const newMarkers: PlannedMeal[] = [];
      for (const s of slots) {
        const id = disabledSlotId(s.dateKey, s.mealType);
        if (existingIds.has(id)) continue;
        newMarkers.push({
          id,
          dateKey: s.dateKey,
          mealType: s.mealType,
          title: DISABLED_SLOT_TITLE,
          calories: 0,
          protein: 0,
          fat: 0,
          sugar: 0,
          carbs: 0,
          servings: 1,
          disabled: true,
          updatedAt: now,
        });
      }
      if (newMarkers.length === 0) return;
      commitMealPlan([...plannedMealsRef.current, ...newMarkers]);
    } else {
      const removedIds: string[] = [];
      const next = plannedMealsRef.current.filter((m) => {
        if (isDisabledSlot(m) && targetIds.has(m.id)) {
          removedIds.push(m.id);
          return false;
        }
        return true;
      });
      if (removedIds.length === 0) return;
      commitMealPlan(next, removedIds);
    }
  };

  const handleClearPlannedWeek = (dateKeys: string[]) => {
    const removeSet = new Set(dateKeys);
    const removedIds = plannedMealsRef.current
      .filter((m) => removeSet.has(m.dateKey) && !isDisabledSlot(m))
      .map((m) => m.id);
    const next = plannedMealsRef.current.filter(
      (m) => !removeSet.has(m.dateKey) || isDisabledSlot(m)
    );
    commitMealPlan(next, removedIds);
    setToast("Semaine vidée du planning");
  };

  const handleLogPlannedMeal = (meal: PlannedMeal) => {
    const recipe = meal.recipeId
      ? [...customRecipes, ...RECIPES].find((r) => r.id === meal.recipeId)
      : undefined;
    const servings = meal.servings || 1;
    let entries: LogEntry[];

    if (recipe) {
      entries = buildRecipeLogEntries(recipe, meal.dateKey, meal.mealType, servings);
    } else {
      entries = [
        {
          id: crypto.randomUUID(),
          dateKey: meal.dateKey,
          mealType: meal.mealType,
          foodId: `planned-${meal.id}`,
          foodName: meal.title,
          weightGrams: 100,
          timestamp: Date.now(),
          calories: meal.calories,
          protein: meal.protein,
          fat: meal.fat,
          sugar: meal.sugar,
          carbs: meal.carbs,
        },
      ];
    }

    const next = [...logEntries, ...entries];
    setLogEntries(next);
    storageService.saveLogEntries(next);
    setToast(`« ${meal.title} » ajouté ${MEAL_TOAST_LABEL[meal.mealType]}`);
  };

  const handleSendWeekToShoppingList = (
    items: { recipe: Recipe; servings: number }[]
  ) => {
    const additions = items.flatMap(({ recipe, servings }) =>
      recipeToShoppingAdditions(recipe, servings)
    );
    if (additions.length === 0) return;
    const next = mergeShoppingItems(shoppingItemsRef.current, additions);
    commitShoppingList(next);
    setToast(
      `Ingrédients de ${items.length} repas ajoutés à la liste de courses`
    );
  };

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Barre latérale bureau */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-surface border-r border-line p-5 justify-between">
        <div className="space-y-8">
          <button
            onClick={() => setActiveTab("diary")}
            className="flex items-center gap-3 text-left whitespace-nowrap cursor-pointer group"
          >
            <BearLogo
              size="md"
              className="group-hover:scale-[1.04] transition-transform duration-150"
            />
            <span className="font-display text-xl font-bold tracking-tight text-ink">
              Nutri-Ours
            </span>
          </button>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer",
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-ink-muted hover:text-ink hover:bg-surface-subtle"
                  )}
                >
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.id === "shopping" &&
                    shoppingItems.some((s) => !s.checked) && (
                      <span className="font-mono tabular-nums text-[11px] text-ink-subtle">
                        {shoppingItems.filter((s) => !s.checked).length}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => openAddFood()}
            className="w-full py-2.5 px-4 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ajouter un aliment
          </button>
        </div>

        <div className="pt-5 border-t border-line space-y-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-accent">
            <BearPawIcon className="w-3.5 h-3.5" />
            <span>Votre cap bien-être</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-ink-subtle">Objectif</span>
            <span className="font-mono tabular-nums text-xs font-medium text-ink">
              {latestWeight.toFixed(1)} → {weightGoal.targetWeight} kg
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-ink-subtle">Cible / jour</span>
            <span className="font-mono tabular-nums text-xs font-medium text-ink">
              {objectives.calories} kcal
            </span>
          </div>
          <button
            onClick={() => setIsObjectivesModalOpen(true)}
            className="w-full py-2 px-3 rounded-lg bg-surface-subtle hover:bg-line text-xs font-medium text-ink inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Ajuster les objectifs
          </button>
          <button
            onClick={() => setIsSyncModalOpen(true)}
            className="w-full py-2 px-3 rounded-lg border border-line hover:bg-surface-subtle text-xs font-medium text-ink-muted hover:text-ink inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-accent" />
            Google Sheets
          </button>
        </div>
      </aside>

      {/* En-tête mobile */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-surface/90 backdrop-blur-md border-b border-line px-4 flex items-center justify-between gap-4">
        <button
          onClick={() => setActiveTab("diary")}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BearLogo size="sm" />
          <span>Nutri-Ours</span>
        </button>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setIsSyncModalOpen(true)}
            aria-label="Synchronisation Google Sheets"
            className="p-2 text-ink-muted hover:text-ink rounded-lg min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <FileSpreadsheet className="w-4.5 h-4.5 text-accent" />
          </button>
          <button
            onClick={() => setIsObjectivesModalOpen(true)}
            aria-label="Ajuster les objectifs quotidiens"
            className="p-2 text-ink-muted hover:text-ink rounded-lg min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          >
            <SlidersHorizontal className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={() => openAddFood()}
            className="px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Ajouter
          </button>
        </div>
      </header>

      <main className="flex-1 lg:pl-60 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeTab === "diary" && (
            <DiaryView
              layoutVersion={diaryLayoutVersion}
              selectedDateKey={selectedDateKey}
              onSelectDateKey={setSelectedDateKey}
              logEntries={logEntries}
              activities={activities}
              waterMl={waterLogs[selectedDateKey] || 0}
              objectives={objectives}
              fasting={fasting}
              weightEntries={weightEntries}
              weightGoal={weightGoal}
              streakDays={streakDays}
              onOpenAddFood={(meal) => openAddFood(meal)}
              onEditLogEntry={(entry) => {
                setEditingEntry(entry);
                setLogModalInitialRecipe(null);
                setLogModalMealType(entry.mealType);
                setLogModalFood(null);
                setIsLogModalOpen(true);
              }}
              onDeleteLogEntry={handleDeleteLogEntry}
              onEditRecipeGroup={setEditingRecipeGroup}
              onDeleteRecipeGroup={handleDeleteRecipeGroup}
              onAdjustWater={handleAdjustWater}
              onAddActivity={handleAddActivity}
              onDeleteActivity={handleDeleteActivity}
              onUpdateFasting={handleUpdateFasting}
              onAddWeight={handleAddWeight}
              onOpenObjectives={() => setIsObjectivesModalOpen(true)}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "planner" && (
            <WeeklyPlanView
              plannedMeals={plannedMeals}
              shoppingItems={shoppingItems}
              objectives={objectives}
              favoriteRecipeIds={favoriteRecipeIds}
              customRecipes={customRecipes}
              sheetConfig={sheetConfig}
              sync={sheetsSync}
              onUpdateSheetConfig={handleUpdateSheetConfig}
              onNotify={setToast}
              onAddPlannedMeals={handleAddPlannedMeals}
              onRemovePlannedMeal={handleRemovePlannedMeal}
              onToggleDisabledSlots={handleToggleDisabledMealSlots}
              onClearWeek={handleClearPlannedWeek}
              onLogPlannedMeal={handleLogPlannedMeal}
              onSendRecipeToShoppingList={handleAddRecipeToShoppingList}
              onSendWeekToShoppingList={handleSendWeekToShoppingList}
            />
          )}

          {activeTab === "diets" && (
            <DietPlansView
              activeDietId={activeDietId}
              favoriteRecipeIds={favoriteRecipeIds}
              customRecipes={customRecipes}
              foodItems={foodItems}
              onApplyPlan={handleApplyDietPlan}
              onLogPlanMeal={handleLogPlanMeal}
              onLogFullPlanDay={handleLogFullPlanDay}
              onLogRecipe={handleLogRecipe}
              onAddRecipeToShoppingList={handleAddRecipeToShoppingList}
              onToggleFavoriteRecipe={handleToggleFavoriteRecipe}
              onSaveCustomRecipe={handleSaveCustomRecipe}
              onImportCustomRecipes={handleImportCustomRecipes}
              onDeleteCustomRecipe={handleDeleteCustomRecipe}
            />
          )}

          {activeTab === "workouts" && (
            <WorkoutsView
              customWorkouts={customWorkouts}
              onSaveCustomWorkout={handleSaveCustomWorkout}
              onDeleteCustomWorkout={handleDeleteCustomWorkout}
              onLogWorkout={handleLogWorkout}
            />
          )}

          {activeTab === "foods" && (
            <FoodsView
              foodItems={foodItems}
              onLogFood={(food) => openAddFood(undefined, food)}
              onSaveFoodToLibrary={handleSaveFoodToLibrary}
              onImportFoods={handleImportFoods}
              onDeleteFood={handleDeleteFood}
              onOpenNewFoodModal={() => setIsNewFoodModalOpen(true)}
            />
          )}

          {activeTab === "shopping" && (
            <ShoppingListView
              items={shoppingItems}
              foodItems={foodItems}
              customRecipes={customRecipes}
              plannedMealsCount={
                plannedMeals.filter((m) => !isDisabledSlot(m)).length
              }
              sheetConfig={sheetConfig}
              sync={sheetsSync}
              onAddItem={handleAddShoppingItem}
              onToggleItem={handleToggleShoppingItem}
              onUpdateItemQty={handleUpdateShoppingQty}
              onRemoveItem={handleRemoveShoppingItem}
              onClearChecked={handleClearCheckedShopping}
              onAddRecipeToList={handleAddRecipeToShoppingList}
              onUpdateSheetConfig={handleUpdateSheetConfig}
              onNotify={setToast}
            />
          )}

          {activeTab === "weight" && (
            <WeightView
              weightEntries={weightEntries}
              weightGoal={weightGoal}
              objectives={objectives}
              onAddWeight={handleAddWeight}
              onDeleteWeight={handleDeleteWeight}
              onUpdateGoal={handleUpdateGoal}
              onApplyRecommendedCalories={(cal) => {
                handleSaveObjectives({ ...objectives, calories: cal });
              }}
            />
          )}
        </div>
      </main>

      {/* Navigation mobile */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[calc(4rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] bg-surface/95 backdrop-blur-md border-t border-line grid grid-cols-7">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const todoCount =
            item.id === "shopping"
              ? shoppingItems.filter((s) => !s.checked).length
              : 0;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 min-h-[44px] px-0.5 transition-colors cursor-pointer",
                active ? "text-accent" : "text-ink-subtle"
              )}
            >
              <span className="relative inline-flex">
                <Icon className="w-[18px] h-[18px]" />
                {todoCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[15px] h-3.5 px-1 rounded-full bg-accent text-white font-mono tabular-nums text-[9px] font-semibold leading-[14px] text-center">
                    {todoCount > 99 ? "99+" : todoCount}
                  </span>
                )}
              </span>
              <span className="text-[9.5px] sm:text-[10px] font-medium leading-none truncate max-w-full">
                {item.mobileLabel || item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <LogFoodModal
        isOpen={isLogModalOpen}
        initialMealType={logModalMealType}
        initialFood={logModalFood}
        initialRecipe={logModalInitialRecipe}
        editingEntry={editingEntry}
        foodItems={foodItems}
        customRecipes={customRecipes}
        onClose={() => {
          setIsLogModalOpen(false);
          setEditingEntry(null);
          setLogModalInitialRecipe(null);
        }}
        onConfirmLog={handleConfirmLog}
        onConfirmLogRecipe={handleConfirmLogRecipe}
        onUpdateLog={handleUpdateLog}
        onOpenNewFoodModal={() => setIsNewFoodModalOpen(true)}
        onOpenNewRecipeModal={(mealType) => {
          setPendingRecipeMealType(mealType);
          setIsNewRecipeFromLogOpen(true);
        }}
      />

      <CreateRecipeModal
        isOpen={isNewRecipeFromLogOpen}
        editingRecipe={null}
        foodItems={foodItems}
        onClose={() => setIsNewRecipeFromLogOpen(false)}
        onSave={(recipe) => {
          handleSaveCustomRecipe(recipe);
          setIsNewRecipeFromLogOpen(false);
          setEditingEntry(null);
          setLogModalFood(null);
          setLogModalMealType(pendingRecipeMealType);
          setLogModalInitialRecipe(recipe);
          setIsLogModalOpen(true);
        }}
      />

      <EditLoggedRecipeModal
        isOpen={Boolean(editingRecipeGroup)}
        group={editingRecipeGroup}
        foodItems={foodItems}
        onClose={() => setEditingRecipeGroup(null)}
        onSave={handleSaveRecipeGroupVariant}
        onDeleteGroup={handleDeleteRecipeGroup}
      />

      <NewFoodModal
        isOpen={isNewFoodModalOpen}
        onClose={() => setIsNewFoodModalOpen(false)}
        onCreate={handleCreateCustomFood}
      />

      <ObjectivesModal
        isOpen={isObjectivesModalOpen}
        objectives={objectives}
        onClose={() => setIsObjectivesModalOpen(false)}
        onSave={handleSaveObjectives}
      />

      <GoogleSheetsSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        sheetConfig={sheetConfig}
        sync={sheetsSync}
        shoppingItems={shoppingItems}
        plannedMealsCount={plannedMeals.filter((m) => !isDisabledSlot(m)).length}
        onUpdateSheetConfig={handleUpdateSheetConfig}
        onNotify={setToast}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 bg-ink text-canvas text-xs font-medium rounded-xl shadow-lg max-w-[calc(100vw-2rem)] inline-flex items-center gap-2 text-center leading-snug"
        >
          <BearPawIcon className="w-3.5 h-3.5 text-honey" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
