import { Recipe, ShoppingCategory, ShoppingItem } from "../types";

export const SHOPPING_CATEGORIES: ShoppingCategory[] = [
  "Fruits & Légumes",
  "Protéines & Viandes",
  "Poissons & Fruits de mer",
  "Œufs & Produits laitiers",
  "Épicerie & Féculents",
  "Noix, Graines & Whey",
  "Autres",
];

function norm(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function guessShoppingCategory(name: string): ShoppingCategory {
  const n = norm(name);

  if (
    /(whey|caseine|proteine|chia|lin|courge|amande|noix|noisette|pistache|cajou|beurre de cacahuete|beurre d'amande|graines)/.test(
      n
    )
  ) {
    return "Noix, Graines & Whey";
  }
  if (
    /(saumon|thon|cabillaud|crevette|gambas|truite|colin|bar|sardine|maquereau|moule|calamar|huitre|poisson|dorade|lieu)/.test(
      n
    )
  ) {
    return "Poissons & Fruits de mer";
  }
  if (
    /(poulet|dinde|boeuf|bavette|steak|jambon|bresaola|canard|porc|filet mignon|veau|lardon|viande|bacon)/.test(
      n
    )
  ) {
    return "Protéines & Viandes";
  }
  if (
    /(oeuf|skyr|yaourt|fromage|cottage|feta|mozzarella|parmesan|ricotta|chevre|emmental|comte|lait(?! de coco| d'amande))/.test(
      n
    )
  ) {
    return "Œufs & Produits laitiers";
  }
  if (
    /(avocat|brocoli|courgette|epinard|tomate|concombre|poivron|haricot vert|chou|champignon|asperge|aubergine|oignon|ail|echalote|carotte|celeri|radis|roquette|salade|kale|pomme(?! de terre)|fraise|myrtille|framboise|kiwi|poire|banane|orange|pamplemousse|citron|mangue|ananas|courge spaghetti|laitue)/.test(
      n
    )
  ) {
    return "Fruits & Légumes";
  }
  if (
    /(quinoa|riz|avoine|lentille|pois chiche|pates|sarrasin|boulgour|patate douce|pomme de terre|haricot noir|haricot rouge|pain|wrap|houmous|tofu|tempeh|seitan|edamame|huile|soja|pesto|cacao|chocolat|lait d'amande|lait de coco|farine|miel|sauce|vinaigre|moutarde|epice|curry|paprika)/.test(
      n
    )
  ) {
    return "Épicerie & Féculents";
  }

  return "Autres";
}

export function normalizeItemKey(name: string): string {
  return norm(name).replace(/\s+/g, " ");
}

export function mergeShoppingItems(
  current: ShoppingItem[],
  additions: Omit<ShoppingItem, "id" | "updatedAt">[]
): ShoppingItem[] {
  const next = [...current];
  const now = Date.now();

  for (const add of additions) {
    const key = normalizeItemKey(add.name);
    const existingIdx = next.findIndex(
      (item) => normalizeItemKey(item.name) === key && !item.checked
    );

    if (existingIdx >= 0) {
      const existing = next[existingIdx];
      const existingUnit = existing.unitLabel || "g";
      const addUnit = add.unitLabel || "g";
      if (existingUnit === addUnit) {
        const mergedSource =
          add.source && existing.source && !existing.source.includes(add.source)
            ? `${existing.source}, ${add.source}`
            : existing.source || add.source;
        next[existingIdx] = {
          ...existing,
          quantityGrams: Math.round((existing.quantityGrams + add.quantityGrams) * 10) / 10,
          source: mergedSource,
          updatedAt: now,
        };
        continue;
      }
    }

    next.unshift({
      ...add,
      id: crypto.randomUUID(),
      category: add.category || guessShoppingCategory(add.name),
      unitLabel: add.unitLabel || "g",
      updatedAt: now,
    });
  }

  return next;
}

export function recipeToShoppingAdditions(
  recipe: Recipe,
  servings: number = 1
): Omit<ShoppingItem, "id" | "updatedAt">[] {
  return recipe.ingredients.map((item) => ({
    name: item.name,
    quantityGrams: Math.round(item.grams * servings),
    unitLabel: "g",
    category: guessShoppingCategory(item.name),
    checked: false,
    source: servings > 1 ? `${recipe.title} (×${servings})` : recipe.title,
  }));
}

export function formatShoppingQuantity(item: ShoppingItem): string {
  const qty = Math.round(item.quantityGrams * 10) / 10;
  const unit = item.unitLabel || "g";
  if (unit === "g" && qty >= 1000) {
    const kg = Math.round((qty / 1000) * 100) / 100;
    return `${kg.toString().replace(".", ",")} kg`;
  }
  if (unit === "ml" && qty >= 1000) {
    const l = Math.round((qty / 1000) * 100) / 100;
    return `${l.toString().replace(".", ",")} L`;
  }
  return `${qty} ${unit}`;
}

export function parseSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function reconcileShoppingLists(
  localItems: ShoppingItem[],
  remoteItems: ShoppingItem[],
  deletedIds?: Set<string>
): ShoppingItem[] {
  const byId = new Map<string, ShoppingItem>();

  for (const item of remoteItems) {
    if (deletedIds?.has(item.id)) continue;
    byId.set(item.id, item);
  }
  for (const item of localItems) {
    if (deletedIds?.has(item.id)) continue;
    const remote = byId.get(item.id);
    if (!remote || item.updatedAt >= remote.updatedAt) {
      byId.set(item.id, item);
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.checked !== b.checked) return a.checked ? 1 : -1;
    return b.updatedAt - a.updatedAt;
  });
}
