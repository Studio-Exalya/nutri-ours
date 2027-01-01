import React, { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, X } from "lucide-react";
import { computeRecipePer100g, computeRecipeTotals } from "../data/recipes";
import {
  DietMealItem,
  FoodItem,
  MealType,
  Recipe,
  RecipeCategory,
} from "../types";
import { cn } from "../lib/utils";

interface CreateRecipeModalProps {
  isOpen: boolean;
  editingRecipe: Recipe | null;
  foodItems: FoodItem[];
  onClose: () => void;
  onSave: (recipe: Recipe) => void;
}

type IngredientMode = "library" | "manual";

const CATEGORY_OPTIONS: { id: RecipeCategory; label: string }[] = [
  { id: "rupture", label: "Rupture de jeûne" },
  { id: "plat", label: "Déjeuner / Dîner" },
  { id: "collation", label: "Collation" },
];

const MEAL_OPTIONS: { id: MealType; label: string }[] = [
  { id: "breakfast", label: "Matin" },
  { id: "lunch", label: "Déjeuner" },
  { id: "dinner", label: "Dîner" },
  { id: "snacks", label: "Collations" },
];

function parseDecimal(raw: string): number {
  const n = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export function CreateRecipeModal({
  isOpen,
  editingRecipe,
  foodItems,
  onClose,
  onSave,
}: CreateRecipeModalProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<RecipeCategory>("plat");
  const [defaultMeal, setDefaultMeal] = useState<MealType>("lunch");
  const [prepMinutes, setPrepMinutes] = useState("15");
  const [summary, setSummary] = useState("");
  const [fastingTip, setFastingTip] = useState("");
  const [ingredients, setIngredients] = useState<DietMealItem[]>([]);
  const [steps, setSteps] = useState<string[]>([""]);

  // Ingredient builder
  const [ingredientMode, setIngredientMode] =
    useState<IngredientMode>("library");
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
    if (!isOpen) return;
    if (editingRecipe) {
      setTitle(editingRecipe.title);
      setCategory(editingRecipe.category);
      setDefaultMeal(editingRecipe.defaultMeal);
      setPrepMinutes(String(editingRecipe.prepMinutes));
      setSummary(editingRecipe.summary);
      setFastingTip(editingRecipe.fastingTip);
      setIngredients(editingRecipe.ingredients.map((i) => ({ ...i })));
      setSteps(editingRecipe.steps.length > 0 ? [...editingRecipe.steps] : [""]);
    } else {
      setTitle("");
      setCategory("plat");
      setDefaultMeal("lunch");
      setPrepMinutes("15");
      setSummary("");
      setFastingTip("");
      setIngredients([]);
      setSteps([""]);
    }
    setIngredientMode("library");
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
  }, [isOpen, editingRecipe]);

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

  const totals = useMemo(
    () => computeRecipeTotals(ingredients),
    [ingredients]
  );

  const per100g = useMemo(
    () => computeRecipePer100g(ingredients),
    [ingredients]
  );

  if (!isOpen) return null;

  const handleAddLibraryFood = (food: FoodItem) => {
    const grams = Math.max(
      1,
      Math.round(parseDecimal(libraryGrams) || food.servingGrams || 100)
    );
    setIngredients((prev) => [
      ...prev,
      {
        name: food.name,
        grams,
        caloriesPer100g: food.caloriesPer100g,
        proteinPer100g: food.proteinPer100g,
        fatPer100g: food.fatPer100g,
        sugarPer100g: food.sugarPer100g,
        carbsPer100g: food.carbsPer100g,
      },
    ]);
    setFoodQuery("");
    setLibraryGrams("100");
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
        name: trimmed,
        grams,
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
    setError(null);
  };

  const handleUpdateIngredientGrams = (idx: number, raw: string) => {
    const grams = Math.max(0, Math.round(parseDecimal(raw)));
    setIngredients((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, grams } : item))
    );
  };

  const handleRemoveIngredient = (idx: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleStepChange = (idx: number, value: string) => {
    setSteps((prev) => prev.map((s, i) => (i === idx ? value : s)));
  };

  const handleAddStep = () => {
    setSteps((prev) => [...prev, ""]);
  };

  const handleRemoveStep = (idx: number) => {
    setSteps((prev) => (prev.length <= 1 ? [""] : prev.filter((_, i) => i !== idx)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Donnez un nom à votre recette.");
      return;
    }
    const validIngredients = ingredients.filter(
      (i) => i.name.trim().length > 0 && i.grams > 0
    );
    if (validIngredients.length === 0) {
      setError("Ajoutez au moins un ingrédient avec un poids supérieur à 0 g.");
      return;
    }

    const cleanSteps = steps.map((s) => s.trim()).filter(Boolean);
    const prep = Math.max(1, Math.round(parseDecimal(prepMinutes) || 15));

    const recipe: Recipe = {
      id: editingRecipe ? editingRecipe.id : `custom-${crypto.randomUUID()}`,
      title: cleanTitle,
      category,
      defaultMeal,
      prepMinutes: prep,
      image: editingRecipe?.image,
      summary:
        summary.trim() ||
        `Recette personnelle (${validIngredients.length} ingrédient${
          validIngredients.length > 1 ? "s" : ""
        }).`,
      fastingTip:
        fastingTip.trim() ||
        "Pensez à bien vous hydrater avant et après ce repas.",
      ingredients: validIngredients,
      steps:
        cleanSteps.length > 0
          ? cleanSteps
          : ["Assemblez les ingrédients selon vos préférences et servez."],
    };

    onSave(recipe);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 border-b border-line shrink-0">
          <div>
            <h2 className="text-lg font-bold text-ink leading-snug">
              {editingRecipe ? "Modifier la recette" : "Créer une recette"}
            </h2>
            <p className="text-xs text-ink-subtle mt-0.5">
              Enregistrée localement et sauvegardée dans votre feuille de log Google Sheets.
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

        <div className="overflow-y-auto p-5 sm:p-6 space-y-6 flex-1">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-sugar/10 border border-sugar/25 text-xs font-medium text-sugar">
              {error}
            </div>
          )}

          {/* Informations générales */}
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-ink">
                Nom de la recette <span className="text-sugar">*</span>
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Ex. : Bowl poulet citron & quinoa"
                className="mt-1.5 w-full px-3.5 py-2.5 bg-canvas border border-line rounded-xl text-sm outline-none focus:border-accent"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-ink-muted">
                  Catégorie
                </span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as RecipeCategory)}
                  className="mt-1 w-full px-3 py-2.5 bg-canvas border border-line rounded-xl text-sm sm:text-xs font-medium text-ink outline-none focus:border-accent cursor-pointer"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-ink-muted">
                  Repas par défaut
                </span>
                <select
                  value={defaultMeal}
                  onChange={(e) => setDefaultMeal(e.target.value as MealType)}
                  className="mt-1 w-full px-3 py-2.5 bg-canvas border border-line rounded-xl text-sm sm:text-xs font-medium text-ink outline-none focus:border-accent cursor-pointer"
                >
                  {MEAL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-ink-muted">
                  Préparation (min)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 bg-canvas border border-line rounded-xl font-mono tabular-nums text-sm sm:text-xs outline-none focus:border-accent"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-ink-muted">
                Description courte
              </span>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Ex. : Rapide, rassasiant et riche en protéines pour le midi."
                className="mt-1 w-full px-3.5 py-2 bg-canvas border border-line rounded-xl text-sm sm:text-xs outline-none focus:border-accent"
              />
            </label>
          </div>

          {/* Totaux macros en direct (recette complète + équivalent pour 100 g) */}
          <div className="bg-surface-subtle rounded-xl p-3.5 border border-line/70 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-ink-subtle">
              <span className="font-medium text-ink-muted">Recette complète</span>
              <span className="font-mono tabular-nums">
                Poids total : {per100g.totalGrams} g
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-center">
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
            {per100g.totalGrams > 0 && (
              <div className="pt-2 border-t border-line/70 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]">
                <span className="font-medium text-accent">Pour 100 g</span>
                <span className="font-mono tabular-nums text-ink-muted">
                  <span className="text-ink font-semibold">
                    {per100g.caloriesPer100g} kcal
                  </span>
                  {" · "}
                  <span className="text-protein">{per100g.proteinPer100g} g P</span>
                  {" · "}
                  <span className="text-fat">{per100g.fatPer100g} g L</span>
                  {" · "}
                  <span className="text-sugar">{per100g.sugarPer100g} g S</span>
                  {" · "}
                  <span className="text-carbs">{per100g.carbsPer100g} g G</span>
                </span>
              </div>
            )}
          </div>

          {/* Ingrédients */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Ingrédients (1 portion) · {ingredients.length}
              </h3>

              <div className="inline-flex p-1 bg-surface-subtle rounded-xl">
                <button
                  type="button"
                  onClick={() => setIngredientMode("library")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    ingredientMode === "library"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Depuis Mes aliments
                </button>
                <button
                  type="button"
                  onClick={() => setIngredientMode("manual")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    ingredientMode === "manual"
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  Ingrédient manuel
                </button>
              </div>
            </div>

            {ingredientMode === "library" ? (
              <div className="bg-canvas border border-line rounded-xl p-3 space-y-2.5">
                <div className="flex gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={foodQuery}
                      onChange={(e) => setFoodQuery(e.target.value)}
                      placeholder="Rechercher un aliment…"
                      className="w-full pl-9 pr-3 py-2 bg-surface border border-line rounded-xl text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={libraryGrams}
                      onChange={(e) => setLibraryGrams(e.target.value)}
                      aria-label="Quantité en grammes"
                      className="w-16 px-2.5 py-2 bg-surface border border-line rounded-xl font-mono tabular-nums text-sm sm:text-xs text-center outline-none focus:border-accent"
                    />
                    <span className="text-xs text-ink-subtle">g</span>
                  </div>
                </div>

                <div className="max-h-44 overflow-y-auto divide-y divide-line rounded-lg border border-line bg-surface">
                  {matchingFoods.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-ink-subtle text-center">
                      Aucun aliment trouvé. Passez en mode « Ingrédient manuel ».
                    </p>
                  ) : (
                    matchingFoods.map((food) => (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => handleAddLibraryFood(food)}
                        className="w-full px-3 py-2 text-left hover:bg-accent-soft/40 flex items-center justify-between gap-3 transition-colors cursor-pointer"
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
                        <span className="px-2 py-1 rounded-lg bg-accent-soft text-accent text-[11px] font-medium inline-flex items-center gap-1 shrink-0">
                          <Plus className="w-3 h-3" />
                          Ajouter
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-canvas border border-line rounded-xl p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="sm:col-span-2 block">
                    <span className="text-[11px] text-ink-muted">
                      Nom de l’ingrédient
                    </span>
                    <input
                      type="text"
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="Ex. : Filet de poulet"
                      className="mt-1 w-full px-3 py-2 bg-surface border border-line rounded-xl text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-ink-muted">
                      Poids (g)
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualGrams}
                      onChange={(e) => setManualGrams(e.target.value)}
                      className="mt-1 w-full px-3 py-2 bg-surface border border-line rounded-xl font-mono tabular-nums text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <label className="block">
                    <span className="text-[11px] text-ink-muted">kcal/100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualKcal}
                      onChange={(e) => setManualKcal(e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-ink-muted">Prot./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualProtein}
                      onChange={(e) => setManualProtein(e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-ink-muted">Lip./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualFat}
                      onChange={(e) => setManualFat(e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-ink-muted">Suc./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualSugar}
                      onChange={(e) => setManualSugar(e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-ink-muted">Gluc./100g</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={manualCarbs}
                      onChange={(e) => setManualCarbs(e.target.value)}
                      placeholder="0"
                      className="mt-1 w-full px-2.5 py-1.5 bg-surface border border-line rounded-lg font-mono tabular-nums text-sm sm:text-xs outline-none focus:border-accent"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleAddManualIngredient}
                  className="px-3.5 py-2 rounded-xl bg-accent-soft hover:bg-accent text-accent hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter l’ingrédient
                </button>
              </div>
            )}

            {/* Liste des ingrédients ajoutés */}
            {ingredients.length > 0 && (
              <ul className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-surface">
                {ingredients.map((item, idx) => {
                  const factor = item.grams / 100;
                  return (
                    <li
                      key={`${item.name}-${idx}`}
                      className="px-3.5 py-2.5 flex items-center gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-ink truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-ink-subtle">
                          {Math.round(item.caloriesPer100g * factor)} kcal ·{" "}
                          {(item.proteinPer100g * factor).toFixed(1)} g P
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={String(item.grams)}
                          onChange={(e) =>
                            handleUpdateIngredientGrams(idx, e.target.value)
                          }
                          aria-label={`Grammes de ${item.name}`}
                          className="w-16 px-2 py-1.5 bg-canvas border border-line rounded-lg font-mono tabular-nums text-xs text-right outline-none focus:border-accent"
                        />
                        <span className="text-[11px] text-ink-subtle">g</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredient(idx)}
                        aria-label={`Retirer ${item.name}`}
                        className="p-1.5 text-ink-subtle hover:text-sugar rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Étapes de préparation */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                Étapes de préparation
              </h3>
              <button
                type="button"
                onClick={handleAddStep}
                className="text-xs font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter une étape
              </button>
            </div>

            <div className="space-y-2">
              {steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="w-6 h-9 flex items-center justify-center font-mono tabular-nums text-xs text-ink-subtle shrink-0">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={step}
                    onChange={(e) => handleStepChange(idx, e.target.value)}
                    placeholder={`Étape ${idx + 1}…`}
                    className="flex-1 px-3 py-2 bg-canvas border border-line rounded-xl text-sm sm:text-xs outline-none focus:border-accent"
                  />
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(idx)}
                      aria-label={`Supprimer l’étape ${idx + 1}`}
                      className="p-2 text-ink-subtle hover:text-sugar rounded-lg transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Astuce jeûne intermittent */}
          <label className="block">
            <span className="text-xs font-medium text-ink-muted">
              Astuce jeûne intermittent (optionnel)
            </span>
            <input
              type="text"
              value={fastingTip}
              onChange={(e) => setFastingTip(e.target.value)}
              placeholder="Ex. : Idéal pour rompre le jeûne en douceur à midi."
              className="mt-1 w-full px-3.5 py-2 bg-canvas border border-line rounded-xl text-sm sm:text-xs outline-none focus:border-accent"
            />
          </label>
        </div>

        <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6 border-t border-line bg-surface shrink-0 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-surface-subtle hover:bg-line text-xs sm:text-sm font-medium text-ink transition-colors cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            {editingRecipe ? "Enregistrer les modifications" : "Créer la recette"}
          </button>
        </div>
      </form>
    </div>
  );
}
