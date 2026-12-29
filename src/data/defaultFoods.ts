import { FoodItem } from "../types";

export const DEFAULT_FOOD_ITEMS: FoodItem[] = [
  // Protéines
  { id: "f-chicken", name: "Blanc de poulet (cuit)", category: "Protéines", caloriesPer100g: 165, proteinPer100g: 31, fatPer100g: 3.6, sugarPer100g: 0, carbsPer100g: 0, fiberPer100g: 0, servingGrams: 150, source: "local" },
  { id: "f-turkey", name: "Blanc de dinde (rôti)", category: "Protéines", caloriesPer100g: 135, proteinPer100g: 29.9, fatPer100g: 1.5, sugarPer100g: 0, carbsPer100g: 0, fiberPer100g: 0, servingGrams: 150, source: "local" },
  { id: "f-salmon", name: "Filet de saumon (cuit)", category: "Protéines", caloriesPer100g: 208, proteinPer100g: 20.4, fatPer100g: 13.4, sugarPer100g: 0, carbsPer100g: 0, fiberPer100g: 0, servingGrams: 150, source: "local" },
  { id: "f-tuna", name: "Thon au naturel (égoutté)", category: "Protéines", caloriesPer100g: 116, proteinPer100g: 25.5, fatPer100g: 0.8, sugarPer100g: 0, carbsPer100g: 0, fiberPer100g: 0, servingGrams: 130, source: "local" },
  { id: "f-cod", name: "Filet de cabillaud (au four)", category: "Protéines", caloriesPer100g: 105, proteinPer100g: 22.8, fatPer100g: 0.9, sugarPer100g: 0, carbsPer100g: 0, fiberPer100g: 0, servingGrams: 180, source: "local" },
  { id: "f-shrimp", name: "Crevettes (cuites)", category: "Protéines", caloriesPer100g: 99, proteinPer100g: 24, fatPer100g: 0.3, sugarPer100g: 0, carbsPer100g: 0.2, fiberPer100g: 0, servingGrams: 150, source: "local" },
  { id: "f-beef", name: "Bœuf haché maigre (5 % MG)", category: "Protéines", caloriesPer100g: 137, proteinPer100g: 21.4, fatPer100g: 5, sugarPer100g: 0, carbsPer100g: 0, fiberPer100g: 0, servingGrams: 150, source: "local" },
  { id: "f-eggs", name: "Œuf entier (dur)", category: "Protéines", caloriesPer100g: 155, proteinPer100g: 12.6, fatPer100g: 10.6, sugarPer100g: 1.1, carbsPer100g: 1.1, fiberPer100g: 0, servingGrams: 110, source: "local" },
  { id: "f-eggwhite", name: "Blancs d'œufs", category: "Protéines", caloriesPer100g: 52, proteinPer100g: 10.9, fatPer100g: 0.2, sugarPer100g: 0.7, carbsPer100g: 0.7, fiberPer100g: 0, servingGrams: 150, source: "local" },
  { id: "f-tofu", name: "Tofu ferme", category: "Protéines", caloriesPer100g: 144, proteinPer100g: 17.3, fatPer100g: 8.7, sugarPer100g: 0.6, carbsPer100g: 2.8, fiberPer100g: 2.3, servingGrams: 150, source: "local" },
  { id: "f-whey", name: "Protéine whey isolat", category: "Protéines", caloriesPer100g: 370, proteinPer100g: 86, fatPer100g: 1.5, sugarPer100g: 2, carbsPer100g: 3, fiberPer100g: 0, servingGrams: 30, source: "local" },

  // Produits laitiers
  { id: "f-skyr", name: "Skyr nature (0 % MG)", category: "Laitiers", caloriesPer100g: 63, proteinPer100g: 11, fatPer100g: 0.2, sugarPer100g: 3.9, carbsPer100g: 4, fiberPer100g: 0, servingGrams: 200, source: "local" },
  { id: "f-greek", name: "Yaourt grec (0 % MG)", category: "Laitiers", caloriesPer100g: 59, proteinPer100g: 10.2, fatPer100g: 0.4, sugarPer100g: 3.2, carbsPer100g: 3.6, fiberPer100g: 0, servingGrams: 200, source: "local" },
  { id: "f-cottage", name: "Fromage blanc / cottage (allégé)", category: "Laitiers", caloriesPer100g: 81, proteinPer100g: 11.1, fatPer100g: 2.3, sugarPer100g: 3.6, carbsPer100g: 3.8, fiberPer100g: 0, servingGrams: 150, source: "local" },
  { id: "f-feta", name: "Feta", category: "Laitiers", caloriesPer100g: 264, proteinPer100g: 14.2, fatPer100g: 21.3, sugarPer100g: 0.8, carbsPer100g: 4.1, fiberPer100g: 0, servingGrams: 30, source: "local" },
  { id: "f-milk-skim", name: "Lait demi-écrémé", category: "Laitiers", caloriesPer100g: 46, proteinPer100g: 3.4, fatPer100g: 1.6, sugarPer100g: 4.8, carbsPer100g: 4.8, fiberPer100g: 0, servingGrams: 200, source: "local" },

  // Céréales & Féculents
  { id: "f-oats", name: "Flocons d'avoine (secs)", category: "Céréales", caloriesPer100g: 379, proteinPer100g: 13.2, fatPer100g: 6.5, sugarPer100g: 0.9, carbsPer100g: 67.7, fiberPer100g: 10.1, servingGrams: 50, source: "local" },
  { id: "f-quinoa", name: "Quinoa (cuit)", category: "Céréales", caloriesPer100g: 120, proteinPer100g: 4.4, fatPer100g: 1.9, sugarPer100g: 0.9, carbsPer100g: 21.3, fiberPer100g: 2.8, servingGrams: 150, source: "local" },
  { id: "f-brownrice", name: "Riz complet (cuit)", category: "Céréales", caloriesPer100g: 112, proteinPer100g: 2.6, fatPer100g: 0.9, sugarPer100g: 0.4, carbsPer100g: 23.5, fiberPer100g: 1.8, servingGrams: 150, source: "local" },
  { id: "f-sweetpotato", name: "Patate douce (au four)", category: "Céréales", caloriesPer100g: 90, proteinPer100g: 2, fatPer100g: 0.1, sugarPer100g: 6.5, carbsPer100g: 20.7, fiberPer100g: 3.3, servingGrams: 180, source: "local" },
  { id: "f-bread-wg", name: "Pain complet", category: "Céréales", caloriesPer100g: 247, proteinPer100g: 12.5, fatPer100g: 3.4, sugarPer100g: 4.3, carbsPer100g: 41.3, fiberPer100g: 6.8, servingGrams: 60, source: "local" },
  { id: "f-pasta-wg", name: "Pâtes complètes (cuites)", category: "Céréales", caloriesPer100g: 124, proteinPer100g: 5.3, fatPer100g: 0.5, sugarPer100g: 0.8, carbsPer100g: 26.5, fiberPer100g: 4.5, servingGrams: 180, source: "local" },
  { id: "f-lentils", name: "Lentilles vertes (cuites)", category: "Légumineuses", caloriesPer100g: 116, proteinPer100g: 9, fatPer100g: 0.4, sugarPer100g: 1.8, carbsPer100g: 20.1, fiberPer100g: 7.9, servingGrams: 150, source: "local" },
  { id: "f-chickpeas", name: "Pois chiches (cuits)", category: "Légumineuses", caloriesPer100g: 164, proteinPer100g: 8.9, fatPer100g: 2.6, sugarPer100g: 4.8, carbsPer100g: 27.4, fiberPer100g: 7.6, servingGrams: 100, source: "local" },
  { id: "f-hummus", name: "Houmous classique", category: "Légumineuses", caloriesPer100g: 166, proteinPer100g: 7.9, fatPer100g: 9.6, sugarPer100g: 0.3, carbsPer100g: 14.3, fiberPer100g: 6, servingGrams: 40, source: "local" },

  // Légumes
  { id: "f-broccoli", name: "Brocoli (vapeur)", category: "Légumes", caloriesPer100g: 35, proteinPer100g: 2.4, fatPer100g: 0.4, sugarPer100g: 1.4, carbsPer100g: 7.2, fiberPer100g: 3.3, servingGrams: 150, source: "local" },
  { id: "f-spinach", name: "Épinards (frais)", category: "Légumes", caloriesPer100g: 23, proteinPer100g: 2.9, fatPer100g: 0.4, sugarPer100g: 0.4, carbsPer100g: 3.6, fiberPer100g: 2.2, servingGrams: 100, source: "local" },
  { id: "f-cucumber", name: "Concombre", category: "Légumes", caloriesPer100g: 15, proteinPer100g: 0.7, fatPer100g: 0.1, sugarPer100g: 1.7, carbsPer100g: 3.6, fiberPer100g: 0.5, servingGrams: 120, source: "local" },
  { id: "f-tomato", name: "Tomates cerises", category: "Légumes", caloriesPer100g: 18, proteinPer100g: 0.9, fatPer100g: 0.2, sugarPer100g: 2.6, carbsPer100g: 3.9, fiberPer100g: 1.2, servingGrams: 120, source: "local" },
  { id: "f-zucchini", name: "Courgette (cuite)", category: "Légumes", caloriesPer100g: 17, proteinPer100g: 1.2, fatPer100g: 0.3, sugarPer100g: 2.5, carbsPer100g: 3.1, fiberPer100g: 1, servingGrams: 180, source: "local" },
  { id: "f-greenbeans", name: "Haricots verts (vapeur)", category: "Légumes", caloriesPer100g: 35, proteinPer100g: 1.9, fatPer100g: 0.3, sugarPer100g: 3.6, carbsPer100g: 7.9, fiberPer100g: 3.2, servingGrams: 150, source: "local" },
  { id: "f-bellpepper", name: "Poivron rouge", category: "Légumes", caloriesPer100g: 31, proteinPer100g: 1, fatPer100g: 0.3, sugarPer100g: 4.2, carbsPer100g: 6, fiberPer100g: 2.1, servingGrams: 120, source: "local" },
  { id: "f-cauliflower", name: "Chou-fleur (cuit)", category: "Légumes", caloriesPer100g: 23, proteinPer100g: 1.8, fatPer100g: 0.5, sugarPer100g: 2.1, carbsPer100g: 4.1, fiberPer100g: 2.3, servingGrams: 180, source: "local" },

  // Fruits
  { id: "f-apple", name: "Pomme", category: "Fruits", caloriesPer100g: 52, proteinPer100g: 0.3, fatPer100g: 0.2, sugarPer100g: 10.4, carbsPer100g: 13.8, fiberPer100g: 2.4, servingGrams: 150, source: "local" },
  { id: "f-banana", name: "Banane", category: "Fruits", caloriesPer100g: 89, proteinPer100g: 1.1, fatPer100g: 0.3, sugarPer100g: 12.2, carbsPer100g: 22.8, fiberPer100g: 2.6, servingGrams: 120, source: "local" },
  { id: "f-blueberries", name: "Myrtilles", category: "Fruits", caloriesPer100g: 57, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 10, carbsPer100g: 14.5, fiberPer100g: 2.4, servingGrams: 100, source: "local" },
  { id: "f-strawberries", name: "Fraises", category: "Fruits", caloriesPer100g: 32, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 4.9, carbsPer100g: 7.7, fiberPer100g: 2, servingGrams: 150, source: "local" },
  { id: "f-orange", name: "Orange", category: "Fruits", caloriesPer100g: 47, proteinPer100g: 0.9, fatPer100g: 0.1, sugarPer100g: 9.4, carbsPer100g: 11.8, fiberPer100g: 2.4, servingGrams: 150, source: "local" },

  // Bons gras, Noix & Huiles
  { id: "f-avocado", name: "Avocat", category: "Lipides", caloriesPer100g: 160, proteinPer100g: 2, fatPer100g: 14.7, sugarPer100g: 0.7, carbsPer100g: 8.5, fiberPer100g: 6.7, servingGrams: 75, source: "local" },
  { id: "f-oliveoil", name: "Huile d'olive vierge extra", category: "Lipides", caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0, fiberPer100g: 0, servingGrams: 10, source: "local" },
  { id: "f-almonds", name: "Amandes (crues)", category: "Noix", caloriesPer100g: 579, proteinPer100g: 21.2, fatPer100g: 49.9, sugarPer100g: 4.4, carbsPer100g: 21.6, fiberPer100g: 12.5, servingGrams: 25, source: "local" },
  { id: "f-walnuts", name: "Noix", category: "Noix", caloriesPer100g: 654, proteinPer100g: 15.2, fatPer100g: 65.2, sugarPer100g: 2.6, carbsPer100g: 13.7, fiberPer100g: 6.7, servingGrams: 20, source: "local" },
  { id: "f-peanutbutter", name: "Beurre de cacahuète naturel", category: "Noix", caloriesPer100g: 588, proteinPer100g: 25, fatPer100g: 50, sugarPer100g: 6.2, carbsPer100g: 20, fiberPer100g: 6, servingGrams: 20, source: "local" },
  { id: "f-chiaseeds", name: "Graines de chia", category: "Noix", caloriesPer100g: 486, proteinPer100g: 16.5, fatPer100g: 30.7, sugarPer100g: 0, carbsPer100g: 42.1, fiberPer100g: 34.4, servingGrams: 15, source: "local" },
  { id: "f-darkchoc", name: "Chocolat noir (85 %)", category: "Extras", caloriesPer100g: 598, proteinPer100g: 10.6, fatPer100g: 46, sugarPer100g: 14, carbsPer100g: 30, fiberPer100g: 11, servingGrams: 15, source: "local" },
];
