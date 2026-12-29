import React, { useState } from "react";
import { X } from "lucide-react";
import { FoodItem } from "../types";

interface NewFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (food: FoodItem) => void;
}

const CATEGORIES = [
  "Personnalisé",
  "Protéines",
  "Laitiers",
  "Céréales",
  "Légumineuses",
  "Légumes",
  "Fruits",
  "Lipides",
  "Noix",
  "Extras",
];

export function NewFoodModal({ isOpen, onClose, onCreate }: NewFoodModalProps) {
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("Personnalisé");
  const [protein, setProtein] = useState("0");
  const [fat, setFat] = useState("0");
  const [sugar, setSugar] = useState("0");
  const [carbs, setCarbs] = useState("0");
  const [calories, setCalories] = useState("");
  const [servingGrams, setServingGrams] = useState("100");

  if (!isOpen) return null;

  const autoCalories = Math.round(
    (Number(protein) || 0) * 4 + (Number(carbs) || 0) * 4 + (Number(fat) || 0) * 9
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const kcal = calories.trim() !== "" ? Number(calories) : autoCalories;
    const newFood: FoodItem = {
      id: `custom-${crypto.randomUUID()}`,
      name: name.trim(),
      brand: brand.trim() || undefined,
      category: category || "Personnalisé",
      caloriesPer100g: Math.max(0, Math.round(kcal || 0)),
      proteinPer100g: Math.max(0, Number(protein) || 0),
      fatPer100g: Math.max(0, Number(fat) || 0),
      sugarPer100g: Math.max(0, Number(sugar) || 0),
      carbsPer100g: Math.max(0, Number(carbs) || 0),
      servingGrams: Math.max(1, Number(servingGrams) || 100),
      source: "custom",
    };
    onCreate(newFood);
    setName("");
    setBrand("");
    setProtein("0");
    setFat("0");
    setSugar("0");
    setCarbs("0");
    setCalories("");
    setServingGrams("100");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[90dvh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-line shrink-0">
          <h2 className="text-base font-bold text-ink">Nouvel aliment personnalisé</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4">
          <label className="block">
            <span className="text-xs font-medium text-ink-muted">Nom de l'aliment</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex. Soupe de lentilles maison"
              className="mt-1 w-full px-3.5 py-2.5 bg-surface-subtle rounded-xl text-sm text-ink outline-none focus:ring-2 focus:ring-accent"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Marque (optionnel)</span>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Fait maison"
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl text-sm text-ink outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Catégorie</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full px-3 py-2 bg-surface-subtle rounded-xl text-sm text-ink outline-none focus:ring-2 focus:ring-accent"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p className="text-xs text-ink-subtle pt-2 border-t border-line">
            Valeurs nutritionnelles pour 100 g
          </p>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-protein">Protéines (g)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-fat">Lipides (g)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-sugar">Sucres (g)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={sugar}
                onChange={(e) => setSugar(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-carbs">Glucides (g)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">
                Calories (auto : {autoCalories})
              </span>
              <input
                type="number"
                min="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder={`${autoCalories}`}
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Portion habituelle (g)</span>
              <input
                type="number"
                min="1"
                value={servingGrams}
                onChange={(e) => setServingGrams(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-accent hover:bg-accent-hover text-white rounded-xl text-sm font-medium transition-colors cursor-pointer"
          >
            Enregistrer dans Mes aliments
          </button>
        </form>
      </div>
    </div>
  );
}
