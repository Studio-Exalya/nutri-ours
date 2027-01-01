import React, { useEffect, useMemo, useState } from "react";
import { Check, ChefHat, Clock, Globe, Plus, Search, Trash2, X } from "lucide-react";
import { DietMealItem, FoodItem, LogEntry, MealType, Recipe } from "../types";
import {
  RECIPES,
  computeRecipePer100g,
  computeRecipeTotals,
  recipeToFoodItem,
} from "../data/recipes";
import {
  lookupBarcodeOpenFoodFacts,
  searchOpenFoodFacts,
} from "../services/foodApiService";
import { BarcodeScannerModal } from "./BarcodeScannerModal";
import { ScanBarcodeButton } from "./ScanBarcodeButton";
import { cn } from "../lib/utils";

interface LogFoodModalProps {
  isOpen: boolean;
  initialMealType: MealType;
  initialFood: FoodItem | null;
  initialRecipe?: Recipe | null;
  initialSearchMode?: "local" | "recipes" | "api";
  editingEntry: LogEntry | null;
  foodItems: FoodItem[];
  customRecipes?: Recipe[];
  onClose: () => void;
  onConfirmLog: (food: FoodItem, grams: number, mealType: MealType) => void;
  onConfirmLogRecipe?: (
    recipe: Recipe,
    servings: number,
    mealType: MealType,
    variant?: { title: string; ingredients: DietMealItem[] }
  ) => void;
  onUpdateLog: (entryId: string, grams: number, mealType: MealType) => void;
  onOpenNewFoodModal: () => void;
  onOpenNewRecipeModal?: (mealType: MealType) => void;
}

interface DraftIngredient extends DietMealItem {
  baseGrams: number;
}

function parseDecimal(raw: string): number {
  const n = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

const MEAL_OPTIONS: { id: MealType; label: string }[] = [
  { id: "breakfast", label: "Petit-déj." },
  { id: "lunch", label: "Déjeuner" },
  { id: "dinner", label: "Dîner" },
  { id: "snacks", label: "Collations" },
];

const MEAL_FULL_LABEL: Record<MealType, string> = {
  breakfast: "au petit-déjeuner",
  lunch: "au déjeuner",
  dinner: "au dîner",
  snacks: "aux collations",
};

export function LogFoodModal({
  isOpen,
  initialMealType,
  initialFood,
  initialRecipe = null,
  initialSearchMode = "local",
  editingEntry,
  foodItems,
  customRecipes = [],
  onClose,
  onConfirmLog,
  onConfirmLogRecipe,
  onUpdateLog,
  onOpenNewFoodModal,
  onOpenNewRecipeModal,
}: LogFoodModalProps) {
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(initialFood);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [recipeLogMode, setRecipeLogMode] = useState<"weight" | "ingredients">("weight");
  const [recipeWeightGrams, setRecipeWeightGrams] = useState<number>(100);
  const [recipeServings, setRecipeServings] = useState<number>(1);
  const [recipeDraftName, setRecipeDraftName] = useState("");
  const [recipeDraftIngredients, setRecipeDraftIngredients] = useState<DraftIngredient[]>([]);
  const [recipeAddMode, setRecipeAddMode] = useState<"closed" | "library" | "manual">("closed");
  const [ingFoodQuery, setIngFoodQuery] = useState("");
  const [ingLibraryGrams, setIngLibraryGrams] = useState("100");
  const [ingManualName, setIngManualName] = useState("");
  const [ingManualGrams, setIngManualGrams] = useState("100");
  const [ingManualKcal, setIngManualKcal] = useState("");
  const [ingManualProtein, setIngManualProtein] = useState("");
  const [ingManualFat, setIngManualFat] = useState("");
  const [ingManualSugar, setIngManualSugar] = useState("");
  const [ingManualCarbs, setIngManualCarbs] = useState("");
  const [recipeError, setRecipeError] = useState<string | null>(null);
  const [grams, setGrams] = useState<number>(initialFood?.servingGrams || 100);
  const [query, setQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"local" | "recipes" | "api">(initialSearchMode);
  const [apiResults, setApiResults] = useState<FoodItem[]>([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [barcodeLookupStatus, setBarcodeLookupStatus] = useState<string | null>(null);

  const selectRecipeForDraft = (recipe: Recipe) => {
    const per100 = computeRecipePer100g(recipe.ingredients);
    setSelectedRecipe(recipe);
    setRecipeLogMode("weight");
    setRecipeWeightGrams(Math.max(1, per100.totalGrams || 100));
    setRecipeServings(1);
    setRecipeDraftName(recipe.title);
    setRecipeDraftIngredients(
      recipe.ingredients.map((ing) => ({ ...ing, baseGrams: ing.grams }))
    );
    setRecipeAddMode("closed");
    setIngFoodQuery("");
    setIngLibraryGrams("100");
    setIngManualName("");
    setIngManualGrams("100");
    setIngManualKcal("");
    setIngManualProtein("");
    setIngManualFat("");
    setIngManualSugar("");
    setIngManualCarbs("");
    setRecipeError(null);
  };

  useEffect(() => {
    if (!isOpen) return;
    if (editingEntry) {
      setMealType(editingEntry.mealType);
      setGrams(editingEntry.weightGrams);
      const factor = editingEntry.weightGrams > 0 ? 100 / editingEntry.weightGrams : 1;
      setSelectedFood({
        id: editingEntry.foodId,
        name: editingEntry.foodName,
        brand: editingEntry.brand,
        caloriesPer100g: Math.round(editingEntry.calories * factor),
        proteinPer100g: Math.round(editingEntry.protein * factor * 10) / 10,
        fatPer100g: Math.round(editingEntry.fat * factor * 10) / 10,
        sugarPer100g: Math.round(editingEntry.sugar * factor * 10) / 10,
        carbsPer100g: Math.round(editingEntry.carbs * factor * 10) / 10,
        source: "local",
      });
      setSelectedRecipe(null);
    } else if (initialRecipe) {
      setMealType(initialMealType);
      setSelectedFood(null);
      selectRecipeForDraft(initialRecipe);
    } else {
      setMealType(initialMealType);
      setSelectedFood(initialFood);
      setGrams(initialFood?.servingGrams || 100);
      setSelectedRecipe(null);
      setRecipeServings(1);
      setRecipeDraftName("");
      setRecipeDraftIngredients([]);
      setRecipeAddMode("closed");
      setRecipeError(null);
    }
    setQuery("");
    setSearchMode(initialRecipe ? "recipes" : initialSearchMode);
    setApiResults([]);
    setApiError(null);
    setIsScannerOpen(false);
    setBarcodeLookupStatus(null);
  }, [isOpen, initialMealType, initialFood, initialRecipe, initialSearchMode, editingEntry]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!isOpen || searchMode !== "api" || trimmed.length < 3 || /^\d{8,14}$/.test(trimmed)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setApiLoading(true);
      setApiError(null);
      try {
        const res = await searchOpenFoodFacts(query, controller.signal);
        setApiResults(res);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setApiError("Impossible de joindre Open Food Facts pour le moment.");
        }
      } finally {
        setApiLoading(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, searchMode, query]);

  const allRecipes = useMemo(
    () => [...customRecipes, ...RECIPES],
    [customRecipes]
  );

  const recipeFoodItems = useMemo(
    () => allRecipes.map(recipeToFoodItem),
    [allRecipes]
  );

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foodItems.slice(0, 20);
    const matchingFoods = foodItems.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.brand?.toLowerCase().includes(q) ?? false) ||
        (f.category?.toLowerCase().includes(q) ?? false)
    );
    const matchingRecipes = recipeFoodItems.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.brand?.toLowerCase().includes(q) ?? false) ||
        (f.category?.toLowerCase().includes(q) ?? false)
    );
    return [...matchingRecipes, ...matchingFoods];
  }, [foodItems, recipeFoodItems, query]);

  const recipeMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? allRecipes.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.summary.toLowerCase().includes(q) ||
            r.ingredients.some((i) => i.name.toLowerCase().includes(q))
        )
      : allRecipes;
    return list.slice(0, 30).map((recipe) => ({
      recipe,
      totals: computeRecipeTotals(recipe.ingredients),
      per100g: computeRecipePer100g(recipe.ingredients),
    }));
  }, [allRecipes, query]);

  const draftIngredientFoodMatches = useMemo(() => {
    const q = ingFoodQuery.trim().toLowerCase();
    const list = q
      ? foodItems.filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            (f.brand?.toLowerCase().includes(q) ?? false)
        )
      : foodItems;
    return list.slice(0, 8);
  }, [foodItems, ingFoodQuery]);

  const draftTotals = useMemo(
    () => computeRecipeTotals(recipeDraftIngredients),
    [recipeDraftIngredients]
  );

  const handleChangeRecipeServings = (preset: number) => {
    setRecipeServings(preset);
    setRecipeDraftIngredients((prev) =>
      prev.map((item) => ({
        ...item,
        grams: Math.max(1, Math.round(item.baseGrams * preset)),
      }))
    );
  };

  const handleUpdateDraftGrams = (idx: number, raw: string) => {
    const nextGrams = Math.max(0, Math.round(parseDecimal(raw)));
    setRecipeDraftIngredients((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              grams: nextGrams,
              baseGrams: recipeServings > 0 ? nextGrams / recipeServings : nextGrams,
            }
          : item
      )
    );
  };

  const handleRemoveDraftIngredient = (idx: number) => {
    setRecipeDraftIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddDraftLibraryFood = (food: FoodItem) => {
    const addedGrams = Math.max(
      1,
      Math.round(parseDecimal(ingLibraryGrams) || food.servingGrams || 100)
    );
    setRecipeDraftIngredients((prev) => [
      ...prev,
      {
        name: food.name,
        grams: addedGrams,
        baseGrams: recipeServings > 0 ? addedGrams / recipeServings : addedGrams,
        caloriesPer100g: food.caloriesPer100g,
        proteinPer100g: food.proteinPer100g,
        fatPer100g: food.fatPer100g,
        sugarPer100g: food.sugarPer100g,
        carbsPer100g: food.carbsPer100g,
      },
    ]);
    setIngFoodQuery("");
    setIngLibraryGrams("100");
    setRecipeAddMode("closed");
    setRecipeError(null);
  };

  const handleAddDraftManualIngredient = () => {
    const trimmed = ingManualName.trim();
    if (!trimmed) {
      setRecipeError("Indiquez le nom de l’ingrédient.");
      return;
    }
    const addedGrams = Math.max(1, Math.round(parseDecimal(ingManualGrams) || 100));
    setRecipeDraftIngredients((prev) => [
      ...prev,
      {
        name: trimmed,
        grams: addedGrams,
        baseGrams: recipeServings > 0 ? addedGrams / recipeServings : addedGrams,
        caloriesPer100g: parseDecimal(ingManualKcal),
        proteinPer100g: parseDecimal(ingManualProtein),
        fatPer100g: parseDecimal(ingManualFat),
        sugarPer100g: parseDecimal(ingManualSugar),
        carbsPer100g: parseDecimal(ingManualCarbs),
      },
    ]);
    setIngManualName("");
    setIngManualGrams("100");
    setIngManualKcal("");
    setIngManualProtein("");
    setIngManualFat("");
    setIngManualSugar("");
    setIngManualCarbs("");
    setRecipeAddMode("closed");
    setRecipeError(null);
  };

  const handleApiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setApiLoading(true);
    setApiError(null);
    try {
      const res = await searchOpenFoodFacts(query);
      setApiResults(res);
    } catch {
      setApiError("Impossible de joindre Open Food Facts pour le moment.");
    } finally {
      setApiLoading(false);
    }
  };

  const handleBarcodeScanned = async (code: string) => {
    setIsScannerOpen(false);
    setSearchMode("api");
    setQuery(code);
    setApiResults([]);
    setApiError(null);
    setApiLoading(true);
    setBarcodeLookupStatus(`Recherche du code-barres ${code} sur Open Food Facts...`);
    try {
      const product = await lookupBarcodeOpenFoodFacts(code);
      if (!product) {
        setApiError(`Aucun produit trouvé pour le code-barres ${code} sur Open Food Facts.`);
      } else {
        setSelectedFood(product);
        setGrams(product.servingGrams || 100);
      }
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Impossible de joindre Open Food Facts pour le moment."
      );
    } finally {
      setApiLoading(false);
      setBarcodeLookupStatus(null);
    }
  };

  if (!isOpen) return null;

  const factor = Math.max(0, grams) / 100;
  const preview = selectedFood
    ? {
        calories: Math.round(selectedFood.caloriesPer100g * factor),
        protein: Math.round(selectedFood.proteinPer100g * factor * 10) / 10,
        fat: Math.round(selectedFood.fatPer100g * factor * 10) / 10,
        sugar: Math.round(selectedFood.sugarPer100g * factor * 10) / 10,
        carbs: Math.round(selectedFood.carbsPer100g * factor * 10) / 10,
      }
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[90dvh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-line shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-ink truncate">
              {editingEntry
                ? "Modifier l'entrée"
                : selectedRecipe
                ? selectedRecipe.title
                : selectedFood
                ? selectedFood.name
                : "Ajouter au repas"}
            </h2>
            {selectedFood?.brand && !selectedRecipe && (
              <p className="text-xs text-ink-subtle">{selectedFood.brand}</p>
            )}
            {selectedRecipe && (
              <p className="text-xs text-ink-subtle">
                {recipeDraftIngredients.length} ingrédient
                {recipeDraftIngredients.length > 1 ? "s" : ""} ·{" "}
                {selectedRecipe.prepMinutes} min
                {selectedRecipe.id.startsWith("custom-") ? " · Personnelle" : ""}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="px-6 pt-4 pb-2 shrink-0">
          <div className="grid grid-cols-4 gap-1 p-1 bg-surface-subtle rounded-xl">
            {MEAL_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setMealType(opt.id)}
                className={cn(
                  "py-2 text-[11px] sm:text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap",
                  mealType === opt.id
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {selectedRecipe ? (() => {
          const per100 = computeRecipePer100g(selectedRecipe.ingredients);
          const weightFactor = recipeWeightGrams / 100;
          const weightPreview = {
            calories: Math.round(per100.caloriesPer100g * weightFactor),
            protein: Math.round(per100.proteinPer100g * weightFactor * 10) / 10,
            fat: Math.round(per100.fatPer100g * weightFactor * 10) / 10,
            sugar: Math.round(per100.sugarPer100g * weightFactor * 10) / 10,
            carbs: Math.round(per100.carbsPer100g * weightFactor * 10) / 10,
          };
          const halfGrams = Math.max(1, Math.round(per100.totalGrams / 2));
          const weightPresets = Array.from(
            new Set([100, 150, 200, 250, 300, halfGrams, per100.totalGrams].filter((n) => n > 0))
          ).sort((a, b) => a - b);

          return (
          <div className="flex flex-col flex-1 min-h-0">
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRecipe(null)}
                  className="text-xs font-medium text-accent hover:underline cursor-pointer"
                >
                  ← Choisir une autre recette
                </button>
                <div className="inline-flex p-1 bg-surface-subtle rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRecipeLogMode("weight")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                      recipeLogMode === "weight"
                        ? "bg-surface text-ink shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    Au poids (g)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecipeLogMode("ingredients")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                      recipeLogMode === "ingredients"
                        ? "bg-surface text-ink shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    Par ingrédients
                  </button>
                </div>
              </div>

              {recipeLogMode === "weight" ? (
                <div className="space-y-5">
                  <div className="bg-surface-subtle rounded-xl px-3.5 py-2.5 border border-line/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-accent">
                      Pour 100 g · recette complète {per100.totalGrams} g
                    </span>
                    <span className="font-mono tabular-nums text-ink-muted">
                      <span className="text-ink font-semibold">
                        {per100.caloriesPer100g} kcal
                      </span>
                      {" · "}
                      <span className="text-protein">{per100.proteinPer100g} g P</span>
                      {" · "}
                      <span className="text-fat">{per100.fatPer100g} g L</span>
                      {" · "}
                      <span className="text-sugar">{per100.sugarPer100g} g S</span>
                      {" · "}
                      <span className="text-carbs">{per100.carbsPer100g} g G</span>
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-ink-muted mb-2">
                      Poids consommé de la recette (grammes)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        max="5000"
                        value={recipeWeightGrams}
                        onChange={(e) =>
                          setRecipeWeightGrams(Math.max(0, Number(e.target.value)))
                        }
                        autoFocus
                        className="w-full px-4 py-3 bg-surface-subtle rounded-xl font-mono tabular-nums text-2xl font-semibold text-ink outline-none focus:ring-2 focus:ring-accent"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-subtle font-medium">
                        g
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2.5">
                      {weightPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setRecipeWeightGrams(preset)}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer",
                            recipeWeightGrams === preset
                              ? "bg-ink text-white"
                              : "bg-surface-subtle text-ink-muted hover:text-ink"
                          )}
                        >
                          {preset === per100.totalGrams
                            ? `Tout (${preset} g)`
                            : preset === halfGrams && preset !== 100 && preset !== 150 && preset !== 200 && preset !== 250 && preset !== 300
                              ? `½ (${preset} g)`
                              : `${preset} g`}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-2 pt-4 border-t border-line text-center">
                    <div>
                      <p className="font-mono tabular-nums text-lg font-semibold text-ink">
                        {weightPreview.calories}
                      </p>
                      <p className="text-[11px] text-ink-subtle">kcal</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-lg font-semibold text-protein">
                        {weightPreview.protein} g
                      </p>
                      <p className="text-[11px] text-ink-subtle">Protéines</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-lg font-semibold text-fat">
                        {weightPreview.fat} g
                      </p>
                      <p className="text-[11px] text-ink-subtle">Lipides</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-lg font-semibold text-sugar">
                        {weightPreview.sugar} g
                      </p>
                      <p className="text-[11px] text-ink-subtle">Sucres</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-lg font-semibold text-carbs">
                        {weightPreview.carbs} g
                      </p>
                      <p className="text-[11px] text-ink-subtle">Glucides</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-ink-subtle">
                    Besoin d’adapter un ingrédient juste pour ce repas ? Passez en mode{" "}
                    <button
                      type="button"
                      onClick={() => setRecipeLogMode("ingredients")}
                      className="text-accent font-medium hover:underline cursor-pointer"
                    >
                      Par ingrédients
                    </button>
                    .
                  </p>
                </div>
              ) : (
                <>
              {recipeError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-sugar/10 border border-sugar/25 text-xs font-medium text-sugar">
                  {recipeError}
                </div>
              )}

              <label className="block">
                <span className="text-xs font-medium text-ink">
                  Nom affiché dans ce repas
                </span>
                <input
                  type="text"
                  value={recipeDraftName}
                  onChange={(e) => {
                    setRecipeDraftName(e.target.value);
                    if (recipeError) setRecipeError(null);
                  }}
                  className="mt-1 w-full px-3.5 py-2 bg-canvas border border-line rounded-xl text-sm outline-none focus:border-accent"
                />
                <p className="text-[11px] text-ink-subtle mt-1">
                  Toute modification ici ne s’applique qu’à ce repas (recette de base inchangée).
                </p>
              </label>

              <div>
                <label className="block text-xs font-medium text-ink-muted mb-1.5">
                  Nombre de portions
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[0.5, 1, 1.5, 2, 3].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleChangeRecipeServings(preset)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer",
                        recipeServings === preset
                          ? "bg-ink text-white"
                          : "bg-surface-subtle text-ink-muted hover:text-ink"
                      )}
                    >
                      ×{preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-surface-subtle rounded-xl p-3 grid grid-cols-5 gap-1.5 text-center border border-line/70">
                <div>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-ink">
                    {Math.round(draftTotals.calories)}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-ink-subtle">kcal</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-protein">
                    {Math.round(draftTotals.protein * 10) / 10} g
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-ink-subtle">Prot.</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-fat">
                    {Math.round(draftTotals.fat * 10) / 10} g
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-ink-subtle">Lipides</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-sugar">
                    {Math.round(draftTotals.sugar * 10) / 10} g
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-ink-subtle">Sucres</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-carbs">
                    {Math.round(draftTotals.carbs * 10) / 10} g
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-ink-subtle">Gluc.</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">
                    Ingrédients ({recipeDraftIngredients.length})
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setRecipeAddMode((m) => (m === "library" ? "closed" : "library"))
                      }
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer",
                        recipeAddMode === "library"
                          ? "bg-ink text-white"
                          : "bg-surface-subtle text-ink-muted hover:text-ink"
                      )}
                    >
                      <Plus className="w-3 h-3" />
                      Aliment
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRecipeAddMode((m) => (m === "manual" ? "closed" : "manual"))
                      }
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer",
                        recipeAddMode === "manual"
                          ? "bg-ink text-white"
                          : "bg-surface-subtle text-ink-muted hover:text-ink"
                      )}
                    >
                      <Plus className="w-3 h-3" />
                      Manuel
                    </button>
                  </div>
                </div>

                {recipeAddMode === "library" && (
                  <div className="bg-canvas border border-line rounded-xl p-3 space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={ingFoodQuery}
                          onChange={(e) => setIngFoodQuery(e.target.value)}
                          placeholder="Rechercher dans Mes aliments…"
                          className="w-full pl-8 pr-3 py-1.5 bg-surface border border-line rounded-lg text-xs outline-none focus:border-accent"
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ingLibraryGrams}
                          onChange={(e) => setIngLibraryGrams(e.target.value)}
                          aria-label="Grammes"
                          className="w-14 px-2 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs text-center outline-none focus:border-accent"
                        />
                        <span className="text-xs text-ink-subtle">g</span>
                      </div>
                    </div>
                    <div className="max-h-36 overflow-y-auto divide-y divide-line rounded-lg border border-line bg-surface">
                      {draftIngredientFoodMatches.length === 0 ? (
                        <p className="px-3 py-3 text-xs text-ink-subtle text-center">
                          Aucun aliment trouvé. Utilisez « + Manuel ».
                        </p>
                      ) : (
                        draftIngredientFoodMatches.map((food) => (
                          <button
                            key={food.id}
                            type="button"
                            onClick={() => handleAddDraftLibraryFood(food)}
                            className="w-full px-3 py-2 text-left hover:bg-accent-soft/40 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-ink truncate">
                                {food.name}
                              </p>
                              <p className="text-[10px] font-mono tabular-nums text-ink-subtle">
                                {Math.round(food.caloriesPer100g)} kcal ·{" "}
                                {food.proteinPer100g.toFixed(1)} g P / 100 g
                              </p>
                            </div>
                            <span className="text-[11px] font-medium text-accent shrink-0">
                              Ajouter
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {recipeAddMode === "manual" && (
                  <div className="bg-canvas border border-line rounded-xl p-3 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={ingManualName}
                        onChange={(e) => setIngManualName(e.target.value)}
                        placeholder="Nom (ex. : Huile d’olive)"
                        className="col-span-2 px-3 py-1.5 bg-surface border border-line rounded-lg text-xs outline-none focus:border-accent"
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ingManualGrams}
                          onChange={(e) => setIngManualGrams(e.target.value)}
                          placeholder="100"
                          className="w-full px-2 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs text-center outline-none focus:border-accent"
                        />
                        <span className="text-[11px] text-ink-subtle">g</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      <label className="block">
                        <span className="text-[10px] text-ink-muted">kcal/100g</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ingManualKcal}
                          onChange={(e) => setIngManualKcal(e.target.value)}
                          placeholder="0"
                          className="mt-0.5 w-full px-2 py-1 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-ink-muted">Prot./100g</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ingManualProtein}
                          onChange={(e) => setIngManualProtein(e.target.value)}
                          placeholder="0"
                          className="mt-0.5 w-full px-2 py-1 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-ink-muted">Lip./100g</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ingManualFat}
                          onChange={(e) => setIngManualFat(e.target.value)}
                          placeholder="0"
                          className="mt-0.5 w-full px-2 py-1 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-ink-muted">Suc./100g</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ingManualSugar}
                          onChange={(e) => setIngManualSugar(e.target.value)}
                          placeholder="0"
                          className="mt-0.5 w-full px-2 py-1 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] text-ink-muted">Gluc./100g</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ingManualCarbs}
                          onChange={(e) => setIngManualCarbs(e.target.value)}
                          placeholder="0"
                          className="mt-0.5 w-full px-2 py-1 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddDraftManualIngredient}
                      className="px-3 py-1.5 rounded-lg bg-accent-soft hover:bg-accent text-accent hover:text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Ajouter l’ingrédient
                    </button>
                  </div>
                )}

                <ul className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
                  {recipeDraftIngredients.length === 0 ? (
                    <li className="px-3.5 py-5 text-center text-xs text-ink-subtle">
                      Aucun ingrédient. Ajoutez-en un ci-dessus.
                    </li>
                  ) : (
                    recipeDraftIngredients.map((ing, idx) => {
                      const f = ing.grams / 100;
                      return (
                        <li
                          key={`${ing.name}-${idx}`}
                          className="px-3 py-2 flex items-center gap-2.5"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-ink truncate">
                              {ing.name}
                            </p>
                            <p className="text-[10px] font-mono tabular-nums text-ink-subtle">
                              {Math.round(ing.caloriesPer100g * f)} kcal ·{" "}
                              {(ing.proteinPer100g * f).toFixed(1)} g P
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={String(ing.grams)}
                              onChange={(e) =>
                                handleUpdateDraftGrams(idx, e.target.value)
                              }
                              aria-label={`Grammes de ${ing.name}`}
                              className="w-14 px-2 py-1 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs text-right outline-none focus:border-accent"
                            />
                            <span className="text-[11px] text-ink-subtle">g</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveDraftIngredient(idx)}
                            aria-label={`Retirer ${ing.name}`}
                            className="p-1.5 text-ink-subtle hover:text-sugar rounded-lg transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
                </>
              )}
            </div>

            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6 border-t border-line bg-surface shrink-0">
              {recipeLogMode === "weight" ? (
                <button
                  type="button"
                  disabled={recipeWeightGrams <= 0}
                  onClick={() => {
                    if (recipeWeightGrams <= 0) return;
                    onConfirmLog(
                      recipeToFoodItem(selectedRecipe),
                      recipeWeightGrams,
                      mealType
                    );
                  }}
                  className="w-full py-3 bg-accent hover:bg-accent-hover disabled:opacity-50 text-white rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Ajouter {recipeWeightGrams} g {MEAL_FULL_LABEL[mealType]}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const cleanName = recipeDraftName.trim();
                    if (!cleanName) {
                      setRecipeError("Donnez un nom à cette recette.");
                      return;
                    }
                    const valid = recipeDraftIngredients.filter(
                      (i) => i.name.trim().length > 0 && i.grams > 0
                    );
                    if (valid.length === 0) {
                      setRecipeError("Ajoutez au moins un ingrédient avec un poids supérieur à 0 g.");
                      return;
                    }
                    if (onConfirmLogRecipe) {
                      onConfirmLogRecipe(selectedRecipe, recipeServings, mealType, {
                        title: cleanName,
                        ingredients: valid.map(({ baseGrams: _b, ...item }) => item),
                      });
                    }
                  }}
                  className="w-full py-3 bg-accent hover:bg-accent-hover text-white rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Ajouter la recette {MEAL_FULL_LABEL[mealType]}
                </button>
              )}
            </div>
          </div>
          );
        })() : selectedFood ? (
          <div className="p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-5 overflow-y-auto">
            {!editingEntry && (
              <button
                onClick={() => setSelectedFood(null)}
                className="text-xs font-medium text-accent hover:underline cursor-pointer"
              >
                ← Choisir un autre aliment
              </button>
            )}

            <div>
              <label className="block text-xs font-medium text-ink-muted mb-2">
                Poids de la portion (grammes)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={grams}
                  onChange={(e) => setGrams(Math.max(0, Number(e.target.value)))}
                  autoFocus
                  className="w-full px-4 py-3 bg-surface-subtle rounded-xl font-mono tabular-nums text-2xl font-semibold text-ink outline-none focus:ring-2 focus:ring-accent"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-ink-subtle font-medium">
                  g
                </span>
              </div>
              <div className="flex flex-wrap gap-2 mt-2.5">
                {[30, 50, 100, 150, 200, 250].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGrams(preset)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer",
                      grams === preset
                        ? "bg-ink text-white"
                        : "bg-surface-subtle text-ink-muted hover:text-ink"
                    )}
                  >
                    {preset} g
                  </button>
                ))}
              </div>
            </div>

            {preview && (
              <div className="grid grid-cols-5 gap-2 pt-4 border-t border-line text-center">
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-ink">
                    {preview.calories}
                  </p>
                  <p className="text-[11px] text-ink-subtle">kcal</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-protein">
                    {preview.protein} g
                  </p>
                  <p className="text-[11px] text-ink-subtle">Protéines</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-fat">
                    {preview.fat} g
                  </p>
                  <p className="text-[11px] text-ink-subtle">Lipides</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-sugar">
                    {preview.sugar} g
                  </p>
                  <p className="text-[11px] text-ink-subtle">Sucres</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-carbs">
                    {preview.carbs} g
                  </p>
                  <p className="text-[11px] text-ink-subtle">Glucides</p>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                if (grams <= 0) return;
                if (editingEntry) {
                  onUpdateLog(editingEntry.id, grams, mealType);
                } else {
                  onConfirmLog(selectedFood, grams, mealType);
                }
              }}
              className="w-full py-3 bg-accent hover:bg-accent-hover text-white rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {editingEntry
                ? "Mettre à jour"
                : `Ajouter ${MEAL_FULL_LABEL[mealType]}`}
            </button>
          </div>
        ) : (
          <div className="flex flex-col flex-1 min-h-0">
            <div className="px-6 py-3 space-y-3 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setSearchMode("local")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0",
                    searchMode === "local"
                      ? "bg-ink text-white"
                      : "bg-surface-subtle text-ink-muted hover:text-ink"
                  )}
                >
                  Aliments ({foodItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode("recipes")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0",
                    searchMode === "recipes"
                      ? "bg-ink text-white"
                      : "bg-surface-subtle text-ink-muted hover:text-ink"
                  )}
                >
                  <ChefHat className="w-3.5 h-3.5" />
                  Recettes ({allRecipes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSearchMode("api")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0",
                    searchMode === "api"
                      ? "bg-ink text-white"
                      : "bg-surface-subtle text-ink-muted hover:text-ink"
                  )}
                >
                  <Globe className="w-3.5 h-3.5" />
                  API
                </button>
                {searchMode === "local" && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewFoodModal();
                    }}
                    className="ml-auto text-xs font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Créer
                  </button>
                )}
                {searchMode === "recipes" && onOpenNewRecipeModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewRecipeModal(mealType);
                    }}
                    className="ml-auto text-xs font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Créer
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <form
                  onSubmit={searchMode === "api" ? handleApiSubmit : (e) => e.preventDefault()}
                  className="relative flex-1 min-w-0"
                >
                  <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoFocus
                    placeholder={
                      searchMode === "api"
                        ? "Rechercher sur Open Food Facts..."
                        : searchMode === "recipes"
                        ? "Rechercher une recette ou ingrédient..."
                        : "Rechercher dans mes aliments..."
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-subtle rounded-xl text-sm outline-none focus:ring-2 focus:ring-accent"
                  />
                </form>

                {searchMode !== "recipes" && (
                  <ScanBarcodeButton
                    onClick={() => setIsScannerOpen(true)}
                    label="Scanner"
                    tooltipPosition="bottom"
                    compact
                  />
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-4 divide-y divide-line">
              {searchMode === "recipes" ? (
                <>
                  {recipeMatches.map(({ recipe, per100g }) => (
                    <button
                      key={recipe.id}
                      type="button"
                      onClick={() => selectRecipeForDraft(recipe)}
                      className="w-full text-left px-3 py-3 hover:bg-surface-subtle rounded-xl transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">
                          {recipe.title}
                        </p>
                        <p className="text-xs text-ink-subtle tabular-nums truncate flex items-center gap-1.5 mt-0.5">
                          <span className="inline-flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />
                            {recipe.prepMinutes} min
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{per100g.proteinPer100g} g P/100 g</span>
                          <span aria-hidden="true">·</span>
                          <span>{per100g.totalGrams} g</span>
                          {recipe.id.startsWith("custom-") && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-accent font-medium">
                                Personnelle
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-xs text-ink-muted shrink-0">
                        {per100g.caloriesPer100g} kcal/100 g
                      </span>
                    </button>
                  ))}
                  {recipeMatches.length === 0 && (
                    <div className="py-10 text-center space-y-2">
                      <p className="text-sm text-ink-muted">
                        Aucune recette ne correspond à « {query} ».
                      </p>
                      {onOpenNewRecipeModal && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenNewRecipeModal(mealType);
                          }}
                          className="text-xs font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Créer une nouvelle recette
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  {searchMode === "api" && apiLoading && (
                    <p className="py-10 text-center text-sm text-ink-muted">
                      {barcodeLookupStatus || "Recherche sur Open Food Facts..."}
                    </p>
                  )}
                  {searchMode === "api" && apiError && (
                    <p className="py-8 text-center text-sm text-sugar px-4">{apiError}</p>
                  )}
                  {searchMode === "api" && !apiLoading && !apiError && apiResults.length === 0 && (
                    <p className="py-10 text-center text-xs text-ink-muted px-6">
                      Saisissez au moins 3 lettres pour rechercher parmi des millions de produits sur Open Food Facts.
                    </p>
                  )}

                  {(searchMode === "local" ? localMatches : apiResults).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSelectedFood(item);
                        setGrams(item.servingGrams || 100);
                      }}
                      className="w-full text-left px-3 py-3 hover:bg-surface-subtle rounded-xl transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{item.name}</p>
                        <p className="text-xs text-ink-subtle tabular-nums truncate">
                          {item.brand ? `${item.brand} · ` : ""}
                          {item.proteinPer100g} g P · {item.fatPer100g} g L · {item.sugarPer100g} g S
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-xs text-ink-muted shrink-0">
                        {item.caloriesPer100g} kcal/100 g
                      </span>
                    </button>
                  ))}

                  {searchMode === "local" && localMatches.length === 0 && (
                    <div className="py-10 text-center space-y-2">
                      <p className="text-sm text-ink-muted">Aucun résultat dans Mes aliments.</p>
                      <button
                        onClick={() => setSearchMode("api")}
                        className="text-xs font-medium text-accent hover:underline cursor-pointer"
                      >
                        Rechercher « {query} » sur l'API Open Food Facts →
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleBarcodeScanned}
      />
    </div>
  );
}
