import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  FileJson,
  Plus,
  Search,
  Sparkles,
  Trash2,
  ScanBarcode,
  Globe,
  Database,
} from "lucide-react";
import { FoodItem, Recipe } from "../types";
import { RECIPES, recipeToFoodItem } from "../data/recipes";
import {
  lookupBarcodeOpenFoodFacts,
  searchOpenFoodFacts,
} from "../services/foodApiService";
import { BarcodeScannerModal } from "./BarcodeScannerModal";
import { ImportFoodsJsonModal } from "./ImportFoodsJsonModal";
import { ScanBarcodeButton } from "./ScanBarcodeButton";
import { buildGeminiFoodPrompt, copyTextToClipboard } from "../lib/foodJsonImport";
import { cn } from "../lib/utils";

interface FoodsViewProps {
  foodItems: FoodItem[];
  customRecipes?: Recipe[];
  onLogFood: (food: FoodItem) => void;
  onSaveFoodToLibrary: (food: FoodItem) => void;
  onImportFoods: (foods: FoodItem[]) => void;
  onDeleteFood: (id: string) => void;
  onOpenNewFoodModal: () => void;
}

type Mode = "library" | "api" | "barcode";

const PAGE_SIZE = 80;

export function FoodsView({
  foodItems,
  customRecipes = [],
  onLogFood,
  onSaveFoodToLibrary,
  onImportFoods,
  onDeleteFood,
  onOpenNewFoodModal,
}: FoodsViewProps) {
  const [mode, setMode] = useState<Mode>("library");
  const [localQuery, setLocalQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Tous");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [apiQuery, setApiQuery] = useState("");
  const [apiResults, setApiResults] = useState<FoodItem[]>([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [hasSearchedApi, setHasSearchedApi] = useState(false);

  const [barcode, setBarcode] = useState("");
  const [barcodeLoading, setBarcodeLoading] = useState(false);
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  const [barcodeResult, setBarcodeResult] = useState<FoodItem | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [openImportWithPrompt, setOpenImportWithPrompt] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  const savedIds = useMemo(() => new Set(foodItems.map((f) => f.id)), [foodItems]);

  const recipeFoodItems = useMemo(
    () => [...customRecipes, ...RECIPES].map(recipeToFoodItem),
    [customRecipes]
  );

  const libraryItems = useMemo(
    () => [...foodItems, ...recipeFoodItems],
    [foodItems, recipeFoodItems]
  );

  const categories = useMemo(() => {
    const set = new Set<string>(["Tous"]);
    libraryItems.forEach((f) => {
      if (f.category) set.add(f.category);
    });
    return Array.from(set);
  }, [libraryItems]);

  const filteredLocal = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    return libraryItems.filter((f) => {
      const catOk = categoryFilter === "Tous" || f.category === categoryFilter;
      if (!catOk) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.brand?.toLowerCase().includes(q) ?? false) ||
        (f.category?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [libraryItems, localQuery, categoryFilter]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [localQuery, categoryFilter]);

  const visibleLocal = useMemo(
    () => filteredLocal.slice(0, visibleCount),
    [filteredLocal, visibleCount]
  );

  const runApiSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (trimmed.length < 2) {
      setApiError("Saisissez au moins 2 caractères pour rechercher sur Open Food Facts.");
      return;
    }
    setApiLoading(true);
    setApiError(null);
    setHasSearchedApi(true);
    try {
      const results = await searchOpenFoodFacts(trimmed);
      setApiResults(results);
    } catch (err) {
      setApiError(
        err instanceof Error && err.name === "AbortError"
          ? "La requête a expiré. Veuillez réessayer."
          : "Impossible de joindre Open Food Facts pour le moment. Vérifiez votre connexion."
      );
      setApiResults([]);
    } finally {
      setApiLoading(false);
    }
  };

  useEffect(() => {
    if (mode !== "api") return;
    if (apiQuery.trim().length < 3) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setApiLoading(true);
      setApiError(null);
      setHasSearchedApi(true);
      try {
        const results = await searchOpenFoodFacts(apiQuery, controller.signal);
        setApiResults(results);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setApiError("Impossible de joindre Open Food Facts. Réessayez dans un instant.");
        }
      } finally {
        setApiLoading(false);
      }
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [apiQuery, mode]);

  const runBarcodeLookup = async (code: string) => {
    setBarcodeLoading(true);
    setBarcodeError(null);
    setBarcodeResult(null);
    try {
      const result = await lookupBarcodeOpenFoodFacts(code);
      if (!result) {
        setBarcodeError("Aucun produit trouvé pour ce code-barres sur Open Food Facts.");
      } else {
        setBarcodeResult(result);
      }
    } catch (err) {
      setBarcodeError(
        err instanceof Error ? err.message : "Échec de la recherche du code-barres."
      );
    } finally {
      setBarcodeLoading(false);
    }
  };

  const handleBarcodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    await runBarcodeLookup(barcode);
  };

  const handleBarcodeScanned = (code: string) => {
    setIsScannerOpen(false);
    setBarcode(code);
    void runBarcodeLookup(code);
  };

  const handleCopyGeminiPrompt = async () => {
    const ok = await copyTextToClipboard(buildGeminiFoodPrompt());
    if (ok) {
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 2500);
    } else {
      setOpenImportWithPrompt(true);
      setIsImportModalOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-ink-subtle tabular-nums">
            {foodItems.length} aliments · {recipeFoodItems.length} recettes (pour 100 g) · Open Food Facts
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Base alimentaire
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleCopyGeminiPrompt}
            className={cn(
              "px-3.5 py-2.5 rounded-xl text-sm font-medium border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer",
              promptCopied
                ? "bg-accent-soft border-accent/40 text-accent"
                : "bg-surface border-line text-ink hover:border-accent hover:text-accent"
            )}
          >
            {promptCopied ? (
              <>
                <Check className="w-4 h-4" />
                Prompt copié
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-accent" />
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
            className="px-3.5 py-2.5 rounded-xl text-sm font-medium bg-surface border border-line text-ink hover:border-accent hover:text-accent transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson className="w-4 h-4" />
            Import JSON
          </button>
          <button
            onClick={onOpenNewFoodModal}
            className="px-4 py-2.5 rounded-xl text-sm font-medium bg-accent text-white hover:bg-accent-hover transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nouvel aliment
          </button>
        </div>
      </div>

      <div className="flex sm:inline-flex items-center gap-1 p-1 bg-surface border border-line rounded-xl w-full sm:w-auto">
        <button
          onClick={() => setMode("library")}
          className={cn(
            "flex-1 sm:flex-initial px-2.5 sm:px-3.5 py-2.5 sm:py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
            mode === "library" ? "bg-accent text-white" : "text-ink-muted hover:text-ink"
          )}
        >
          <Database className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">Aliments</span>
          <span className="hidden sm:inline">Mes aliments</span>
        </button>
        <button
          onClick={() => setMode("api")}
          className={cn(
            "flex-1 sm:flex-initial px-2.5 sm:px-3.5 py-2.5 sm:py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
            mode === "api" ? "bg-accent text-white" : "text-ink-muted hover:text-ink"
          )}
        >
          <Globe className="w-3.5 h-3.5 shrink-0" />
          <span className="sm:hidden">API</span>
          <span className="hidden sm:inline">API Open Food Facts</span>
        </button>
        <button
          onClick={() => setMode("barcode")}
          className={cn(
            "flex-1 sm:flex-initial px-2.5 sm:px-3.5 py-2.5 sm:py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer",
            mode === "barcode" ? "bg-accent text-white" : "text-ink-muted hover:text-ink"
          )}
        >
          <ScanBarcode className="w-3.5 h-3.5 shrink-0" />
          Code-barres
        </button>
      </div>

      {mode === "library" && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                placeholder="Filtrer mes aliments..."
                className="w-full pl-10 pr-4 py-2.5 bg-surface border border-line rounded-xl text-sm outline-none focus:border-accent"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                    categoryFilter === cat
                      ? "bg-ink text-white"
                      : "bg-surface border border-line text-ink-muted hover:text-ink"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <section className="bg-surface border border-line rounded-2xl overflow-hidden">
            {/* Vue mobile en cartes */}
            <div className="md:hidden divide-y divide-line">
              {filteredLocal.length === 0 ? (
                <div className="py-12 px-5 text-center text-sm text-ink-muted">
                  Aucun aliment correspondant. Essayez une recherche sur l'{" "}
                  <button
                    onClick={() => {
                      setApiQuery(localQuery);
                      setMode("api");
                    }}
                    className="text-accent font-medium hover:underline cursor-pointer"
                  >
                    API Open Food Facts
                  </button>
                  .
                </div>
              ) : (
                visibleLocal.map((item) => (
                  <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-medium text-ink leading-snug">
                        {item.name}
                      </p>
                      <p className="text-xs text-ink-subtle truncate">
                        {item.brand || item.category || "Aliment"}
                        {item.nutriScore ? ` · Nutri-Score ${item.nutriScore}` : ""}
                      </p>
                      <p className="font-mono tabular-nums text-[11px] text-ink-muted pt-0.5">
                        <span className="text-ink font-semibold">{item.caloriesPer100g} kcal</span>
                        {" · "}
                        <span className="text-protein">{item.proteinPer100g}g P</span>
                        {" · "}
                        <span className="text-fat">{item.fatPer100g}g L</span>
                        {" · "}
                        <span className="text-sugar">{item.sugarPer100g}g S</span>
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        onClick={() => onLogFood(item)}
                        className="px-3 py-2 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer min-h-[36px]"
                      >
                        Ajouter
                      </button>
                      {(item.source === "custom" || item.source === "api") && (
                        <button
                          onClick={() => onDeleteFood(item.id)}
                          aria-label={`Supprimer ${item.name}`}
                          className="p-2 text-ink-subtle hover:text-sugar transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Vue bureau en tableau */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line text-xs text-ink-subtle font-medium">
                    <th className="py-3 px-4">Aliment (pour 100 g)</th>
                    <th className="py-3 px-3 text-right">kcal</th>
                    <th className="py-3 px-3 text-right">Protéines</th>
                    <th className="py-3 px-3 text-right">Lipides</th>
                    <th className="py-3 px-3 text-right">Sucres</th>
                    <th className="py-3 px-3 text-right hidden sm:table-cell">Glucides</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {filteredLocal.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-ink-muted">
                        Aucun aliment correspondant. Essayez une recherche sur l'{" "}
                        <button
                          onClick={() => {
                            setApiQuery(localQuery);
                            setMode("api");
                          }}
                          className="text-accent font-medium hover:underline cursor-pointer"
                        >
                          API Open Food Facts
                        </button>
                        .
                      </td>
                    </tr>
                  ) : (
                    visibleLocal.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-surface-subtle/50 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <p className="font-medium text-ink">{item.name}</p>
                          <p className="text-xs text-ink-subtle">
                            {item.brand || item.category || "Aliment"}
                            {item.nutriScore ? ` · Nutri-Score ${item.nutriScore}` : ""}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-ink">
                          {item.caloriesPer100g}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-protein">
                          {item.proteinPer100g} g
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-fat">
                          {item.fatPer100g} g
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-sugar">
                          {item.sugarPer100g} g
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-ink-muted hidden sm:table-cell">
                          {item.carbsPer100g} g
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => onLogFood(item)}
                              className="px-2.5 py-1.5 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer"
                            >
                              Ajouter
                            </button>
                            {(item.source === "custom" || item.source === "api") && (
                              <button
                                onClick={() => onDeleteFood(item.id)}
                                aria-label={`Supprimer ${item.name}`}
                                className="p-1.5 text-ink-subtle hover:text-sugar transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredLocal.length > visibleLocal.length && (
              <div className="border-t border-line px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-surface-subtle/30">
                <p className="text-xs text-ink-subtle tabular-nums">
                  Affichage de {visibleLocal.length} sur {filteredLocal.length} aliments
                </p>
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-surface border border-line text-ink hover:border-accent hover:text-accent transition-colors cursor-pointer"
                >
                  Afficher plus ({filteredLocal.length - visibleLocal.length} restant
                  {filteredLocal.length - visibleLocal.length > 1 ? "s" : ""})
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {mode === "api" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runApiSearch(apiQuery);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={apiQuery}
                onChange={(e) => setApiQuery(e.target.value)}
                placeholder="Rechercher un produit (skyr, avoine, houmous…)"
                className="w-full pl-10 pr-4 py-2.5 bg-surface border border-line rounded-xl text-sm outline-none focus:border-accent"
              />
            </div>
            <button
              type="submit"
              disabled={apiLoading}
              className="px-5 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-60 text-white rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
            >
              {apiLoading ? "Recherche..." : "Rechercher"}
            </button>
          </form>

          {apiError && (
            <div className="p-4 bg-surface border border-sugar/30 text-sugar rounded-xl text-sm">
              {apiError}
            </div>
          )}

          <section className="bg-surface border border-line rounded-2xl overflow-hidden">
            {apiLoading ? (
              <div className="divide-y divide-line">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="p-4 flex items-center justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-1/3 bg-surface-subtle rounded animate-pulse" />
                      <div className="h-3 w-1/2 bg-surface-subtle rounded animate-pulse" />
                    </div>
                    <div className="h-8 w-20 bg-surface-subtle rounded-lg animate-pulse" />
                  </div>
                ))}
              </div>
            ) : apiResults.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm font-medium text-ink">
                  {hasSearchedApi
                    ? "Aucun produit trouvé pour cette recherche."
                    : "Recherchez des millions de produits via Open Food Facts"}
                </p>
                <p className="text-xs text-ink-muted mt-1.5">
                  Suggestions rapides :
                </p>
                <div className="flex flex-wrap justify-center gap-2 mt-3">
                  {["Skyr nature", "Lait d'avoine", "Blanc de poulet", "Chocolat noir 85", "Beurre de cacahuète"].map(
                    (term) => (
                      <button
                        key={term}
                        onClick={() => {
                          setApiQuery(term);
                          runApiSearch(term);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-surface-subtle hover:bg-line text-ink rounded-lg cursor-pointer transition-colors"
                      >
                        {term}
                      </button>
                    )
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* Vue mobile en cartes */}
                <div className="md:hidden divide-y divide-line">
                  {apiResults.map((item) => {
                    const saved = savedIds.has(item.id);
                    return (
                      <div key={item.id} className="p-4 flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-sm font-medium text-ink leading-snug">
                            {item.name}
                          </p>
                          <p className="text-xs text-ink-subtle truncate">
                            {item.brand || "Open Food Facts"}
                            {item.nutriScore ? ` · Nutri-Score ${item.nutriScore}` : ""}
                          </p>
                          <p className="font-mono tabular-nums text-[11px] text-ink-muted pt-0.5">
                            <span className="text-ink font-semibold">{item.caloriesPer100g} kcal</span>
                            {" · "}
                            <span className="text-protein">{item.proteinPer100g}g P</span>
                            {" · "}
                            <span className="text-fat">{item.fatPer100g}g L</span>
                            {" · "}
                            <span className="text-sugar">{item.sugarPer100g}g S</span>
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <button
                            onClick={() => onLogFood(item)}
                            className="px-3 py-2 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer min-h-[36px]"
                          >
                            Ajouter
                          </button>
                          <button
                            onClick={() => onSaveFoodToLibrary(item)}
                            aria-label={saved ? "Enregistré dans Mes aliments" : "Enregistrer dans Mes aliments"}
                            className={cn(
                              "p-2 rounded-lg transition-colors cursor-pointer",
                              saved
                                ? "text-accent bg-accent-soft"
                                : "text-ink-subtle hover:text-ink hover:bg-surface-subtle"
                            )}
                          >
                            {saved ? (
                              <BookmarkCheck className="w-4 h-4" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Vue bureau en tableau */}
                <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-line text-xs text-ink-subtle font-medium">
                      <th className="py-3 px-4">Produit (pour 100 g)</th>
                      <th className="py-3 px-3 text-right">kcal</th>
                      <th className="py-3 px-3 text-right">Protéines</th>
                      <th className="py-3 px-3 text-right">Lipides</th>
                      <th className="py-3 px-3 text-right">Sucres</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-sm">
                    {apiResults.map((item) => {
                      const saved = savedIds.has(item.id);
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-surface-subtle/50 transition-colors"
                        >
                          <td className="py-3 px-4 max-w-xs">
                            <p className="font-medium text-ink truncate">{item.name}</p>
                            <p className="text-xs text-ink-subtle truncate">
                              {item.brand || "Open Food Facts"}
                              {item.nutriScore ? ` · Nutri-Score ${item.nutriScore}` : ""}
                            </p>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-ink">
                            {item.caloriesPer100g}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-protein">
                            {item.proteinPer100g} g
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-fat">
                            {item.fatPer100g} g
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-sugar">
                            {item.sugarPer100g} g
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => onSaveFoodToLibrary(item)}
                                title={saved ? "Enregistré dans Mes aliments" : "Enregistrer dans Mes aliments"}
                                className={cn(
                                  "p-1.5 rounded-lg transition-colors cursor-pointer",
                                  saved
                                    ? "text-accent bg-accent-soft"
                                    : "text-ink-subtle hover:text-ink hover:bg-surface-subtle"
                                )}
                              >
                                {saved ? (
                                  <BookmarkCheck className="w-4 h-4" />
                                ) : (
                                  <Bookmark className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => onLogFood(item)}
                                className="px-2.5 py-1.5 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors cursor-pointer"
                              >
                                Ajouter
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </section>
        </div>
      )}

      {mode === "barcode" && (
        <div className="max-w-xl space-y-4">
          <form onSubmit={handleBarcodeLookup} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <ScanBarcode className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Code-barres EAN / UPC (ex. 3017624010701)"
                className="w-full pl-10 pr-4 py-2.5 bg-surface border border-line rounded-xl text-sm font-mono tabular-nums outline-none focus:border-accent"
              />
            </div>
            <div className="grid grid-cols-2 sm:flex gap-2">
              <ScanBarcodeButton
                onClick={() => setIsScannerOpen(true)}
                label="Scanner"
                className="w-full sm:w-auto [&>button]:w-full"
              />
              <button
                type="submit"
                disabled={barcodeLoading}
                className="px-5 py-2.5 bg-accent hover:bg-accent-hover disabled:opacity-60 text-white rounded-xl text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
              >
                {barcodeLoading ? "Recherche..." : "Rechercher"}
              </button>
            </div>
          </form>

          {barcodeError && (
            <div className="p-4 bg-surface border border-sugar/30 text-sugar rounded-xl text-sm">
              {barcodeError}
            </div>
          )}

          {barcodeResult && (
            <div className="bg-surface border border-line rounded-2xl p-6 space-y-5">
              <div>
                <p className="text-xs text-ink-subtle font-mono tabular-nums">
                  Code-barres {barcodeResult.barcode}
                  {barcodeResult.nutriScore
                    ? ` · Nutri-Score ${barcodeResult.nutriScore}`
                    : ""}
                </p>
                <h2 className="text-lg font-bold text-ink mt-1">
                  {barcodeResult.name}
                </h2>
                {barcodeResult.brand && (
                  <p className="text-sm text-ink-muted">{barcodeResult.brand}</p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-line">
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-ink">
                    {barcodeResult.caloriesPer100g}
                  </p>
                  <p className="text-xs text-ink-subtle">kcal / 100 g</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-protein">
                    {barcodeResult.proteinPer100g} g
                  </p>
                  <p className="text-xs text-ink-subtle">Protéines</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-fat">
                    {barcodeResult.fatPer100g} g
                  </p>
                  <p className="text-xs text-ink-subtle">Lipides</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-sugar">
                    {barcodeResult.sugarPer100g} g
                  </p>
                  <p className="text-xs text-ink-subtle">Sucres</p>
                </div>
                <div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-carbs">
                    {barcodeResult.carbsPer100g} g
                  </p>
                  <p className="text-xs text-ink-subtle">Glucides</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onLogFood(barcodeResult)}
                  className="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-sm font-medium cursor-pointer"
                >
                  Ajouter au journal
                </button>
                <button
                  onClick={() => onSaveFoodToLibrary(barcodeResult)}
                  className="px-4 py-2.5 bg-surface-subtle hover:bg-line text-ink rounded-xl text-sm font-medium cursor-pointer"
                >
                  {savedIds.has(barcodeResult.id)
                    ? "Enregistré dans Mes aliments"
                    : "Enregistrer dans Mes aliments"}
                </button>
              </div>
            </div>
          )}

          {!barcodeResult && !barcodeError && (
            <p className="text-xs text-ink-muted leading-relaxed">
              Saisissez le code-barres imprimé sur n'importe quel emballage pour
              récupérer instantanément les calories, lipides, sucres, protéines et
              le Nutri-Score pour 100 g depuis Open Food Facts.
            </p>
          )}
        </div>
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleBarcodeScanned}
      />

      <ImportFoodsJsonModal
        isOpen={isImportModalOpen}
        existingFoods={foodItems}
        initialShowPrompt={openImportWithPrompt}
        onClose={() => setIsImportModalOpen(false)}
        onImport={onImportFoods}
      />
    </div>
  );
}
