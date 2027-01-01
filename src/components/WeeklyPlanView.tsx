import React, { useEffect, useMemo, useState } from "react";
import {
  addDays,
  addWeeks,
  format,
  isSameDay,
  startOfWeek,
  subWeeks,
} from "date-fns";
import { fr } from "date-fns/locale";
import {
  AlertCircle,
  Apple,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Plus,
  Search,
  Sheet,
  ShoppingCart,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import {
  GoogleSheetConfig,
  MealType,
  PlannedMeal,
  Recipe,
  RecipeCategory,
  ShoppingItem,
  UserObjectives,
} from "../types";
import {
  GoogleSheetsSyncController,
  GoogleSheetsSyncModal,
} from "./GoogleSheetsSyncModal";
import { RECIPES, computeRecipeTotals } from "../data/recipes";
import { isDisabledSlot } from "../lib/planning";
import { toDateKey } from "../services/storageService";
import { BearLogo, BearPawIcon } from "./BearLogo";
import { cn } from "../lib/utils";

interface WeeklyPlanViewProps {
  plannedMeals: PlannedMeal[];
  shoppingItems: ShoppingItem[];
  objectives: UserObjectives;
  favoriteRecipeIds: string[];
  customRecipes?: Recipe[];
  sheetConfig: GoogleSheetConfig | null;
  sync: GoogleSheetsSyncController;
  onUpdateSheetConfig: (config: GoogleSheetConfig | null) => void;
  onNotify: (msg: string) => void;
  onAddPlannedMeals: (meals: PlannedMeal[]) => void;
  onRemovePlannedMeal: (id: string) => void;
  onToggleDisabledSlots: (
    slots: { dateKey: string; mealType: MealType }[],
    disabled: boolean
  ) => void;
  onClearWeek: (dateKeys: string[]) => void;
  onLogPlannedMeal: (meal: PlannedMeal) => void;
  onSendRecipeToShoppingList: (recipe: Recipe, servings: number) => void;
  onSendWeekToShoppingList: (items: { recipe: Recipe; servings: number }[]) => void;
}

const MEAL_SLOTS: {
  id: MealType;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "breakfast", label: "Petit-déjeuner", shortLabel: "Petit-déj", icon: Coffee },
  { id: "lunch", label: "Déjeuner", shortLabel: "Déjeuner", icon: Sun },
  { id: "dinner", label: "Dîner", shortLabel: "Dîner", icon: Moon },
  { id: "snacks", label: "Collations", shortLabel: "Collations", icon: Apple },
];

const CATEGORY_LABELS: Record<RecipeCategory, string> = {
  rupture: "Rupture",
  plat: "Plat",
  collation: "Collation",
};

type PickerMode = "recipe" | "custom";
type CategoryFilter = "all" | "favorites" | RecipeCategory;
type SortKey = "protein" | "calories" | "time";

export function WeeklyPlanView({
  plannedMeals,
  shoppingItems,
  objectives,
  favoriteRecipeIds,
  customRecipes = [],
  sheetConfig,
  sync,
  onUpdateSheetConfig,
  onNotify,
  onAddPlannedMeals,
  onRemovePlannedMeal,
  onToggleDisabledSlots,
  onClearWeek,
  onLogPlannedMeal,
  onSendRecipeToShoppingList,
  onSendWeekToShoppingList,
}: WeeklyPlanViewProps) {
  const today = useMemo(() => new Date(), []);
  const currentWeekStart = useMemo(
    () => startOfWeek(today, { weekStartsOn: 1 }),
    [today]
  );

  useEffect(() => {
    sync.pullSilently();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedMobileDayIdx, setSelectedMobileDayIdx] = useState<number>(() => {
    const idx = (today.getDay() + 6) % 7; // 0 = Monday ... 6 = Sunday
    return idx;
  });
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // Add meal modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState<PickerMode>("recipe");
  const [targetMealType, setTargetMealType] = useState<MealType>("lunch");
  const [targetDateKeys, setTargetDateKeys] = useState<string[]>([]);
  const [servings, setServings] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("protein");

  // Custom meal state
  const [customTitle, setCustomTitle] = useState("");
  const [customCalories, setCustomCalories] = useState("450");
  const [customProtein, setCustomProtein] = useState("35");
  const [customFat, setCustomFat] = useState("15");
  const [customSugar, setCustomSugar] = useState("6");
  const [customCarbs, setCustomCarbs] = useState("35");

  // Confirm clear week modal
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const weekStart = useMemo(
    () => (weekOffset >= 0 ? addWeeks(currentWeekStart, weekOffset) : subWeeks(currentWeekStart, Math.abs(weekOffset))),
    [currentWeekStart, weekOffset]
  );

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const weekDateKeys = useMemo(() => weekDays.map((d) => toDateKey(d)), [weekDays]);
  const weekDateKeySet = useMemo(() => new Set(weekDateKeys), [weekDateKeys]);

  const allRecipes = useMemo(
    () => [...customRecipes, ...RECIPES],
    [customRecipes]
  );

  const recipesById = useMemo(
    () => new Map(allRecipes.map((r) => [r.id, r])),
    [allRecipes]
  );

  const enrichedRecipes = useMemo(
    () =>
      allRecipes.map((recipe) => ({
        recipe,
        totals: computeRecipeTotals(recipe.ingredients),
      })),
    [allRecipes]
  );

  const favSet = useMemo(() => new Set(favoriteRecipeIds), [favoriteRecipeIds]);

  const disabledSlotKeys = useMemo(() => {
    const set = new Set<string>();
    for (const m of plannedMeals) {
      if (isDisabledSlot(m) && weekDateKeySet.has(m.dateKey)) {
        set.add(`${m.dateKey}|${m.mealType}`);
      }
    }
    return set;
  }, [plannedMeals, weekDateKeySet]);

  const rawMealsInWeek = useMemo(
    () =>
      plannedMeals.filter(
        (m) => !isDisabledSlot(m) && weekDateKeySet.has(m.dateKey)
      ),
    [plannedMeals, weekDateKeySet]
  );

  // Active meals exclude both disabled-slot markers and any meals inside currently disabled slots
  const mealsInWeek = useMemo(
    () =>
      rawMealsInWeek.filter(
        (m) => !disabledSlotKeys.has(`${m.dateKey}|${m.mealType}`)
      ),
    [rawMealsInWeek, disabledSlotKeys]
  );

  const hiddenCountBySlot = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of rawMealsInWeek) {
      const k = `${m.dateKey}|${m.mealType}`;
      if (disabledSlotKeys.has(k)) {
        map.set(k, (map.get(k) ?? 0) + 1);
      }
    }
    return map;
  }, [rawMealsInWeek, disabledSlotKeys]);

  const mealsByDayAndSlot = useMemo(() => {
    const map = new Map<string, PlannedMeal[]>();
    for (const meal of mealsInWeek) {
      const k = `${meal.dateKey}|${meal.mealType}`;
      const existing = map.get(k);
      if (existing) existing.push(meal);
      else map.set(k, [meal]);
    }
    return map;
  }, [mealsInWeek]);

  const disabledCountByMealType = useMemo(() => {
    const counts: Record<MealType, number> = {
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      snacks: 0,
    };
    for (const dk of weekDateKeys) {
      for (const slot of MEAL_SLOTS) {
        if (disabledSlotKeys.has(`${dk}|${slot.id}`)) {
          counts[slot.id] += 1;
        }
      }
    }
    return counts;
  }, [weekDateKeys, disabledSlotKeys]);

  const disabledCountByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const dk of weekDateKeys) {
      let c = 0;
      for (const slot of MEAL_SLOTS) {
        if (disabledSlotKeys.has(`${dk}|${slot.id}`)) c += 1;
      }
      map.set(dk, c);
    }
    return map;
  }, [weekDateKeys, disabledSlotKeys]);

  const dayTotalsMap = useMemo(() => {
    const map = new Map<string, { calories: number; protein: number; count: number }>();
    for (const dk of weekDateKeys) {
      map.set(dk, { calories: 0, protein: 0, count: 0 });
    }
    for (const m of mealsInWeek) {
      const cur = map.get(m.dateKey);
      if (cur) {
        cur.calories += m.calories;
        cur.protein += m.protein;
        cur.count += 1;
      }
    }
    return map;
  }, [mealsInWeek, weekDateKeys]);

  const plannedDaysCount = useMemo(() => {
    let count = 0;
    for (const dk of weekDateKeys) {
      if ((dayTotalsMap.get(dk)?.count ?? 0) > 0) count += 1;
    }
    return count;
  }, [dayTotalsMap, weekDateKeys]);

  const weekSummary = useMemo(() => {
    let totalKcal = 0;
    let totalProt = 0;
    let recipeMealCount = 0;
    for (const m of mealsInWeek) {
      totalKcal += m.calories;
      totalProt += m.protein;
      if (m.recipeId && recipesById.has(m.recipeId)) {
        recipeMealCount += 1;
      }
    }
    const divisor = Math.max(1, plannedDaysCount);
    return {
      totalMeals: mealsInWeek.length,
      disabledSlots: disabledSlotKeys.size,
      recipeMealCount,
      avgKcal: plannedDaysCount > 0 ? Math.round(totalKcal / divisor) : 0,
      avgProt: plannedDaysCount > 0 ? Math.round(totalProt / divisor) : 0,
    };
  }, [mealsInWeek, plannedDaysCount, recipesById, disabledSlotKeys]);

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRecipes
      .filter(({ recipe }) => {
        if (categoryFilter === "favorites" && !favSet.has(recipe.id)) return false;
        if (
          categoryFilter !== "all" &&
          categoryFilter !== "favorites" &&
          recipe.category !== categoryFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          recipe.title.toLowerCase().includes(q) ||
          recipe.summary.toLowerCase().includes(q) ||
          recipe.ingredients.some((i) => i.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortKey === "protein") return b.totals.protein - a.totals.protein;
        if (sortKey === "calories") return a.totals.calories - b.totals.calories;
        return a.recipe.prepMinutes - b.recipe.prepMinutes;
      });
  }, [enrichedRecipes, categoryFilter, searchQuery, sortKey, favSet]);

  const openAddModal = (dateKey: string, mealType: MealType) => {
    setTargetDateKeys([dateKey]);
    setTargetMealType(mealType);
    setServings(1);
    setSearchQuery("");
    if (mealType === "breakfast") setCategoryFilter("rupture");
    else if (mealType === "snacks") setCategoryFilter("collation");
    else setCategoryFilter("plat");
    setPickerMode("recipe");
    setIsAddModalOpen(true);
  };

  const toggleTargetDateKey = (dk: string) => {
    setTargetDateKeys((prev) => {
      if (prev.includes(dk)) {
        return prev.length > 1 ? prev.filter((k) => k !== dk) : prev;
      }
      return [...prev, dk];
    });
  };

  const handlePickRecipe = (recipe: Recipe) => {
    const totals = computeRecipeTotals(recipe.ingredients);
    const additions: PlannedMeal[] = targetDateKeys.map((dk) => ({
      id: crypto.randomUUID(),
      dateKey: dk,
      mealType: targetMealType,
      recipeId: recipe.id,
      title: recipe.title,
      calories: Math.round(totals.calories * servings),
      protein: Math.round(totals.protein * servings * 10) / 10,
      fat: Math.round(totals.fat * servings * 10) / 10,
      sugar: Math.round(totals.sugar * servings * 10) / 10,
      carbs: Math.round(totals.carbs * servings * 10) / 10,
      servings,
    }));
    onAddPlannedMeals(additions);
    setIsAddModalOpen(false);
  };

  const handleSubmitCustomMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const title = customTitle.trim();
    if (!title) return;
    const toNum = (v: string) => Math.max(0, Number(v.replace(",", ".")) || 0);
    const kcal = Math.round(toNum(customCalories));
    const protein = Math.round(toNum(customProtein) * 10) / 10;
    const fat = Math.round(toNum(customFat) * 10) / 10;
    const sugar = Math.round(toNum(customSugar) * 10) / 10;
    const carbs = Math.round(toNum(customCarbs) * 10) / 10;

    const additions: PlannedMeal[] = targetDateKeys.map((dk) => ({
      id: crypto.randomUUID(),
      dateKey: dk,
      mealType: targetMealType,
      title,
      calories: kcal,
      protein,
      fat,
      sugar,
      carbs,
      servings: 1,
    }));
    onAddPlannedMeals(additions);
    setCustomTitle("");
    setIsAddModalOpen(false);
  };

  const handleAutoFillWeek = () => {
    const usedIds = new Set(
      mealsInWeek.map((m) => m.recipeId).filter((id): id is string => Boolean(id))
    );

    const shuffle = <T,>(arr: T[]) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const pools: Record<RecipeCategory, Recipe[]> = {
      rupture: shuffle(allRecipes.filter((r) => r.category === "rupture")),
      plat: shuffle(allRecipes.filter((r) => r.category === "plat")),
      collation: shuffle(allRecipes.filter((r) => r.category === "collation")),
    };

    const pickFromPool = (cat: RecipeCategory): Recipe | null => {
      const pool = pools[cat];
      if (pool.length === 0) return null;
      const unusedIdx = pool.findIndex((r) => !usedIds.has(r.id));
      const picked = unusedIdx >= 0 ? pool.splice(unusedIdx, 1)[0] : pool[0];
      if (picked) {
        usedIds.add(picked.id);
        if (unusedIdx < 0) pool.push(pool.shift()!);
      }
      return picked || null;
    };

    const created: PlannedMeal[] = [];
    for (const dk of weekDateKeys) {
      const slotCats: { mealType: MealType; cat: RecipeCategory }[] = [
        { mealType: "breakfast", cat: "rupture" },
        { mealType: "lunch", cat: "plat" },
        { mealType: "dinner", cat: "plat" },
        { mealType: "snacks", cat: "collation" },
      ];
      for (const { mealType, cat } of slotCats) {
        const slotKey = `${dk}|${mealType}`;
        if (disabledSlotKeys.has(slotKey)) continue;
        const existing = mealsByDayAndSlot.get(slotKey);
        if (existing && existing.length > 0) continue;
        const recipe = pickFromPool(cat);
        if (!recipe) continue;
        const totals = computeRecipeTotals(recipe.ingredients);
        created.push({
          id: crypto.randomUUID(),
          dateKey: dk,
          mealType,
          recipeId: recipe.id,
          title: recipe.title,
          calories: Math.round(totals.calories),
          protein: Math.round(totals.protein * 10) / 10,
          fat: Math.round(totals.fat * 10) / 10,
          sugar: Math.round(totals.sugar * 10) / 10,
          carbs: Math.round(totals.carbs * 10) / 10,
          servings: 1,
        });
      }
    }

    if (created.length > 0) {
      onAddPlannedMeals(created);
    } else {
      onNotify("Aucun créneau actif vide à remplir cette semaine");
    }
  };

  const handleToggleMealTypeForWeek = (mealType: MealType) => {
    const allDisabled = disabledCountByMealType[mealType] === 7;
    const slots = weekDateKeys.map((dateKey) => ({ dateKey, mealType }));
    onToggleDisabledSlots(slots, !allDisabled);
    const label = MEAL_SLOTS.find((s) => s.id === mealType)?.label || mealType;
    onNotify(
      allDisabled
        ? `${label} réactivé pour la semaine`
        : `${label} désactivé pour la semaine`
    );
  };

  const handleToggleDay = (dateKey: string, dayLabel: string) => {
    const allDisabled = (disabledCountByDay.get(dateKey) ?? 0) === MEAL_SLOTS.length;
    const slots = MEAL_SLOTS.map((s) => ({ dateKey, mealType: s.id }));
    onToggleDisabledSlots(slots, !allDisabled);
    onNotify(
      allDisabled
        ? `${dayLabel} réactivé`
        : `${dayLabel} désactivé (journée entière)`
    );
  };

  const handleToggleSingleSlot = (dateKey: string, mealType: MealType) => {
    const currentlyDisabled = disabledSlotKeys.has(`${dateKey}|${mealType}`);
    onToggleDisabledSlots([{ dateKey, mealType }], !currentlyDisabled);
  };

  const handleExportWeekShopping = () => {
    const items: { recipe: Recipe; servings: number }[] = [];
    for (const m of mealsInWeek) {
      if (!m.recipeId) continue;
      const recipe = recipesById.get(m.recipeId);
      if (recipe) {
        items.push({ recipe, servings: m.servings || 1 });
      }
    }
    if (items.length > 0) {
      onSendWeekToShoppingList(items);
    }
  };

  const weekLabel = `${format(weekDays[0], "d MMM", { locale: fr })} – ${format(
    weekDays[6],
    "d MMM yyyy",
    { locale: fr }
  )}`;

  const selectedMobileDay = weekDays[selectedMobileDayIdx] || weekDays[0];
  const selectedMobileDateKey = toDateKey(selectedMobileDay);
  const selectedMobileTotals = dayTotalsMap.get(selectedMobileDateKey) || {
    calories: 0,
    protein: 0,
    count: 0,
  };

  const renderMealCard = (meal: PlannedMeal) => {
    const recipe = meal.recipeId ? recipesById.get(meal.recipeId) : undefined;
    return (
      <div
        key={meal.id}
        className="bg-canvas border border-line rounded-xl p-2.5 space-y-2 group"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink leading-snug line-clamp-2">
              {meal.title}
              {meal.servings > 1 && (
                <span className="text-ink-subtle font-normal"> ×{meal.servings}</span>
              )}
            </p>
            <p className="font-mono tabular-nums text-[11px] text-ink-muted mt-0.5">
              {Math.round(meal.calories)} kcal ·{" "}
              <span className="text-protein font-medium">
                {Math.round(meal.protein)} g P
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemovePlannedMeal(meal.id)}
            aria-label={`Retirer ${meal.title}`}
            title="Retirer"
            className="w-7 h-7 rounded-lg text-ink-subtle hover:text-sugar hover:bg-sugar/10 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 pt-1 border-t border-line/70">
          <button
            type="button"
            onClick={() => onLogPlannedMeal(meal)}
            className="flex-1 py-1.5 px-2 rounded-lg bg-surface hover:bg-accent-soft text-[11px] font-medium text-ink hover:text-accent inline-flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="w-3 h-3 shrink-0" />
            Journal
          </button>
          {recipe && (
            <button
              type="button"
              onClick={() => onSendRecipeToShoppingList(recipe, meal.servings || 1)}
              aria-label={`Ajouter les ingrédients de ${meal.title} aux courses`}
              title="Envoyer les ingrédients aux courses"
              className="py-1.5 px-2 rounded-lg bg-surface hover:bg-accent-soft text-[11px] font-medium text-ink-muted hover:text-accent inline-flex items-center justify-center gap-1 transition-colors cursor-pointer shrink-0"
            >
              <ShoppingCart className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête & navigation de semaine */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-ink-subtle tabular-nums inline-flex items-center gap-1.5">
            <BearPawIcon className="w-3.5 h-3.5 text-accent" />
            <span>{weekLabel}</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Planning de la semaine
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSyncModalOpen(true)}
            className={cn(
              "px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]",
              sync.syncError || sync.authError
                ? "bg-sugar/5 border-sugar/30 text-sugar hover:bg-sugar/10"
                : sheetConfig && sync.accessToken
                ? "bg-accent-soft border-accent/20 text-accent hover:bg-accent/15"
                : "bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong"
            )}
          >
            {sync.syncBusy === "background" || sync.syncBusy === "sync" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : sync.syncError || sync.authError ? (
              <AlertCircle className="w-3.5 h-3.5" />
            ) : (
              <Sheet className="w-3.5 h-3.5" />
            )}
            Google Sheets
          </button>

          {weekOffset !== 0 && (
            <button
              type="button"
              onClick={() => {
                setWeekOffset(0);
                setSelectedMobileDayIdx((today.getDay() + 6) % 7);
              }}
              className="px-3 py-2 rounded-xl text-xs font-medium text-accent bg-accent-soft hover:bg-accent/15 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
            >
              Cette semaine
            </button>
          )}

          <div className="flex items-center gap-1 bg-surface border border-line rounded-xl p-1">
            <button
              type="button"
              onClick={() => setWeekOffset((v) => v - 1)}
              aria-label="Semaine précédente"
              className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-medium text-ink whitespace-nowrap tabular-nums">
              {weekOffset === 0
                ? "Semaine en cours"
                : weekOffset > 0
                ? `Dans ${weekOffset} sem.`
                : `Il y a ${Math.abs(weekOffset)} sem.`}
            </span>
            <button
              type="button"
              onClick={() => setWeekOffset((v) => v + 1)}
              aria-label="Semaine suivante"
              className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Résumé & actions rapides de la semaine */}
      <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="grid grid-cols-3 gap-4 sm:gap-8">
          <div>
            <p className="font-mono tabular-nums text-lg font-semibold text-ink">
              {weekSummary.totalMeals}
            </p>
            <p className="text-[11px] sm:text-xs text-ink-subtle tabular-nums">
              repas prévus
              {weekSummary.disabledSlots > 0
                ? ` · ${weekSummary.disabledSlots} off`
                : ""}
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-lg font-semibold text-ink">
              {weekSummary.avgKcal > 0 ? weekSummary.avgKcal : "—"}
              {weekSummary.avgKcal > 0 && (
                <span className="text-xs font-normal text-ink-subtle"> kcal/j</span>
              )}
            </p>
            <p className="text-[11px] sm:text-xs text-ink-subtle tabular-nums">
              cible {objectives.calories} kcal
            </p>
          </div>
          <div>
            <p className="font-mono tabular-nums text-lg font-semibold text-protein">
              {weekSummary.avgProt > 0 ? weekSummary.avgProt : "—"}
              {weekSummary.avgProt > 0 && (
                <span className="text-xs font-normal text-ink-subtle"> g/j</span>
              )}
            </p>
            <p className="text-[11px] sm:text-xs text-ink-subtle tabular-nums">
              cible {objectives.protein} g P
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-line">
          <button
            type="button"
            onClick={handleAutoFillWeek}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-surface-subtle hover:bg-line text-ink text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Sparkles className="w-3.5 h-3.5 text-honey" />
            Remplir auto
          </button>

          <button
            type="button"
            onClick={handleExportWeekShopping}
            disabled={weekSummary.recipeMealCount === 0}
            className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-45 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Tout vers Courses
          </button>

          {weekSummary.totalMeals > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              aria-label="Vider la semaine"
              title="Vider la semaine"
              className="px-3 py-2.5 rounded-xl bg-surface border border-line hover:border-sugar/40 text-ink-muted hover:text-sugar text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer min-h-[40px]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vider</span>
            </button>
          )}
        </div>
      </section>

      {/* Interrupteurs rapides par type de repas sur toute la semaine */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-ink-subtle mr-0.5">
          Repas actifs cette semaine :
        </span>
        {MEAL_SLOTS.map((slot) => {
          const Icon = slot.icon;
          const disabledCount = disabledCountByMealType[slot.id];
          const allDisabled = disabledCount === 7;
          const partial = disabledCount > 0 && disabledCount < 7;
          const activeDays = 7 - disabledCount;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => handleToggleMealTypeForWeek(slot.id)}
              title={
                allDisabled
                  ? `Réactiver ${slot.label} toute la semaine`
                  : `Désactiver ${slot.label} toute la semaine`
              }
              className={cn(
                "px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap min-h-[34px]",
                allDisabled
                  ? "bg-surface-subtle/70 border-dashed border-line-strong text-ink-subtle line-through"
                  : partial
                  ? "bg-accent-soft/50 border-accent/35 text-accent"
                  : "bg-surface border-line text-ink hover:border-line-strong"
              )}
            >
              {allDisabled ? (
                <EyeOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Icon className="w-3.5 h-3.5 shrink-0 text-ink-muted" />
              )}
              <span>{slot.shortLabel}</span>
              {partial && (
                <span className="font-mono tabular-nums text-[10px] opacity-80">
                  {activeDays}/7
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Vue mobile : sélecteur de jour + carte détaillée */}
      <div className="lg:hidden space-y-4">
        <div className="grid grid-cols-7 gap-1 bg-surface border border-line rounded-2xl p-1.5">
          {weekDays.map((d, idx) => {
            const dk = toDateKey(d);
            const active = idx === selectedMobileDayIdx;
            const isToday = isSameDay(d, today);
            const count = dayTotalsMap.get(dk)?.count ?? 0;
            const dayAllDisabled =
              (disabledCountByDay.get(dk) ?? 0) === MEAL_SLOTS.length;
            return (
              <button
                key={dk}
                type="button"
                onClick={() => setSelectedMobileDayIdx(idx)}
                className={cn(
                  "py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors min-h-[54px] cursor-pointer",
                  active
                    ? "bg-accent text-white"
                    : dayAllDisabled
                    ? "bg-surface-subtle/60 text-ink-subtle line-through opacity-75"
                    : isToday
                    ? "bg-accent-soft text-accent"
                    : "text-ink-muted hover:bg-surface-subtle"
                )}
              >
                <span className="text-[10px] capitalize opacity-85">
                  {format(d, "EEE", { locale: fr }).replace(".", "").slice(0, 3)}
                </span>
                <span className="font-mono tabular-nums text-xs font-semibold">
                  {format(d, "d")}
                </span>
                <span
                  className={cn(
                    "font-mono tabular-nums text-[9px] leading-none mt-0.5",
                    active ? "text-white/85" : count > 0 ? "text-protein font-semibold" : "text-transparent"
                  )}
                >
                  {dayAllDisabled ? "off" : count > 0 ? `${count}` : "·"}
                </span>
              </button>
            );
          })}
        </div>

        <section className="bg-surface border border-line rounded-2xl p-4 space-y-4">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-line">
            <div className="min-w-0">
              <h2
                className={cn(
                  "text-base font-semibold capitalize",
                  (disabledCountByDay.get(selectedMobileDateKey) ?? 0) ===
                    MEAL_SLOTS.length
                    ? "text-ink-subtle line-through"
                    : "text-ink"
                )}
              >
                {format(selectedMobileDay, "EEEE d MMMM", { locale: fr })}
              </h2>
              <p className="font-mono tabular-nums text-xs text-ink-muted mt-0.5">
                {Math.round(selectedMobileTotals.calories)} / {objectives.calories} kcal ·{" "}
                <span className="text-protein font-medium">
                  {Math.round(selectedMobileTotals.protein)} / {objectives.protein} g P
                </span>
                {isSameDay(selectedMobileDay, today) ? " · Auj." : ""}
              </p>
            </div>
            {(() => {
              const allDisabled =
                (disabledCountByDay.get(selectedMobileDateKey) ?? 0) ===
                MEAL_SLOTS.length;
              const dayLabel = format(selectedMobileDay, "EEEE d MMMM", {
                locale: fr,
              });
              return (
                <button
                  type="button"
                  onClick={() => handleToggleDay(selectedMobileDateKey, dayLabel)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 min-h-[34px] transition-colors",
                    allDisabled
                      ? "bg-surface-subtle hover:bg-line border-line-strong text-ink"
                      : "bg-canvas border-line text-ink-subtle hover:text-ink"
                  )}
                >
                  {allDisabled ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Réactiver
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Jour off
                    </>
                  )}
                </button>
              );
            })()}
          </div>

          <div className="space-y-4">
            {MEAL_SLOTS.map((slot) => {
              const Icon = slot.icon;
              const slotKey = `${selectedMobileDateKey}|${slot.id}`;
              const isDisabled = disabledSlotKeys.has(slotKey);
              const hiddenCount = hiddenCountBySlot.get(slotKey) ?? 0;
              const meals = mealsByDayAndSlot.get(slotKey) || [];
              return (
                <div key={slot.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={cn(
                        "inline-flex items-center gap-2 text-xs font-semibold",
                        isDisabled ? "text-ink-subtle line-through" : "text-ink"
                      )}
                    >
                      <Icon className="w-3.5 h-3.5 text-ink-muted" />
                      {slot.label}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleSingleSlot(selectedMobileDateKey, slot.id)
                        }
                        aria-label={
                          isDisabled
                            ? `Réactiver ${slot.label}`
                            : `Désactiver ${slot.label}`
                        }
                        title={
                          isDisabled
                            ? `Réactiver ${slot.label}`
                            : `Désactiver ${slot.label}`
                        }
                        className={cn(
                          "px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer min-h-[34px] transition-colors",
                          isDisabled
                            ? "bg-surface-subtle hover:bg-line text-ink"
                            : "bg-canvas border border-line text-ink-subtle hover:text-ink"
                        )}
                      >
                        {isDisabled ? (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            Réactiver
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Désactiver</span>
                          </>
                        )}
                      </button>
                      {!isDisabled && (
                        <button
                          type="button"
                          onClick={() =>
                            openAddModal(selectedMobileDateKey, slot.id)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-accent-soft text-accent text-xs font-medium inline-flex items-center gap-1 cursor-pointer min-h-[34px]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Ajouter
                        </button>
                      )}
                    </div>
                  </div>
                  {isDisabled ? (
                    <div className="rounded-xl border border-dashed border-line bg-surface-subtle/50 px-3 py-2.5 text-xs text-ink-subtle flex items-center justify-between gap-2">
                      <span>
                        Créneau désactivé (ignoré par le remplissage auto).
                      </span>
                      {hiddenCount > 0 && (
                        <span className="font-mono tabular-nums text-[11px] shrink-0">
                          {hiddenCount} masqué{hiddenCount > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  ) : meals.length > 0 ? (
                    <div className="space-y-2">{meals.map(renderMealCard)}</div>
                  ) : (
                    <p className="text-xs text-ink-subtle py-1">
                      Rien de prévu pour ce repas.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Vue bureau : grille 7 jours x 4 repas */}
      <div className="hidden lg:block bg-surface border border-line rounded-2xl overflow-hidden">
        <div className="grid grid-cols-[164px_repeat(4,minmax(0,1fr))] border-b border-line bg-surface-subtle/60">
          <div className="px-4 py-3 text-xs font-semibold text-ink-muted">
            Jour
          </div>
          {MEAL_SLOTS.map((slot) => {
            const Icon = slot.icon;
            const disabledCount = disabledCountByMealType[slot.id];
            const allDisabled = disabledCount === 7;
            const partial = disabledCount > 0 && disabledCount < 7;
            return (
              <div
                key={slot.id}
                className={cn(
                  "px-3 py-2.5 flex items-center justify-between gap-2 border-l border-line transition-colors",
                  allDisabled && "bg-surface-subtle/80"
                )}
              >
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-semibold min-w-0",
                    allDisabled ? "text-ink-subtle line-through" : "text-ink-muted"
                  )}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{slot.shortLabel}</span>
                  {partial && (
                    <span className="font-mono tabular-nums text-[10px] text-accent shrink-0">
                      {7 - disabledCount}/7
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleMealTypeForWeek(slot.id)}
                  aria-label={
                    allDisabled
                      ? `Réactiver toute la colonne ${slot.label}`
                      : `Désactiver toute la colonne ${slot.label}`
                  }
                  title={
                    allDisabled
                      ? `Réactiver toute la colonne ${slot.label}`
                      : `Désactiver toute la colonne ${slot.label}`
                  }
                  className={cn(
                    "p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0",
                    allDisabled
                      ? "bg-surface border-line-strong text-ink hover:border-accent/50 hover:text-accent"
                      : "border-transparent text-ink-subtle hover:text-ink hover:bg-surface"
                  )}
                >
                  {allDisabled ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="divide-y divide-line">
          {weekDays.map((day) => {
            const dk = toDateKey(day);
            const isToday = isSameDay(day, today);
            const dayDisabledCount = disabledCountByDay.get(dk) ?? 0;
            const dayAllDisabled = dayDisabledCount === MEAL_SLOTS.length;
            const dayLabel = format(day, "EEEE d MMMM", { locale: fr });
            const totals = dayTotalsMap.get(dk) || {
              calories: 0,
              protein: 0,
              count: 0,
            };
            const kcalPct = Math.min(
              100,
              Math.round((totals.calories / Math.max(1, objectives.calories)) * 100)
            );
            return (
              <div
                key={dk}
                className={cn(
                  "grid grid-cols-[164px_repeat(4,minmax(0,1fr))]",
                  isToday && !dayAllDisabled && "bg-accent-soft/25"
                )}
              >
                <div
                  className={cn(
                    "px-3.5 py-3.5 flex flex-col justify-between gap-2 transition-colors",
                    dayAllDisabled && "bg-surface-subtle/55"
                  )}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-sm font-semibold capitalize truncate",
                          dayAllDisabled
                            ? "text-ink-subtle line-through"
                            : isToday
                            ? "text-accent"
                            : "text-ink"
                        )}
                      >
                        {format(day, "EEEE", { locale: fr })}
                      </p>
                      <p className="text-xs text-ink-subtle tabular-nums">
                        {format(day, "d MMMM", { locale: fr })}
                        {isToday ? " · Auj." : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleDay(dk, dayLabel)}
                      aria-label={
                        dayAllDisabled
                          ? `Réactiver toute la journée ${dayLabel}`
                          : `Désactiver toute la journée ${dayLabel}`
                      }
                      title={
                        dayAllDisabled
                          ? `Réactiver toute la journée (${dayLabel})`
                          : `Désactiver toute la journée (${dayLabel})`
                      }
                      className={cn(
                        "p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0",
                        dayAllDisabled
                          ? "bg-surface border-line-strong text-ink hover:border-accent/50 hover:text-accent"
                          : "border-transparent text-ink-subtle hover:text-ink hover:bg-surface-subtle"
                      )}
                    >
                      {dayAllDisabled ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {totals.count > 0 && (
                    <div className="space-y-1">
                      <p className="font-mono tabular-nums text-[11px] text-ink-muted">
                        {Math.round(totals.calories)} kcal ·{" "}
                        <span className="text-protein font-medium">
                          {Math.round(totals.protein)} g P
                        </span>
                      </p>
                      <div className="h-1.5 bg-surface-subtle rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all duration-200",
                            totals.calories > objectives.calories
                              ? "bg-sugar"
                              : "bg-accent"
                          )}
                          style={{ width: `${kcalPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {MEAL_SLOTS.map((slot) => {
                  const slotKey = `${dk}|${slot.id}`;
                  const isDisabled = disabledSlotKeys.has(slotKey);
                  const hiddenCount = hiddenCountBySlot.get(slotKey) ?? 0;
                  const meals = mealsByDayAndSlot.get(slotKey) || [];
                  if (isDisabled) {
                    return (
                      <div
                        key={slot.id}
                        className="p-2.5 border-l border-line bg-surface-subtle/50 flex flex-col items-center justify-center gap-1.5 min-h-[112px] text-center"
                      >
                        <EyeOff className="w-3.5 h-3.5 text-ink-subtle" />
                        <p className="text-[11px] font-medium text-ink-subtle">
                          Désactivé
                        </p>
                        {hiddenCount > 0 && (
                          <p className="text-[10px] text-ink-subtle/80 tabular-nums">
                            {hiddenCount} repas masqué{hiddenCount > 1 ? "s" : ""}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => handleToggleSingleSlot(dk, slot.id)}
                          className="mt-1 px-2.5 py-1 rounded-lg bg-surface border border-line hover:border-accent/50 text-[11px] font-medium text-ink-muted hover:text-accent inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          Réactiver
                        </button>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={slot.id}
                      className="p-2.5 border-l border-line flex flex-col gap-2 min-h-[112px]"
                    >
                      {meals.map(renderMealCard)}
                      <div className="mt-auto flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAddModal(dk, slot.id)}
                          className="flex-1 py-1.5 px-2 rounded-lg border border-dashed border-line hover:border-accent/50 hover:bg-accent-soft/40 text-[11px] font-medium text-ink-subtle hover:text-accent inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          Planifier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSingleSlot(dk, slot.id)}
                          aria-label={`Désactiver ${slot.label}`}
                          title="Désactiver ce repas"
                          className="p-1.5 rounded-lg border border-transparent hover:border-line hover:bg-surface-subtle text-ink-subtle hover:text-ink transition-colors cursor-pointer shrink-0"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Petite note accueillante si la semaine est totalement vide */}
      {weekSummary.totalMeals === 0 && (
        <div className="bg-surface border border-line rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <BearLogo size="lg" />
          <div className="flex-1 space-y-1">
            <p className="text-sm font-semibold text-ink">
              Aucun repas planifié pour cette semaine
            </p>
            <p className="text-xs text-ink-muted">
              Ajoutez vos plats un par un ou laissez Nutri-Ours pré-remplir votre
              semaine avec des recettes hyperprotéinées variées, puis envoyez
              tous les ingrédients dans votre liste de courses partagée.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAutoFillWeek}
            className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Générer ma semaine
          </button>
        </div>
      )}

      {/* Modale d'ajout d'un repas planifié */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-xl bg-surface rounded-t-3xl sm:rounded-2xl border border-line max-h-[90dvh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Planifier un repas
                </h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Choisissez un ou plusieurs jours pour gagner du temps en cuisine
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Fermer"
                className="w-9 h-9 rounded-xl bg-surface-subtle hover:bg-line text-ink-muted hover:text-ink inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-line space-y-3 shrink-0 bg-canvas/60">
              {/* Sélection multi-jours */}
              <div className="grid grid-cols-7 gap-1">
                {weekDays.map((d) => {
                  const dk = toDateKey(d);
                  const selected = targetDateKeys.includes(dk);
                  return (
                    <button
                      key={dk}
                      type="button"
                      onClick={() => toggleTargetDateKey(dk)}
                      className={cn(
                        "py-1.5 px-1 rounded-lg text-[11px] font-medium flex flex-col items-center transition-colors cursor-pointer",
                        selected
                          ? "bg-accent text-white"
                          : "bg-surface border border-line text-ink-muted hover:text-ink"
                      )}
                    >
                      <span className="capitalize">
                        {format(d, "EEE", { locale: fr }).replace(".", "").slice(0, 3)}
                      </span>
                      <span className="font-mono tabular-nums text-[10px] opacity-90">
                        {format(d, "d")}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Type de repas */}
              <div className="grid grid-cols-4 gap-1 p-1 bg-surface-subtle rounded-xl">
                {MEAL_SLOTS.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setTargetMealType(slot.id)}
                    className={cn(
                      "py-1.5 px-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap truncate cursor-pointer",
                      targetMealType === slot.id
                        ? "bg-surface text-ink shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {slot.shortLabel}
                  </button>
                ))}
              </div>

              {/* Mode recette vs libre */}
              <div className="flex items-center gap-1 p-1 bg-surface-subtle rounded-xl">
                <button
                  type="button"
                  onClick={() => setPickerMode("recipe")}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    pickerMode === "recipe"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Recettes ({allRecipes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPickerMode("custom")}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    pickerMode === "custom"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Repas libre
                </button>
              </div>
            </div>

            {pickerMode === "recipe" ? (
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="px-5 py-3 space-y-2.5 border-b border-line shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Rechercher une recette ou ingrédient…"
                        className="w-full h-9 pl-9 pr-3 rounded-xl bg-canvas border border-line focus:border-accent focus:outline-none text-xs text-ink"
                      />
                    </div>
                    <div className="inline-flex items-center gap-1 p-1 bg-surface-subtle rounded-xl shrink-0">
                      {[1, 2, 3].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setServings(n)}
                          className={cn(
                            "px-2 py-1 rounded-lg font-mono text-[11px] font-medium cursor-pointer transition-colors",
                            servings === n
                              ? "bg-surface text-ink shadow-xs"
                              : "text-ink-muted hover:text-ink"
                          )}
                        >
                          ×{n}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {(
                        [
                          { id: "all", label: "Toutes" },
                          { id: "rupture", label: "Rupture" },
                          { id: "plat", label: "Plats" },
                          { id: "collation", label: "Collations" },
                          { id: "favorites", label: "Favoris" },
                        ] as { id: CategoryFilter; label: string }[]
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategoryFilter(cat.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer",
                            categoryFilter === cat.id
                              ? "bg-accent text-white"
                              : "bg-surface-subtle text-ink-muted hover:text-ink"
                          )}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <select
                      value={sortKey}
                      onChange={(e) => setSortKey(e.target.value as SortKey)}
                      aria-label="Trier les recettes"
                      className="text-[11px] font-medium text-ink-muted bg-transparent border border-line rounded-lg px-2 py-1 outline-none cursor-pointer"
                    >
                      <option value="protein">Tri : Protéines</option>
                      <option value="calories">Tri : Calories</option>
                      <option value="time">Tri : Rapidité</option>
                    </select>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-2">
                  {filteredRecipes.length === 0 ? (
                    <p className="text-xs text-ink-subtle text-center py-8">
                      Aucune recette trouvée pour ce filtre.
                    </p>
                  ) : (
                    filteredRecipes.map(({ recipe, totals }) => (
                      <button
                        key={recipe.id}
                        type="button"
                        onClick={() => handlePickRecipe(recipe)}
                        className="w-full text-left p-3 rounded-xl bg-canvas hover:bg-accent-soft/50 border border-line hover:border-accent/40 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink truncate">
                            {recipe.title}
                          </p>
                          <p className="text-[11px] text-ink-subtle mt-0.5 tabular-nums flex items-center gap-2 flex-wrap">
                            <span>{CATEGORY_LABELS[recipe.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="w-3 h-3" />
                              {recipe.prepMinutes} min
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {Math.round(totals.calories * servings)} kcal
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-protein font-medium">
                              {Math.round(totals.protein * servings)} g P
                            </span>
                          </p>
                        </div>
                        <span className="w-8 h-8 rounded-lg bg-surface border border-line text-accent inline-flex items-center justify-center shrink-0">
                          <Plus className="w-4 h-4" />
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitCustomMeal}
                className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 overflow-y-auto"
              >
                <label className="block">
                  <span className="text-xs font-medium text-ink-muted">
                    Nom du repas
                  </span>
                  <input
                    type="text"
                    required
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Ex. : Poke bowl saumon, Resto japonais…"
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-line focus:border-accent focus:outline-none text-sm text-ink"
                  />
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-xs text-ink-muted">Calories (kcal)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customCalories}
                      onChange={(e) => setCustomCalories(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-canvas border border-line focus:border-accent focus:outline-none font-mono tabular-nums text-sm text-ink"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-ink-muted">Protéines (g)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customProtein}
                      onChange={(e) => setCustomProtein(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-canvas border border-line focus:border-accent focus:outline-none font-mono tabular-nums text-sm text-ink"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-ink-muted">Lipides (g)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customFat}
                      onChange={(e) => setCustomFat(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-canvas border border-line focus:border-accent focus:outline-none font-mono tabular-nums text-sm text-ink"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-ink-muted">Sucres (g)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customSugar}
                      onChange={(e) => setCustomSugar(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-canvas border border-line focus:border-accent focus:outline-none font-mono tabular-nums text-sm text-ink"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-ink-muted">Glucides (g)</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={customCarbs}
                      onChange={(e) => setCustomCarbs(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl bg-canvas border border-line focus:border-accent focus:outline-none font-mono tabular-nums text-sm text-ink"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={!customTitle.trim()}
                  className="w-full py-2.5 px-4 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Ajouter à {targetDateKeys.length}{" "}
                  {targetDateKeys.length > 1 ? "jours" : "jour"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Confirmation de vidage de la semaine */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-surface border border-line rounded-2xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-ink">
                Vider cette semaine ?
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                Les {weekSummary.totalMeals} repas planifiés du {weekLabel} seront
                retirés du planning.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line text-xs font-medium text-ink cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearWeek(weekDateKeys);
                  setConfirmClearOpen(false);
                }}
                className="px-3.5 py-2 rounded-xl bg-sugar hover:opacity-90 text-xs font-medium text-white cursor-pointer"
              >
                Vider
              </button>
            </div>
          </div>
        </div>
      )}

      <GoogleSheetsSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        sheetConfig={sheetConfig}
        sync={sync}
        shoppingItems={shoppingItems}
        plannedMealsCount={plannedMeals.filter((m) => !isDisabledSlot(m)).length}
        onUpdateSheetConfig={onUpdateSheetConfig}
        onNotify={onNotify}
      />
    </div>
  );
}
