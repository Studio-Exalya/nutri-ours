import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  ChefHat,
  Loader2,
  Plus,
  Search,
  Sheet,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import {
  FoodItem,
  GoogleSheetConfig,
  Recipe,
  ShoppingCategory,
  ShoppingItem,
} from "../types";
import { RECIPES } from "../data/recipes";
import {
  SHOPPING_CATEGORIES,
  formatShoppingQuantity,
  guessShoppingCategory,
} from "../lib/shopping";
import {
  GoogleSheetsSyncController,
  GoogleSheetsSyncModal,
} from "./GoogleSheetsSyncModal";
import { BearLogo } from "./BearLogo";
import { cn } from "../lib/utils";

interface ShoppingListViewProps {
  items: ShoppingItem[];
  foodItems: FoodItem[];
  customRecipes?: Recipe[];
  plannedMealsCount: number;
  sheetConfig: GoogleSheetConfig | null;
  sync: GoogleSheetsSyncController;
  onAddItem: (item: Omit<ShoppingItem, "id" | "updatedAt">) => void;
  onToggleItem: (id: string) => void;
  onUpdateItemQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onClearChecked: () => void;
  onAddRecipeToList: (recipe: Recipe, servings: number) => void;
  onUpdateSheetConfig: (config: GoogleSheetConfig | null) => void;
  onNotify: (msg: string) => void;
}

type PendingAction = {
  type: "clear_checked";
  title: string;
  description: string;
};

type ListFilter = "all" | "todo" | "done";

export function ShoppingListView({
  items,
  foodItems,
  customRecipes = [],
  plannedMealsCount,
  sheetConfig,
  sync,
  onAddItem,
  onToggleItem,
  onUpdateItemQty,
  onRemoveItem,
  onClearChecked,
  onAddRecipeToList,
  onUpdateSheetConfig,
  onNotify,
}: ShoppingListViewProps) {
  const [newName, setNewName] = useState("");
  const [newQty, setNewQty] = useState("200");
  const [newUnit, setNewUnit] = useState("g");
  const [newCategory, setNewCategory] = useState<ShoppingCategory | "auto">(
    "auto"
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [listFilter, setListFilter] = useState<ListFilter>("all");

  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [recipeSearch, setRecipeSearch] = useState("");
  const [recipeServings, setRecipeServings] = useState(2);

  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null
  );

  // Silent pull when opening the Courses tab while linked & connected
  useEffect(() => {
    sync.pullSilently();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    setPendingAction(null);
    onClearChecked();
  };

  const foodSuggestions = useMemo(() => {
    const q = newName.trim().toLowerCase();
    if (q.length < 2) return [];
    return foodItems
      .filter((f) => f.name.toLowerCase().includes(q))
      .slice(0, 6);
  }, [foodItems, newName]);

  const handleSubmitNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const qty = Math.max(1, Number.parseFloat(newQty.replace(",", ".")) || 1);
    const category =
      newCategory === "auto" ? guessShoppingCategory(trimmed) : newCategory;

    onAddItem({
      name: trimmed,
      quantityGrams: qty,
      unitLabel: newUnit,
      category,
      checked: false,
      source: "Manuel",
    });
    setNewName("");
    setShowSuggestions(false);
    setNewCategory("auto");
  };

  const filteredItems = useMemo(() => {
    if (listFilter === "todo") return items.filter((i) => !i.checked);
    if (listFilter === "done") return items.filter((i) => i.checked);
    return items;
  }, [items, listFilter]);

  const groupedItems = useMemo(() => {
    const map = new Map<ShoppingCategory, ShoppingItem[]>();
    for (const cat of SHOPPING_CATEGORIES) {
      map.set(cat, []);
    }
    for (const item of filteredItems) {
      const bucket = map.get(item.category) || [];
      bucket.push(item);
      map.set(item.category, bucket);
    }
    return SHOPPING_CATEGORIES.map((cat) => ({
      category: cat,
      items: (map.get(cat) || []).sort((a, b) =>
        a.checked === b.checked
          ? a.name.localeCompare(b.name, "fr")
          : a.checked
          ? 1
          : -1
      ),
    })).filter((g) => g.items.length > 0);
  }, [filteredItems]);

  const todoCount = items.filter((i) => !i.checked).length;
  const doneCount = items.filter((i) => i.checked).length;
  const hasSyncIssue = Boolean(sync.authError || sync.syncError);
  const isBgSyncing = sync.syncBusy === "background";
  const isLinkedAndConnected = Boolean(sync.accessToken && sheetConfig);

  const allRecipes = useMemo(
    () => [...customRecipes, ...RECIPES],
    [customRecipes]
  );

  const matchingRecipes = useMemo(() => {
    const q = recipeSearch.trim().toLowerCase();
    if (!q) return allRecipes.slice(0, 24);
    return allRecipes.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
    ).slice(0, 30);
  }, [allRecipes, recipeSearch]);

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Liste de courses
          </h1>
          <p className="text-sm text-ink-muted mt-1 tabular-nums">
            {todoCount} à acheter · {doneCount} coché{doneCount > 1 ? "s" : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsSyncModalOpen(true)}
            className={cn(
              "px-3.5 py-2.5 rounded-xl border text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
              hasSyncIssue
                ? "bg-sugar/5 border-sugar/30 text-sugar hover:bg-sugar/10"
                : isLinkedAndConnected
                ? "bg-accent-soft border-accent/20 text-accent hover:bg-accent/15"
                : "bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong"
            )}
          >
            {isBgSyncing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : hasSyncIssue ? (
              <AlertCircle className="w-3.5 h-3.5" />
            ) : (
              <Sheet className="w-3.5 h-3.5" />
            )}
            Google Sheets
          </button>

          <button
            onClick={() => setIsRecipeModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChefHat className="w-4 h-4" />
            Depuis une recette
          </button>

          {doneCount > 0 && (
            <button
              onClick={() =>
                setPendingAction({
                  type: "clear_checked",
                  title: "Retirer les articles achetés ?",
                  description: `${doneCount} article(s) coché(s) seront retirés de votre liste.`,
                })
              }
              className="px-3.5 py-2.5 rounded-xl bg-surface border border-line hover:border-line-strong text-xs font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Vider les cochés
            </button>
          )}
        </div>
      </div>

      {/* Formulaire d'ajout rapide */}
      <form
        onSubmit={handleSubmitNewItem}
        className="bg-surface border border-line rounded-2xl p-4 sm:p-5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-5">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() =>
                window.setTimeout(() => setShowSuggestions(false), 150)
              }
              placeholder="Ajouter un aliment (ex. Skyr, poulet, avocat…)"
              className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-xl text-sm outline-none focus:border-accent"
            />
            {showSuggestions && foodSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-20 bg-surface border border-line rounded-xl shadow-lg overflow-hidden">
                {foodSuggestions.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setNewName(f.name);
                      setNewQty(String(f.servingGrams || 200));
                      setNewUnit("g");
                      setNewCategory(guessShoppingCategory(f.name));
                      setShowSuggestions(false);
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs hover:bg-surface-subtle flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-ink font-medium truncate">
                      {f.name}
                    </span>
                    <span className="text-ink-subtle shrink-0">
                      {guessShoppingCategory(f.name)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 md:col-span-3">
            <input
              type="number"
              min="0.5"
              step="any"
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              aria-label="Quantité"
              className="w-20 flex-1 px-3 py-2.5 bg-canvas border border-line rounded-xl text-sm font-mono tabular-nums outline-none focus:border-accent"
            />
            <select
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              aria-label="Unité"
              className="px-2.5 py-2.5 bg-canvas border border-line rounded-xl text-xs font-medium text-ink outline-none focus:border-accent cursor-pointer"
            >
              <option value="g">g</option>
              <option value="ml">ml</option>
              <option value="pièce(s)">pièce(s)</option>
              <option value="paquet(s)">paquet(s)</option>
            </select>
          </div>

          <select
            value={newCategory}
            onChange={(e) =>
              setNewCategory(e.target.value as ShoppingCategory | "auto")
            }
            aria-label="Rayon"
            className="md:col-span-2 px-2.5 py-2.5 bg-canvas border border-line rounded-xl text-xs font-medium text-ink outline-none focus:border-accent cursor-pointer"
          >
            <option value="auto">Rayon auto</option>
            {SHOPPING_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={!newName.trim()}
            className="md:col-span-2 px-4 py-2.5 rounded-xl bg-ink hover:bg-ink/90 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Ajouter
          </button>
        </div>
      </form>

      {/* Filtres */}
      {items.length > 0 && (
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: `Tous (${items.length})` },
              { id: "todo", label: `À acheter (${todoCount})` },
              { id: "done", label: `Achetés (${doneCount})` },
            ] as { id: ListFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setListFilter(tab.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                listFilter === tab.id
                  ? "bg-ink text-white"
                  : "bg-surface border border-line text-ink-muted hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Liste groupée par rayon */}
      {groupedItems.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-10 sm:p-12 text-center space-y-4 flex flex-col items-center">
          {items.length === 0 ? (
            <BearLogo size="xl" />
          ) : (
            <div className="w-11 h-11 rounded-2xl bg-surface-subtle text-ink-subtle flex items-center justify-center mx-auto">
              <ShoppingCart className="w-5 h-5" />
            </div>
          )}
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">
              {items.length === 0
                ? "Votre liste de courses est vide"
                : "Aucun article dans ce filtre"}
            </p>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              Ajoutez des aliments manuellement ou importez en un clic les
              ingrédients d’une de vos {allRecipes.length} recettes.
            </p>
          </div>
          {items.length === 0 && (
            <button
              onClick={() => setIsRecipeModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-accent-soft hover:bg-accent text-accent hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ChefHat className="w-4 h-4" />
              Choisir une recette
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {groupedItems.map((group) => (
            <section
              key={group.category}
              className="bg-surface border border-line rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-3 border-b border-line flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink">
                  {group.category}
                </h3>
                <span className="font-mono tabular-nums text-[11px] text-ink-subtle">
                  {group.items.length}
                </span>
              </div>

              <ul className="divide-y divide-line">
                {group.items.map((item) => {
                  const step =
                    (item.unitLabel || "g") === "g" || item.unitLabel === "ml"
                      ? 50
                      : 1;
                  return (
                    <li
                      key={item.id}
                      className="px-4 sm:px-5 py-3 flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2"
                    >
                      <button
                        onClick={() => onToggleItem(item.id)}
                        aria-label={
                          item.checked
                            ? `Décocher ${item.name}`
                            : `Cocher ${item.name}`
                        }
                        className={cn(
                          "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer",
                          item.checked
                            ? "bg-accent border-accent text-white"
                            : "border-line-strong hover:border-accent"
                        )}
                      >
                        {item.checked && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <p
                          className={cn(
                            "text-sm leading-snug",
                            item.checked
                              ? "text-ink-subtle line-through"
                              : "text-ink font-medium"
                          )}
                        >
                          {item.name}
                        </p>
                        {item.source && item.source !== "Manuel" && (
                          <p className="text-[11px] text-ink-subtle truncate">
                            {item.source}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Retirer ${item.name}`}
                        className="p-2 -mr-1.5 text-ink-subtle hover:text-sugar rounded-lg transition-colors cursor-pointer shrink-0 sm:order-last"
                      >
                        <X className="w-4 h-4" />
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0 pl-8 sm:pl-0 w-full sm:w-auto justify-end">
                        <button
                          onClick={() =>
                            onUpdateItemQty(
                              item.id,
                              Math.max(step, item.quantityGrams - step)
                            )
                          }
                          aria-label="Diminuer la quantité"
                          className="w-8 h-8 sm:w-6 sm:h-6 rounded-lg sm:rounded-md bg-surface-subtle hover:bg-line text-ink-muted text-sm sm:text-xs font-medium cursor-pointer"
                        >
                          −
                        </button>
                        <span className="font-mono tabular-nums text-xs text-ink min-w-[64px] text-center">
                          {formatShoppingQuantity(item)}
                        </span>
                        <button
                          onClick={() =>
                            onUpdateItemQty(item.id, item.quantityGrams + step)
                          }
                          aria-label="Augmenter la quantité"
                          className="w-8 h-8 sm:w-6 sm:h-6 rounded-lg sm:rounded-md bg-surface-subtle hover:bg-line text-ink-muted text-sm sm:text-xs font-medium cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <GoogleSheetsSyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        sheetConfig={sheetConfig}
        sync={sync}
        shoppingItems={items}
        plannedMealsCount={plannedMealsCount}
        onUpdateSheetConfig={onUpdateSheetConfig}
        onNotify={onNotify}
      />

      {/* Modale ajout depuis une recette */}
      {isRecipeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
          onClick={() => setIsRecipeModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[90dvh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4 shrink-0">
              <div>
                <h2 className="text-base font-bold text-ink">
                  Ajouter les ingrédients d’une recette
                </h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Les doublons sont automatiquement additionnés
                </p>
              </div>
              <button
                onClick={() => setIsRecipeModalOpen(false)}
                aria-label="Fermer"
                className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg cursor-pointer"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="px-6 py-3.5 border-b border-line space-y-3 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                  placeholder={`Rechercher parmi les ${allRecipes.length} recettes…`}
                  className="w-full pl-10 pr-4 py-2 bg-canvas border border-line rounded-xl text-sm outline-none focus:border-accent"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-ink-muted">
                  Nombre de portions à acheter
                </span>
                <div className="flex items-center gap-1 p-1 bg-surface-subtle rounded-lg">
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRecipeServings(n)}
                      className={cn(
                        "px-2.5 py-1 text-xs font-mono tabular-nums font-medium rounded-md cursor-pointer",
                        recipeServings === n
                          ? "bg-surface text-ink shadow-xs"
                          : "text-ink-muted hover:text-ink"
                      )}
                    >
                      ×{n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <ul className="overflow-y-auto divide-y divide-line">
              {matchingRecipes.map((recipe) => (
                <li
                  key={recipe.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">
                      {recipe.title}
                    </p>
                    <p className="text-xs text-ink-subtle truncate mt-0.5">
                      {recipe.ingredients.map((i) => i.name).join(" · ")}
                    </p>
                  </div>
                  <button
                    onClick={() => onAddRecipeToList(recipe, recipeServings)}
                    className="px-3 py-1.5 rounded-lg bg-accent-soft hover:bg-accent text-accent hover:text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Ajouter
                  </button>
                </li>
              ))}
              {matchingRecipes.length === 0 && (
                <li className="px-6 py-10 text-center text-xs text-ink-subtle">
                  Aucune recette trouvée pour « {recipeSearch} ».
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* Modale de confirmation pour actions destructives / écrasement manuel */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
          onClick={() => setPendingAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface rounded-2xl border border-line shadow-xl p-6 space-y-5"
          >
            <div className="space-y-2">
              <h2 className="text-base font-bold text-ink">
                {pendingAction.title}
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                {pendingAction.description}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-xl bg-surface-subtle hover:bg-line text-sm font-medium text-ink transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmPendingAction}
                className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
