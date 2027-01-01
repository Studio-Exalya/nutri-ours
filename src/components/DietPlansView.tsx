import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Clock,
  FileJson,
  Heart,
  Pencil,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import {
  DIET_PLANS,
  computeMealTotals,
  computePlanDayTotals,
} from "../data/dietPlans";
import { RECIPES, computeRecipePer100g, computeRecipeTotals } from "../data/recipes";
import { DietPlan, FoodItem, MealType, Recipe, RecipeCategory } from "../types";
import { CreateRecipeModal } from "./CreateRecipeModal";
import { ImportRecipesJsonModal } from "./ImportRecipesJsonModal";
import { copyTextToClipboard } from "../lib/foodJsonImport";
import { buildGeminiRecipePrompt } from "../lib/recipeJsonImport";
import { cn } from "../lib/utils";
import bearHeroSrc from "../assets/images/nutri_ours_hero_1798556913541.jpg";

interface DietPlansViewProps {
  activeDietId: string;
  favoriteRecipeIds: string[];
  customRecipes: Recipe[];
  foodItems: FoodItem[];
  onApplyPlan: (plan: DietPlan) => void;
  onLogPlanMeal: (plan: DietPlan, mealType: MealType) => void;
  onLogFullPlanDay: (plan: DietPlan) => void;
  onLogRecipe: (recipe: Recipe, mealType: MealType) => void;
  onAddRecipeToShoppingList: (recipe: Recipe, servings: number) => void;
  onToggleFavoriteRecipe: (recipeId: string) => void;
  onSaveCustomRecipe: (recipe: Recipe) => void;
  onImportCustomRecipes: (recipes: Recipe[]) => void;
  onDeleteCustomRecipe: (id: string) => void;
}

const MEAL_LABELS: Record<MealType, string> = {
  breakfast: "Petit-déjeuner",
  lunch: "Déjeuner",
  dinner: "Dîner",
  snacks: "Collations",
};

const CATEGORY_LABELS: Record<RecipeCategory, string> = {
  rupture: "Rupture de jeûne",
  plat: "Déjeuner / Dîner",
  collation: "Collation",
};

type CategoryFilter = "all" | "custom" | "favorites" | RecipeCategory;
type SortKey = "protein" | "calories" | "time";

function isCustomRecipe(recipe: Recipe): boolean {
  return recipe.id.startsWith("custom-");
}

export function DietPlansView({
  activeDietId,
  favoriteRecipeIds,
  customRecipes,
  foodItems,
  onApplyPlan,
  onLogPlanMeal,
  onLogFullPlanDay,
  onLogRecipe,
  onAddRecipeToShoppingList,
  onToggleFavoriteRecipe,
  onSaveCustomRecipe,
  onImportCustomRecipes,
  onDeleteCustomRecipe,
}: DietPlansViewProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<string>(activeDietId);
  const [showSampleDay, setShowSampleDay] = useState(false);

  // Recipe browser state
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [maxPrepMin, setMaxPrepMin] = useState<number | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("protein");
  const [openRecipe, setOpenRecipe] = useState<Recipe | null>(null);
  const [recipeTargetMeal, setRecipeTargetMeal] = useState<MealType>("lunch");
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [confirmDeleteRecipe, setConfirmDeleteRecipe] = useState<Recipe | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [openImportWithPrompt, setOpenImportWithPrompt] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  const selectedPlan =
    DIET_PLANS.find((p) => p.id === selectedPlanId) || DIET_PLANS[0];
  const dayTotals = computePlanDayTotals(selectedPlan);
  const isActive = selectedPlan.id === activeDietId;
  const favSet = useMemo(() => new Set(favoriteRecipeIds), [favoriteRecipeIds]);

  const allRecipes = useMemo(
    () => [...customRecipes, ...RECIPES],
    [customRecipes]
  );

  const enrichedRecipes = useMemo(
    () =>
      allRecipes.map((r) => ({
        recipe: r,
        totals: computeRecipeTotals(r.ingredients),
        per100g: computeRecipePer100g(r.ingredients),
      })),
    [allRecipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRecipes
      .filter(({ recipe }) => {
        if (categoryFilter === "favorites" && !favSet.has(recipe.id)) return false;
        if (categoryFilter === "custom" && !isCustomRecipe(recipe)) return false;
        if (
          categoryFilter !== "all" &&
          categoryFilter !== "favorites" &&
          categoryFilter !== "custom" &&
          recipe.category !== categoryFilter
        ) {
          return false;
        }
        if (maxPrepMin !== null && recipe.prepMinutes > maxPrepMin) return false;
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
  }, [enrichedRecipes, categoryFilter, maxPrepMin, searchQuery, sortKey, favSet]);

  const openRecipeDetail = (recipe: Recipe) => {
    setOpenRecipe(recipe);
    setRecipeTargetMeal(recipe.defaultMeal);
  };

  const handleOpenCreateRecipe = () => {
    setEditingRecipe(null);
    setIsCreatorOpen(true);
  };

  const handleOpenEditRecipe = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setIsCreatorOpen(true);
  };

  const handleSaveRecipe = (recipe: Recipe) => {
    onSaveCustomRecipe(recipe);
    setIsCreatorOpen(false);
    setEditingRecipe(null);
    if (openRecipe && openRecipe.id === recipe.id) {
      setOpenRecipe(recipe);
    }
  };

  const handleCopyGeminiPrompt = async () => {
    const ok = await copyTextToClipboard(buildGeminiRecipePrompt());
    if (ok) {
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 2500);
    } else {
      setOpenImportWithPrompt(true);
      setIsImportModalOpen(true);
    }
  };

  const handleImportRecipes = (recipes: Recipe[]) => {
    onImportCustomRecipes(recipes);
    setCategoryFilter("custom");
  };

  return (
    <div className="space-y-8">
      {/* En-tête illustré Nutri-Ours orienté Hyperprotéiné + Jeûne intermittent */}
      <section className="relative overflow-hidden bg-surface border border-line rounded-2xl">
        <img
          src={bearHeroSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="hidden sm:block absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none opacity-95"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-0 bg-gradient-to-r from-[#F5EFE6]/95 via-[#F5EFE6]/82 to-transparent pointer-events-none"
        />
        <div className="relative p-5 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-accent tabular-nums">
              Programme actif · Hyperprotéiné & Jeûne intermittent · 100 kg → 80 kg
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
              Régime & Recettes
            </h1>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">
              Choisissez votre fenêtre de jeûne (16:8 recommandé), appliquez vos
              cibles quotidiennes en un clic et piochez dans les{" "}
              {allRecipes.length} recettes hyperprotéinées ci-dessous pour varier vos
              repas tout en gardant vos macros.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-5 sm:gap-6 pt-3 lg:pt-0 sm:bg-surface/85 sm:backdrop-blur-xs sm:border sm:border-line sm:rounded-xl sm:px-4 sm:py-3 shrink-0 lg:text-right">
            <div>
              <p className="font-mono tabular-nums text-lg font-semibold text-ink">
                {selectedPlan.fastingHours}:{24 - (selectedPlan.fastingHours ?? 16)}
              </p>
              <p className="text-xs text-ink-subtle">jeûne</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-lg font-semibold text-protein">
                {selectedPlan.objectives.protein} g
              </p>
              <p className="text-xs text-ink-subtle">protéines / j</p>
            </div>
            <div>
              <p className="font-mono tabular-nums text-lg font-semibold text-sugar">
                ≤ {selectedPlan.objectives.sugar} g
              </p>
              <p className="text-xs text-ink-subtle">sucres / j</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sélecteur des 3 protocoles de jeûne hyperprotéinés */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DIET_PLANS.map((plan) => {
            const selected = plan.id === selectedPlan.id;
            const active = plan.id === activeDietId;
            return (
              <button
                key={plan.id}
                onClick={() => setSelectedPlanId(plan.id)}
                className={cn(
                  "text-left bg-surface rounded-2xl p-5 border transition-all cursor-pointer flex flex-col justify-between gap-4",
                  selected
                    ? "border-accent ring-1 ring-accent"
                    : "border-line hover:border-line-strong"
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" />
                      {plan.eatingWindow}
                    </span>
                    {active && <span className="text-accent font-medium">Actif</span>}
                  </div>
                  <h2 className="text-base font-semibold text-ink mt-2">
                    {plan.name}
                  </h2>
                  <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                    {plan.bestFor}
                  </p>
                </div>

                <div className="flex items-baseline gap-3 pt-3 border-t border-line font-mono tabular-nums text-xs">
                  <span className="font-semibold text-ink">
                    {plan.objectives.calories} kcal
                  </span>
                  <span className="text-protein">{plan.objectives.protein} g P</span>
                  <span className="text-fat">{plan.objectives.fat} g L</span>
                  <span className="text-sugar">{plan.objectives.sugar} g S</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Détail compact du protocole sélectionné */}
        <div className="bg-surface border border-line rounded-2xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs text-ink-subtle tabular-nums">
                {selectedPlan.subtitle}
              </p>
              <p className="text-sm text-ink-muted mt-1.5 leading-relaxed">
                {selectedPlan.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={() => onApplyPlan(selectedPlan)}
                className={cn(
                  "px-4 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  isActive
                    ? "bg-accent-soft text-accent"
                    : "bg-accent text-white hover:bg-accent-hover"
                )}
              >
                {isActive ? (
                  <>
                    <Check className="w-4 h-4" />
                    Protocole actif
                  </>
                ) : (
                  <>
                    Appliquer ce protocole
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
              <button
                onClick={() => setShowSampleDay((v) => !v)}
                className="px-4 py-2.5 rounded-xl text-sm font-medium bg-surface-subtle text-ink hover:bg-line transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showSampleDay ? "Masquer la journée type" : "Voir la journée type"}
              </button>
            </div>
          </div>

          {/* Journée type dépliable */}
          {showSampleDay && (
            <div className="pt-5 border-t border-line space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-xs font-semibold text-ink mb-2">À privilégier</h3>
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {selectedPlan.rulesFavor.map((r) => (
                      <li key={r}>— {r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-ink mb-2">À éviter</h3>
                  <ul className="space-y-1.5 text-xs text-ink-muted">
                    {selectedPlan.rulesAvoid.map((r) => (
                      <li key={r}>— {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-line">
                <p className="text-xs font-mono tabular-nums text-ink-muted">
                  Journée type : {Math.round(dayTotals.calories)} kcal ·{" "}
                  {Math.round(dayTotals.protein)} g P · {Math.round(dayTotals.fat)} g L ·{" "}
                  {Math.round(dayTotals.sugar)} g S
                </p>
                <button
                  onClick={() => onLogFullPlanDay(selectedPlan)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium bg-accent-soft text-accent hover:bg-accent hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Ajouter toute la journée au journal
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                {(["breakfast", "lunch", "dinner", "snacks"] as MealType[]).map(
                  (mealType) => {
                    const items = selectedPlan.sampleDay[mealType];
                    const mt = computeMealTotals(items);
                    return (
                      <div key={mealType} className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-semibold text-ink">
                            {MEAL_LABELS[mealType]}
                          </h4>
                          {items.length > 0 && (
                            <button
                              onClick={() => onLogPlanMeal(selectedPlan, mealType)}
                              className="text-[11px] font-medium text-accent hover:underline cursor-pointer"
                            >
                              + Ajouter
                            </button>
                          )}
                        </div>
                        {items.length === 0 ? (
                          <p className="text-xs text-ink-subtle leading-relaxed">
                            Phase de jeûne (eau, café noir, thé sans sucre)
                          </p>
                        ) : (
                          <>
                            <p className="text-[11px] font-mono tabular-nums text-ink-subtle">
                              {Math.round(mt.calories)} kcal · {Math.round(mt.protein)} g P
                            </p>
                            <ul className="space-y-1 text-xs text-ink-muted">
                              {items.map((item) => (
                                <li key={`${mealType}-${item.name}`}>
                                  {item.name} ({item.grams} g)
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bibliothèque de 100 recettes hyperprotéinées */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Recettes hyperprotéinées & jeûne intermittent
            </h2>
            <p className="text-xs text-ink-subtle tabular-nums mt-1">
              {filteredRecipes.length} recettes affichées sur {allRecipes.length} ·
              Macros calculées au gramme près
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              aria-label="Trier les recettes"
              className="px-3 py-2 bg-surface border border-line rounded-xl text-xs font-medium text-ink outline-none focus:border-accent cursor-pointer"
            >
              <option value="protein">Trier : plus protéinées</option>
              <option value="calories">Trier : moins caloriques</option>
              <option value="time">Trier : plus rapides</option>
            </select>

            <button
              type="button"
              onClick={handleCopyGeminiPrompt}
              className={cn(
                "px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                promptCopied
                  ? "bg-accent-soft border-accent/40 text-accent"
                  : "bg-surface border-line text-ink hover:border-accent hover:text-accent"
              )}
            >
              {promptCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Prompt copié
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-accent" />
                  Prompt Gemini
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenImportWithPrompt(false);
                setIsImportModalOpen(true);
              }}
              className="px-3 py-2 rounded-xl bg-surface border border-line text-ink hover:border-accent hover:text-accent text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5" />
              Import JSON
            </button>

            <button
              type="button"
              onClick={handleOpenCreateRecipe}
              className="px-3.5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Créer une recette
            </button>
          </div>
        </div>

        {/* Filtres + Recherche */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom ou ingrédient (poulet, skyr, saumon, œuf...)"
              className="w-full pl-10 pr-4 py-2.5 bg-surface border border-line rounded-xl text-sm outline-none focus:border-accent"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
            {(
              [
                { id: "all", label: "Toutes" },
                { id: "custom", label: `Mes recettes (${customRecipes.length})` },
                { id: "rupture", label: "Rupture (12h)" },
                { id: "plat", label: "Plats" },
                { id: "collation", label: "Collations" },
                { id: "favorites", label: `Favoris (${favSet.size})` },
              ] as { id: CategoryFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={cn(
                  "px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                  categoryFilter === tab.id
                    ? "bg-ink text-white"
                    : "bg-surface border border-line text-ink-muted hover:text-ink"
                )}
              >
                {tab.label}
              </button>
            ))}

            <button
              onClick={() => setMaxPrepMin((prev) => (prev === 10 ? null : 10))}
              className={cn(
                "px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1",
                maxPrepMin === 10
                  ? "bg-accent text-white"
                  : "bg-surface border border-line text-ink-muted hover:text-ink"
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              ≤ 10 min
            </button>
          </div>
        </div>

        {/* Grille des recettes */}
        {filteredRecipes.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-12 text-center space-y-3">
            <p className="text-sm text-ink-muted">
              Aucune recette ne correspond à vos filtres.
            </p>
            <button
              onClick={() => {
                setCategoryFilter("all");
                setSearchQuery("");
                setMaxPrepMin(null);
              }}
              className="text-xs font-medium text-accent hover:underline cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
            {filteredRecipes.map(({ recipe, totals, per100g }) => {
              const isFav = favSet.has(recipe.id);
              return (
                <article
                  key={recipe.id}
                  className="bg-surface border border-line rounded-2xl overflow-hidden flex flex-col hover:border-line-strong transition-colors group"
                >
                  {recipe.image ? (
                    <button
                      onClick={() => openRecipeDetail(recipe)}
                      className="aspect-[16/10] w-full overflow-hidden bg-surface-subtle cursor-pointer block"
                    >
                      <img
                        src={recipe.image}
                        alt={recipe.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                  ) : null}

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-ink-subtle tabular-nums">
                          {CATEGORY_LABELS[recipe.category]} · {recipe.prepMinutes} min
                          {isCustomRecipe(recipe) && (
                            <span className="text-accent font-medium"> · Personnelle</span>
                          )}
                        </p>
                        <button
                          onClick={() => onToggleFavoriteRecipe(recipe.id)}
                          aria-label={
                            isFav ? "Retirer des favoris" : "Ajouter aux favoris"
                          }
                          className={cn(
                            "p-1.5 -mr-1.5 rounded-lg transition-colors cursor-pointer",
                            isFav
                              ? "text-sugar"
                              : "text-ink-subtle hover:text-sugar"
                          )}
                        >
                          <Heart
                            className="w-4 h-4"
                            fill={isFav ? "currentColor" : "none"}
                          />
                        </button>
                      </div>

                      <button
                        onClick={() => openRecipeDetail(recipe)}
                        className="text-left w-full cursor-pointer"
                      >
                        <h3 className="text-base font-semibold text-ink mt-1 leading-snug group-hover:text-accent transition-colors">
                          {recipe.title}
                        </h3>
                      </button>

                      <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                        {recipe.summary}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-line">
                      <div className="space-y-1">
                        <div className="flex items-baseline justify-between font-mono tabular-nums text-xs">
                          <span className="font-semibold text-protein">
                            {Math.round(totals.protein)} g prot.
                          </span>
                          <span className="text-ink-muted">
                            {Math.round(totals.calories)} kcal · {Math.round(totals.fat)} g L ·{" "}
                            {Math.round(totals.sugar)} g S
                          </span>
                        </div>
                        <p className="font-mono tabular-nums text-[11px] text-ink-subtle">
                          Pour 100 g : {per100g.caloriesPer100g} kcal ·{" "}
                          {per100g.proteinPer100g} g P · total {per100g.totalGrams} g
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openRecipeDetail(recipe)}
                          className="flex-1 py-2 px-3 rounded-lg text-xs font-medium bg-surface-subtle hover:bg-line text-ink transition-colors cursor-pointer"
                        >
                          Voir la recette
                        </button>
                        <button
                          onClick={() => onAddRecipeToShoppingList(recipe, 1)}
                          aria-label={`Ajouter les ingrédients de ${recipe.title} à la liste de courses`}
                          title="Ajouter à la liste de courses"
                          className="p-2 rounded-lg bg-surface-subtle hover:bg-line text-ink-muted hover:text-accent transition-colors cursor-pointer shrink-0"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onLogRecipe(recipe, recipe.defaultMeal)}
                          className="py-2 px-3 rounded-lg text-xs font-medium bg-accent-soft hover:bg-accent text-accent hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Ajouter
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modale détail de recette */}
      {openRecipe && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
          onClick={() => setOpenRecipe(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[90dvh] flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-line shrink-0">
              <div>
                <p className="text-xs text-ink-subtle tabular-nums">
                  {CATEGORY_LABELS[openRecipe.category]} · {openRecipe.prepMinutes} min
                  {isCustomRecipe(openRecipe) && (
                    <span className="text-accent font-medium"> · Personnelle</span>
                  )}
                </p>
                <h2 className="text-lg font-bold text-ink mt-0.5 leading-snug">
                  {openRecipe.title}
                </h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {isCustomRecipe(openRecipe) && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOpenEditRecipe(openRecipe)}
                      aria-label="Modifier la recette"
                      title="Modifier"
                      className="p-2 text-ink-muted hover:text-accent hover:bg-accent-soft rounded-lg transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteRecipe(openRecipe)}
                      aria-label="Supprimer la recette"
                      title="Supprimer"
                      className="p-2 text-ink-muted hover:text-sugar hover:bg-sugar/10 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setOpenRecipe(null)}
                  aria-label="Fermer"
                  className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-6 space-y-6">
              {openRecipe.image && (
                <div className="aspect-[16/9] w-full rounded-xl overflow-hidden bg-surface-subtle">
                  <img
                    src={openRecipe.image}
                    alt={openRecipe.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {(() => {
                const t = computeRecipeTotals(openRecipe.ingredients);
                const p100 = computeRecipePer100g(openRecipe.ingredients);
                return (
                  <div className="pb-4 border-b border-line space-y-3">
                    <div className="grid grid-cols-5 gap-1.5 sm:gap-2 text-center">
                      <div>
                        <p className="font-mono tabular-nums text-base sm:text-lg font-semibold text-ink">
                          {Math.round(t.calories)}
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-ink-subtle">kcal</p>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-base sm:text-lg font-semibold text-protein">
                          {Math.round(t.protein)} g
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-ink-subtle">Prot.</p>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-base sm:text-lg font-semibold text-fat">
                          {Math.round(t.fat)} g
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-ink-subtle">Lipides</p>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-base sm:text-lg font-semibold text-sugar">
                          {Math.round(t.sugar)} g
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-ink-subtle">Sucres</p>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-base sm:text-lg font-semibold text-carbs">
                          {Math.round(t.carbs)} g
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-ink-subtle">Gluc.</p>
                      </div>
                    </div>
                    <div className="bg-surface-subtle rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-medium text-accent">
                        Pour 100 g (recette : {p100.totalGrams} g)
                      </span>
                      <span className="font-mono tabular-nums text-ink-muted">
                        <span className="text-ink font-semibold">
                          {p100.caloriesPer100g} kcal
                        </span>
                        {" · "}
                        <span className="text-protein">{p100.proteinPer100g} g P</span>
                        {" · "}
                        <span className="text-fat">{p100.fatPer100g} g L</span>
                        {" · "}
                        <span className="text-sugar">{p100.sugarPer100g} g S</span>
                        {" · "}
                        <span className="text-carbs">{p100.carbsPer100g} g G</span>
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <h3 className="text-sm font-semibold text-ink">
                    Ingrédients (1 portion)
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {[1, 2].map((servings) => (
                      <button
                        key={servings}
                        onClick={() =>
                          onAddRecipeToShoppingList(openRecipe, servings)
                        }
                        className="px-2.5 py-1 rounded-lg bg-surface-subtle hover:bg-accent-soft hover:text-accent text-ink-muted text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ShoppingCart className="w-3 h-3" />
                        Courses ×{servings}
                      </button>
                    ))}
                  </div>
                </div>
                <ul className="divide-y divide-line text-sm">
                  {openRecipe.ingredients.map((item) => (
                    <li
                      key={item.name}
                      className="py-2 flex items-baseline justify-between gap-3"
                    >
                      <span className="text-ink">{item.name}</span>
                      <span className="font-mono tabular-nums text-xs text-ink-muted shrink-0">
                        {item.grams} g
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-ink mb-2.5">
                  Préparation
                </h3>
                <ol className="space-y-2 text-sm text-ink-muted list-decimal list-inside leading-relaxed">
                  {openRecipe.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              <p className="text-xs text-ink-muted bg-surface-subtle rounded-xl p-4 leading-relaxed">
                <span className="font-semibold text-ink">Astuce jeûne intermittent :</span>{" "}
                {openRecipe.fastingTip}
              </p>
            </div>

            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-4 sm:px-6 border-t border-line bg-surface shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="grid grid-cols-4 gap-1 p-1 bg-surface-subtle rounded-xl flex-1">
                {(["breakfast", "lunch", "dinner", "snacks"] as MealType[]).map(
                  (m) => (
                    <button
                      key={m}
                      onClick={() => setRecipeTargetMeal(m)}
                      className={cn(
                        "py-1.5 text-[11px] font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap",
                        recipeTargetMeal === m
                          ? "bg-surface text-ink shadow-xs"
                          : "text-ink-muted hover:text-ink"
                      )}
                    >
                      {m === "breakfast" ? "Matin" : MEAL_LABELS[m]}
                    </button>
                  )
                )}
              </div>

              <button
                onClick={() => {
                  onLogRecipe(openRecipe, recipeTargetMeal);
                  setOpenRecipe(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Ajouter au journal
              </button>
            </div>
          </div>
        </div>
      )}

      <CreateRecipeModal
        isOpen={isCreatorOpen}
        editingRecipe={editingRecipe}
        foodItems={foodItems}
        onClose={() => {
          setIsCreatorOpen(false);
          setEditingRecipe(null);
        }}
        onSave={handleSaveRecipe}
      />

      <ImportRecipesJsonModal
        isOpen={isImportModalOpen}
        existingRecipes={allRecipes}
        initialShowPrompt={openImportWithPrompt}
        onClose={() => setIsImportModalOpen(false)}
        onImport={handleImportRecipes}
      />

      {/* Confirmation suppression recette personnelle */}
      {confirmDeleteRecipe && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
          onClick={() => setConfirmDeleteRecipe(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-surface border border-line rounded-2xl p-5 space-y-4 shadow-xl"
          >
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-ink">
                Supprimer cette recette ?
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                « {confirmDeleteRecipe.title} » sera retirée de vos recettes et
                mise à jour dans votre sauvegarde Google Sheets.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteRecipe(null)}
                className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line text-xs font-medium text-ink cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCustomRecipe(confirmDeleteRecipe.id);
                  if (openRecipe?.id === confirmDeleteRecipe.id) {
                    setOpenRecipe(null);
                  }
                  setConfirmDeleteRecipe(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-sugar hover:opacity-90 text-xs font-medium text-white cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
