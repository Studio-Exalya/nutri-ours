import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { FoodItem, LogEntry, LoggedRecipeGroup, MealType } from "../types";
import { cn } from "../lib/utils";

interface EditLoggedRecipeModalProps {
  isOpen: boolean;
  group: LoggedRecipeGroup | null;
  foodItems: FoodItem[];
  onClose: () => void;
  onSave: (
    recipeGroupId: string,
    updatedEntries: LogEntry[],
    mealType: MealType,
    recipeName: string
  ) => void;
  onDeleteGroup: (recipeGroupId: string) => void;
}

interface EditableIngredient {
  entryId?: string;
  foodId: string;
  foodName: string;
  brand?: string;
  weightGrams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  sugarPer100g: number;
  carbsPer100g: number;
}

type AddMode = "closed" | "library" | "manual";

const MEAL_OPTIONS: { id: MealType; label: string }[] = [
  { id: "breakfast", label: "Petit-déj." },
  { id: "lunch", label: "Déjeuner" },
  { id: "dinner", label: "Dîner" },
  { id: "snacks", label: "Collations" },
];

function parseDecimal(raw: string): number {
  const n = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export function EditLoggedRecipeModal({
  isOpen,
  group,
  foodItems,
  onClose,
  onSave,
  onDeleteGroup,
}: EditLoggedRecipeModalProps) {
  const [recipeName, setRecipeName] = useState("");
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [ingredients, setIngredients] = useState<EditableIngredient[]>([]);
  const [addMode, setAddMode] = useState<AddMode>("closed");
  const [foodQuery, setFoodQuery] = useState("");
  const [libraryGrams, setLibraryGrams] = useState("100");
  const [manualName, setManualName] = useState("");
  const [manualGrams, setManualGrams] = useState("100");
  const [manualKcal, setManualKcal] = useState("");
  const [manualProtein, setManualProtein] = useState("");
  const [manualFat, setManualFat] = useState("");
  const [manualSugar, setManualSugar] = useState("");
  const [manualCarbs, setManualCarbs] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !group) return;
    setRecipeName(group.recipeName);
    setMealType(group.mealType);
    setIngredients(
      group.entries.map((entry) => {
        const factor = entry.weightGrams > 0 ? 100 / entry.weightGrams : 0;
        return {
          entryId: entry.id,
          foodId: entry.foodId,
          foodName: entry.foodName,
          brand: entry.brand,
          weightGrams: Math.round(entry.weightGrams),
          caloriesPer100g: entry.calories * factor,
          proteinPer100g: entry.protein * factor,
          fatPer100g: entry.fat * factor,
          sugarPer100g: entry.sugar * factor,
          carbsPer100g: entry.carbs * factor,
        };
      })
    );
    setAddMode("closed");
    setFoodQuery("");
    setLibraryGrams("100");
    setManualName("");
    setManualGrams("100");
    setManualKcal("");
    setManualProtein("");
    setManualFat("");
    setManualSugar("");
    setManualCarbs("");
    setError(null);
  }, [isOpen, group]);

  const matchingFoods = useMemo(() => {
    const q = foodQuery.trim().toLowerCase();
    const list = q
      ? foodItems.filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            (f.brand && f.brand.toLowerCase().includes(q))
        )
      : foodItems;
    return list.slice(0, 8);
  }, [foodItems, foodQuery]);

  const totals = useMemo(() => {
    return ingredients.reduce(
      (acc, ing) => {
        const f = Math.max(0, ing.weightGrams) / 100;
        return {
          calories: acc.calories + ing.caloriesPer100g * f,
          protein: acc.protein + ing.proteinPer100g * f,
          fat: acc.fat + ing.fatPer100g * f,
          sugar: acc.sugar + ing.sugarPer100g * f,
          carbs: acc.carbs + ing.carbsPer100g * f,
        };
      },
      { calories: 0, protein: 0, fat: 0, sugar: 0, carbs: 0 }
    );
  }, [ingredients]);

  if (!isOpen || !group) return null;

  const handleUpdateGrams = (idx: number, raw: string) => {
    const grams = Math.max(0, Math.round(parseDecimal(raw)));
    setIngredients((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, weightGrams: grams } : item))
    );
  };

  const handleRemoveIngredient = (idx: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddLibraryFood = (food: FoodItem) => {
    const grams = Math.max(
      1,
      Math.round(parseDecimal(libraryGrams) || food.servingGrams || 100)
    );
    setIngredients((prev) => [
      ...prev,
      {
        foodId: food.id,
        foodName: food.name,
        brand: food.brand,
        weightGrams: grams,
        caloriesPer100g: food.caloriesPer100g,
        proteinPer100g: food.proteinPer100g,
        fatPer100g: food.fatPer100g,
        sugarPer100g: food.sugarPer100g,
        carbsPer100g: food.carbsPer100g,
      },
    ]);
    setFoodQuery("");
    setLibraryGrams("100");
    setAddMode("closed");
    setError(null);
  };

  const handleAddManualIngredient = () => {
    const trimmed = manualName.trim();
    if (!trimmed) {
      setError("Indiquez le nom de l’ingrédient.");
      return;
    }
    const grams = Math.max(1, Math.round(parseDecimal(manualGrams) || 100));
    setIngredients((prev) => [
      ...prev,
      {
        foodId: `custom-ing-${crypto.randomUUID()}`,
        foodName: trimmed,
        weightGrams: grams,
        caloriesPer100g: parseDecimal(manualKcal),
        proteinPer100g: parseDecimal(manualProtein),
        fatPer100g: parseDecimal(manualFat),
        sugarPer100g: parseDecimal(manualSugar),
        carbsPer100g: parseDecimal(manualCarbs),
      },
    ]);
    setManualName("");
    setManualGrams("100");
    setManualKcal("");
    setManualProtein("");
    setManualFat("");
    setManualSugar("");
    setManualCarbs("");
    setAddMode("closed");
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = recipeName.trim();
    if (!cleanName) {
      setError("Donnez un nom à cette recette.");
      return;
    }
    const valid = ingredients.filter(
      (i) => i.foodName.trim().length > 0 && i.weightGrams > 0
    );
    if (valid.length === 0) {
      setError("Gardez au moins un ingrédient avec un poids supérieur à 0 g.");
      return;
    }

    const baseTimestamp = group.entries[0]?.timestamp ?? Date.now();
    const updatedEntries: LogEntry[] = valid.map((ing, idx) => {
      const factor = ing.weightGrams / 100;
      return {
        id: ing.entryId || crypto.randomUUID(),
        dateKey: group.dateKey,
        mealType,
        foodId: ing.foodId,
        foodName: ing.foodName,
        brand: ing.brand,
        weightGrams: ing.weightGrams,
        timestamp: baseTimestamp + idx,
        calories: ing.caloriesPer100g * factor,
        protein: ing.proteinPer100g * factor,
        fat: ing.fatPer100g * factor,
        sugar: ing.sugarPer100g * factor,
        carbs: ing.carbsPer100g * factor,
        recipeGroupId: group.recipeGroupId,
        recipeId: group.recipeId,
        recipeName: cleanName,
      };
    });

    onSave(group.recipeGroupId, updatedEntries, mealType, cleanName);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-line shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-ink leading-snug">
              Modifier la variante pour ce repas
            </h2>
            <p className="text-xs text-ink-subtle mt-0.5">
              Ne modifie que ce repas du journal — la recette de base reste inchangée.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-sugar/10 border border-sugar/25 text-xs font-medium text-sugar">
              {error}
            </div>
          )}

          {/* Repas cible */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-surface-subtle rounded-xl">
            {MEAL_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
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

          {/* Nom local */}
          <label className="block">
            <span className="text-xs font-medium text-ink">
              Nom affiché dans ce repas
            </span>
            <input
              type="text"
              value={recipeName}
              onChange={(e) => {
                setRecipeName(e.target.value);
                if (error) setError(null);
              }}
              className="mt-1.5 w-full px-3.5 py-2.5 bg-canvas border border-line rounded-xl text-sm outline-none focus:border-accent"
            />
          </label>

          {/* Totaux macros en direct */}
          <div className="bg-surface-subtle rounded-xl p-3.5 grid grid-cols-5 gap-1.5 text-center border border-line/70">
            <div>
              <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-ink">
                {Math.round(totals.calories)}
              </p>
              <p className="text-[10px] sm:text-[11px] text-ink-subtle">kcal</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-protein">
                {Math.round(totals.protein)} g
              </p>
              <p className="text-[10px] sm:text-[11px] text-ink-subtle">Prot.</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-fat">
                {Math.round(totals.fat)} g
              </p>
              <p className="text-[10px] sm:text-[11px] text-ink-subtle">Lipides</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-sugar">
                {Math.round(totals.sugar)} g
              </p>
              <p className="text-[10px] sm:text-[11px] text-ink-subtle">Sucres</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-sm sm:text-base font-semibold text-carbs">
                {Math.round(totals.carbs)} g
              </p>
              <p className="text-[10px] sm:text-[11px] text-ink-subtle">Gluc.</p>
            </div>
          </div>

          {/* Liste des ingrédients modifiables */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Ingrédients ({ingredients.length})
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setAddMode((m) => (m === "library" ? "closed" : "library"))
                  }
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer",
                    addMode === "library"
                      ? "bg-ink text-white"
                      : "bg-surface-subtle text-ink-muted hover:text-ink"
                  )}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aliment
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAddMode((m) => (m === "manual" ? "closed" : "manual"))
                  }
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer",
                    addMode === "manual"
                      ? "bg-ink text-white"
                      : "bg-surface-subtle text-ink-muted hover:text-ink"
                  )}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Manuel
                </button>
              </div>
            </div>

            {addMode === "library" && (
              <div className="bg-canvas border border-line rounded-xl p-3 space-y-2.5">
                <div className="flex gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={foodQuery}
                      onChange={(e) => setFoodQuery(e.target.value)}
                      placeholder="Rechercher dans Mes aliments…"
                      className="w-full pl-9 pr-3 py-2 bg-surface border border-line rounded-xl text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={libraryGrams}
                      onChange={(e) => setLibraryGrams(e.target.value)}
                      aria-label="Grammes"
                      className="w-16 px-2 py-2 bg-surface border border-line rounded-xl font-mono tabular-nums text-sm sm:text-xs text-center outline-none focus:border-accent"
                    />
                    <span className="text-xs text-ink-subtle">g</span>
                  </div>
                </div>
                <div className="max-h-40 overflow-y-auto divide-y divide-line rounded-lg border border-line bg-surface">
                  {matchingFoods.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-ink-subtle text-center">
                      Aucun aliment trouvé. Utilisez « + Manuel ».
                    </p>
                  ) : (
                    matchingFoods.map((food) => (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => handleAddLibraryFood(food)}
                        className="w-full px-3 py-2 text-left hover:bg-accent-soft/40 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-ink truncate">
                            {food.name}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-ink-subtle">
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

            {addMode === "manual" && (
              <div className="bg-canvas border border-line rounded-xl p-3 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Nom (ex. : Huile d’olive)"
                    className="sm:col-span-2 px-3 py-2 bg-surface border border-line rounded-xl text-sm sm:text-xs outline-none focus:border-accent"
                  />
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualGrams}
                      onChange={(e) => setManualGrams(e.target.value)}
                      placeholder="100"
                      className="flex-1 px-2.5 py-2 bg-surface border border-line rounded-xl font-mono tabular-nums text-sm sm:text-xs text-center outline-none focus:border-accent"
                    />
                    <span className="text-xs text-ink-subtle">g</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <label className="block">
                    <span className="text-[10px] text-ink-muted">kcal/100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualKcal}
                      onChange={(e) => setManualKcal(e.target.value)}
                      placeholder="0"
                      className="mt-0.5 w-full px-2 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-ink-muted">Prot./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualProtein}
                      onChange={(e) => setManualProtein(e.target.value)}
                      placeholder="0"
                      className="mt-0.5 w-full px-2 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-ink-muted">Lip./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualFat}
                      onChange={(e) => setManualFat(e.target.value)}
                      placeholder="0"
                      className="mt-0.5 w-full px-2 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-ink-muted">Suc./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualSugar}
                      onChange={(e) => setManualSugar(e.target.value)}
                      placeholder="0"
                      className="mt-0.5 w-full px-2 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] text-ink-muted">Gluc./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualCarbs}
                      onChange={(e) => setManualCarbs(e.target.value)}
                      placeholder="0"
                      className="mt-0.5 w-full px-2 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-xs outline-none focus:border-accent"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleAddManualIngredient}
                  className="px-3 py-1.5 rounded-lg bg-accent-soft hover:bg-accent text-accent hover:text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter l’ingrédient
                </button>
              </div>
            )}

            <ul className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-surface">
              {ingredients.length === 0 ? (
                <li className="px-4 py-6 text-center text-xs text-ink-subtle">
                  Aucun ingrédient. Ajoutez-en un ci-dessus ou supprimez cette recette du repas.
                </li>
              ) : (
                ingredients.map((item, idx) => {
                  const f = item.weightGrams / 100;
                  return (
                    <li
                      key={`${item.entryId || item.foodId}-${idx}`}
                      className="px-3.5 py-2.5 flex items-center gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-ink truncate">
                          {item.foodName}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-ink-subtle">
                          {Math.round(item.caloriesPer100g * f)} kcal ·{" "}
                          {(item.proteinPer100g * f).toFixed(1)} g P
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={String(item.weightGrams)}
                          onChange={(e) => handleUpdateGrams(idx, e.target.value)}
                          aria-label={`Grammes de ${item.foodName}`}
                          className="w-16 px-2 py-1.5 bg-canvas border border-line rounded-lg font-mono tabular-nums text-xs text-right outline-none focus:border-accent"
                        />
                        <span className="text-[11px] text-ink-subtle">g</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredient(idx)}
                        aria-label={`Retirer ${item.foodName}`}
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
        </div>

        <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6 border-t border-line bg-surface shrink-0 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => {
              onDeleteGroup(group.recipeGroupId);
              onClose();
            }}
            className="px-3 py-2.5 rounded-xl text-xs font-medium text-sugar hover:bg-sugar/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Retirer du repas</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2.5 rounded-xl bg-surface-subtle hover:bg-line text-xs font-medium text-ink transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 sm:px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Enregistrer la variante
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
