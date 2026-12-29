import React, { useEffect, useMemo, useState } from "react";
import { Check, Globe, Plus, Search, X } from "lucide-react";
import { FoodItem, LogEntry, MealType } from "../types";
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
  editingEntry: LogEntry | null;
  foodItems: FoodItem[];
  onClose: () => void;
  onConfirmLog: (food: FoodItem, grams: number, mealType: MealType) => void;
  onUpdateLog: (entryId: string, grams: number, mealType: MealType) => void;
  onOpenNewFoodModal: () => void;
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
  editingEntry,
  foodItems,
  onClose,
  onConfirmLog,
  onUpdateLog,
  onOpenNewFoodModal,
}: LogFoodModalProps) {
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(initialFood);
  const [grams, setGrams] = useState<number>(initialFood?.servingGrams || 100);
  const [query, setQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"local" | "api">("local");
  const [apiResults, setApiResults] = useState<FoodItem[]>([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [barcodeLookupStatus, setBarcodeLookupStatus] = useState<string | null>(null);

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
    } else {
      setMealType(initialMealType);
      setSelectedFood(initialFood);
      setGrams(initialFood?.servingGrams || 100);
    }
    setQuery("");
    setSearchMode("local");
    setApiResults([]);
    setApiError(null);
    setIsScannerOpen(false);
    setBarcodeLookupStatus(null);
  }, [isOpen, initialMealType, initialFood, editingEntry]);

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

  const localMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foodItems.slice(0, 20);
    return foodItems.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.brand?.toLowerCase().includes(q) ?? false) ||
        (f.category?.toLowerCase().includes(q) ?? false)
    );
  }, [foodItems, query]);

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
          <div>
            <h2 className="text-base font-bold text-ink">
              {editingEntry
                ? "Modifier l'entrée"
                : selectedFood
                ? selectedFood.name
                : "Ajouter un aliment"}
            </h2>
            {selectedFood?.brand && (
              <p className="text-xs text-ink-subtle">{selectedFood.brand}</p>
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

        {selectedFood ? (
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
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSearchMode("local")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                    searchMode === "local"
                      ? "bg-ink text-white"
                      : "bg-surface-subtle text-ink-muted hover:text-ink"
                  )}
                >
                  Mes aliments ({foodItems.length})
                </button>
                <button
                  onClick={() => setSearchMode("api")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                    searchMode === "api"
                      ? "bg-ink text-white"
                      : "bg-surface-subtle text-ink-muted hover:text-ink"
                  )}
                >
                  <Globe className="w-3.5 h-3.5" />
                  API en direct
                </button>
                <button
                  onClick={() => {
                    onClose();
                    onOpenNewFoodModal();
                  }}
                  className="ml-auto text-xs font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Créer
                </button>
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
                        : "Rechercher dans mes aliments..."
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-subtle rounded-xl text-sm outline-none focus:ring-2 focus:ring-accent"
                  />
                </form>

                <ScanBarcodeButton
                  onClick={() => setIsScannerOpen(true)}
                  label="Scanner"
                  tooltipPosition="bottom"
                  compact
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-4 divide-y divide-line">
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
