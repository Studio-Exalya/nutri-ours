import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { UserObjectives } from "../types";

interface ObjectivesModalProps {
  isOpen: boolean;
  objectives: UserObjectives;
  onClose: () => void;
  onSave: (next: UserObjectives) => void;
}

export function ObjectivesModal({
  isOpen,
  objectives,
  onClose,
  onSave,
}: ObjectivesModalProps) {
  const [draft, setDraft] = useState<UserObjectives>(objectives);

  useEffect(() => {
    if (isOpen) setDraft(objectives);
  }, [isOpen, objectives]);

  if (!isOpen) return null;

  const macroKcal = draft.protein * 4 + draft.carbs * 4 + draft.fat * 9;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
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
          <h2 className="text-base font-bold text-ink">Objectifs nutritionnels quotidiens</h2>
          <button
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <label className="block col-span-2">
              <span className="text-xs font-medium text-ink-muted">
                Calories par jour (kcal)
              </span>
              <input
                type="number"
                min="800"
                max="6000"
                value={draft.calories}
                onChange={(e) =>
                  setDraft({ ...draft, calories: Number(e.target.value) })
                }
                className="mt-1 w-full px-3.5 py-2.5 bg-surface-subtle rounded-xl font-mono tabular-nums text-lg font-semibold outline-none focus:ring-2 focus:ring-accent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-protein">Objectif protéines (g)</span>
              <input
                type="number"
                min="0"
                value={draft.protein}
                onChange={(e) =>
                  setDraft({ ...draft, protein: Number(e.target.value) })
                }
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-fat">Limite lipides (g)</span>
              <input
                type="number"
                min="0"
                value={draft.fat}
                onChange={(e) =>
                  setDraft({ ...draft, fat: Number(e.target.value) })
                }
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-sugar">Limite sucres (g)</span>
              <input
                type="number"
                min="0"
                value={draft.sugar}
                onChange={(e) =>
                  setDraft({ ...draft, sugar: Number(e.target.value) })
                }
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-carbs">Budget glucides (g)</span>
              <input
                type="number"
                min="0"
                value={draft.carbs}
                onChange={(e) =>
                  setDraft({ ...draft, carbs: Number(e.target.value) })
                }
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>

            <label className="block col-span-2">
              <span className="text-xs font-medium text-water">Objectif eau (ml)</span>
              <input
                type="number"
                step="100"
                min="500"
                max="6000"
                value={draft.waterMl}
                onChange={(e) =>
                  setDraft({ ...draft, waterMl: Number(e.target.value) })
                }
                className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
          </div>

          <p className="text-xs text-ink-subtle tabular-nums pt-2 border-t border-line">
            Total macros approx. :{" "}
            <span className="font-mono font-medium text-ink">
              {Math.round(macroKcal)} kcal
            </span>{" "}
            (protéines × 4 + glucides × 4 + lipides × 9).
          </p>

          <button
            type="submit"
            className="w-full py-3 bg-accent hover:bg-accent-hover text-white rounded-xl text-sm font-medium transition-colors cursor-pointer"
          >
            Enregistrer les objectifs
          </button>
        </form>
      </div>
    </div>
  );
}
