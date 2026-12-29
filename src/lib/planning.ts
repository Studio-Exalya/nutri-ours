import { PlannedMeal } from "../types";

export const DISABLED_SLOT_TITLE = "Repas désactivé";

export function disabledSlotId(dateKey: string, mealType: string): string {
  return `disabled-${dateKey}-${mealType}`;
}

export function isDisabledSlot(meal: PlannedMeal): boolean {
  return Boolean(meal.disabled) || meal.id.startsWith("disabled-");
}

export function plannedMealsEqual(a: PlannedMeal[], b: PlannedMeal[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (
      x.id !== y.id ||
      x.dateKey !== y.dateKey ||
      x.mealType !== y.mealType ||
      (x.recipeId || "") !== (y.recipeId || "") ||
      x.title !== y.title ||
      x.calories !== y.calories ||
      x.protein !== y.protein ||
      x.fat !== y.fat ||
      x.sugar !== y.sugar ||
      x.carbs !== y.carbs ||
      x.servings !== y.servings ||
      Boolean(x.disabled) !== Boolean(y.disabled) ||
      (x.updatedAt || 0) !== (y.updatedAt || 0)
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Merges local and remote meal-plan entries by ID, keeping the newest updatedAt
 * and respecting tombstones for locally deleted entries.
 */
export function reconcilePlannedMeals(
  local: PlannedMeal[],
  remote: PlannedMeal[],
  deletedIds?: Set<string>
): PlannedMeal[] {
  const byId = new Map<string, PlannedMeal>();

  for (const item of remote) {
    if (deletedIds?.has(item.id)) continue;
    byId.set(item.id, item);
  }

  for (const item of local) {
    if (deletedIds?.has(item.id)) continue;
    const existing = byId.get(item.id);
    if (!existing || (item.updatedAt || 0) >= (existing.updatedAt || 0)) {
      byId.set(item.id, item);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    const mealOrder = { breakfast: 0, lunch: 1, dinner: 2, snacks: 3 };
    if (a.mealType !== b.mealType) {
      return mealOrder[a.mealType] - mealOrder[b.mealType];
    }
    return a.id.localeCompare(b.id);
  });
}
