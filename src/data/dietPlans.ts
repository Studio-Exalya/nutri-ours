import { DietPlan, MealType } from "../types";
import fastingImg from "../assets/images/diet_fasting_1798537060957.jpg";
import lowCarbImg from "../assets/images/diet_lowcarb_1798537060984.jpg";
import mediterraneanImg from "../assets/images/diet_mediterranean_1798537060438.jpg";

export const DIET_PLANS: DietPlan[] = [
  {
    id: "if-16-8-high-protein",
    name: "16:8 Hyperprotéiné",
    subtitle: "Recommandé · Fenêtre 12h–20h · ~0,77 kg/semaine",
    description:
      "Le meilleur équilibre entre satiété, simplicité et préservation musculaire pour passer de 100 kg à 80 kg en 6 mois. 16 heures de jeûne (eau, café noir, thé) puis 2 vrais repas riches en protéines et 1 collation pauvre en sucre.",
    image: fastingImg,
    bestFor: "Rythme quotidien facile à tenir sans frustration ni petites assiettes.",
    fastingHours: 16,
    eatingWindow: "12h00 – 20h00",
    objectives: {
      calories: 1700,
      protein: 165,
      fat: 52,
      sugar: 25,
      carbs: 135,
      waterMl: 2800,
    },
    rulesFavor: [
      "Jeûne (20h–12h) : eau plate ou gazeuse, café noir, thé vert/infusion sans sucre",
      "Rupture à 12h : protéines + fibres avant les féculents (évite le pic de glycémie)",
      "Viser 50–65 g de protéines à chaque repas principal et 25–40 g en collation",
      "Marcher 7 000 à 10 000 pas par jour pour amplifier le déficit sans fatiguer",
    ],
    rulesAvoid: [
      "Lait, sucre, jus ou édulcorants caloriques pendant la phase de jeûne",
      "Casser le jeûne avec des viennoiseries, du pain blanc ou du sucre rapide",
      "Grignoter après 20h (altère la digestion et la récupération nocturne)",
    ],
    sampleDay: {
      breakfast: [],
      lunch: [
        { name: "Blanc de poulet (cuit)", grams: 200, caloriesPer100g: 165, proteinPer100g: 31, fatPer100g: 3.6, sugarPer100g: 0, carbsPer100g: 0 },
        { name: "Quinoa (cuit)", grams: 160, caloriesPer100g: 120, proteinPer100g: 4.4, fatPer100g: 1.9, sugarPer100g: 0.9, carbsPer100g: 21.3 },
        { name: "Concombre", grams: 120, caloriesPer100g: 15, proteinPer100g: 0.7, fatPer100g: 0.1, sugarPer100g: 1.7, carbsPer100g: 3.6 },
        { name: "Tomates cerises", grams: 120, caloriesPer100g: 18, proteinPer100g: 0.9, fatPer100g: 0.2, sugarPer100g: 2.6, carbsPer100g: 3.9 },
        { name: "Huile d'olive vierge extra", grams: 8, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
      ],
      dinner: [
        { name: "Filet de cabillaud (au four)", grams: 220, caloriesPer100g: 105, proteinPer100g: 22.8, fatPer100g: 0.9, sugarPer100g: 0, carbsPer100g: 0 },
        { name: "Lentilles vertes (cuites)", grams: 140, caloriesPer100g: 116, proteinPer100g: 9, fatPer100g: 0.4, sugarPer100g: 1.8, carbsPer100g: 20.1 },
        { name: "Brocoli (vapeur)", grams: 200, caloriesPer100g: 35, proteinPer100g: 2.4, fatPer100g: 0.4, sugarPer100g: 1.4, carbsPer100g: 7.2 },
        { name: "Avocat", grams: 60, caloriesPer100g: 160, proteinPer100g: 2, fatPer100g: 14.7, sugarPer100g: 0.7, carbsPer100g: 8.5 },
        { name: "Huile d'olive vierge extra", grams: 8, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
      ],
      snacks: [
        { name: "Skyr nature (0 % MG)", grams: 220, caloriesPer100g: 63, proteinPer100g: 11, fatPer100g: 0.2, sugarPer100g: 3.9, carbsPer100g: 4 },
        { name: "Protéine whey isolat", grams: 25, caloriesPer100g: 370, proteinPer100g: 86, fatPer100g: 1.5, sugarPer100g: 2, carbsPer100g: 3 },
        { name: "Amandes (crues)", grams: 18, caloriesPer100g: 579, proteinPer100g: 21.2, fatPer100g: 49.9, sugarPer100g: 4.4, carbsPer100g: 21.6 },
        { name: "Myrtilles", grams: 80, caloriesPer100g: 57, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 10, carbsPer100g: 14.5 },
      ],
    },
  },
  {
    id: "if-18-6-lean",
    name: "18:6 Sèche low-sugar",
    subtitle: "Coupe-faim renforcé · Fenêtre 13h–19h · ~0,82 kg/semaine",
    description:
      "Idéal les jours de bureau calmes ou pour relancer un palier de poids. La fenêtre resserrée à 6 heures et le plafond strict à 20 g de sucre stabilisent l'énergie et limitent fortement les envies de grignotage.",
    image: lowCarbImg,
    bestFor: "Les journées peu sportives ou quand on veut casser un plateau.",
    fastingHours: 18,
    eatingWindow: "13h00 – 19h00",
    objectives: {
      calories: 1650,
      protein: 165,
      fat: 58,
      sugar: 20,
      carbs: 95,
      waterMl: 3000,
    },
    rulesFavor: [
      "Hydratation soutenue le matin (eau + pincée de sel ou électrolytes sans sucre)",
      "Assiettes riches en volume : courgettes, brocolis, épinards, haricots verts",
      "Protéines très denses : poulet, dinde, poisson, blancs d'œufs, skyr, whey",
    ],
    rulesAvoid: [
      "Tous les sucres ajoutés, boissons sucrées et fruits très riches en sucre",
      "Féculents raffinés qui relancent l'appétit en fin de soirée",
      "Accumuler la fatigue : revenir en 16:8 si le sommeil se dégrade",
    ],
    sampleDay: {
      breakfast: [],
      lunch: [
        { name: "Blanc de dinde (rôti)", grams: 220, caloriesPer100g: 135, proteinPer100g: 29.9, fatPer100g: 1.5, sugarPer100g: 0, carbsPer100g: 0 },
        { name: "Courgette (cuite)", grams: 220, caloriesPer100g: 17, proteinPer100g: 1.2, fatPer100g: 0.3, sugarPer100g: 2.5, carbsPer100g: 3.1 },
        { name: "Feta", grams: 35, caloriesPer100g: 264, proteinPer100g: 14.2, fatPer100g: 21.3, sugarPer100g: 0.8, carbsPer100g: 4.1 },
        { name: "Huile d'olive vierge extra", grams: 10, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
      ],
      dinner: [
        { name: "Filet de saumon (cuit)", grams: 190, caloriesPer100g: 208, proteinPer100g: 20.4, fatPer100g: 13.4, sugarPer100g: 0, carbsPer100g: 0 },
        { name: "Brocoli (vapeur)", grams: 220, caloriesPer100g: 35, proteinPer100g: 2.4, fatPer100g: 0.4, sugarPer100g: 1.4, carbsPer100g: 7.2 },
        { name: "Avocat", grams: 60, caloriesPer100g: 160, proteinPer100g: 2, fatPer100g: 14.7, sugarPer100g: 0.7, carbsPer100g: 8.5 },
      ],
      snacks: [
        { name: "Protéine whey isolat", grams: 35, caloriesPer100g: 370, proteinPer100g: 86, fatPer100g: 1.5, sugarPer100g: 2, carbsPer100g: 3 },
        { name: "Skyr nature (0 % MG)", grams: 200, caloriesPer100g: 63, proteinPer100g: 11, fatPer100g: 0.2, sugarPer100g: 3.9, carbsPer100g: 4 },
        { name: "Fraises", grams: 100, caloriesPer100g: 32, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 4.9, carbsPer100g: 7.7 },
      ],
    },
  },
  {
    id: "if-14-10-sport",
    name: "14:10 Équilibré & sport",
    subtitle: "Souple & énergisant · Fenêtre 10h–20h · ~0,73 kg/semaine",
    description:
      "Parfait pour les journées d'entraînement (musculation, course, vélo) ou une transition en douceur vers le jeûne intermittent. Un peu plus de glucides complexes pour soutenir la performance tout en restant hyperprotéiné.",
    image: mediterraneanImg,
    bestFor: "Les jours de séance de sport ou le week-end en gardant le rythme.",
    fastingHours: 14,
    eatingWindow: "10h00 – 20h00",
    objectives: {
      calories: 1750,
      protein: 160,
      fat: 50,
      sugar: 30,
      carbs: 165,
      waterMl: 3000,
    },
    rulesFavor: [
      "Placer les glucides complexes (avoine, patate douce, riz complet) autour du sport",
      "Maintenir 160 g de protéines répartis sur 3 prises solides",
      "Dormir 7 à 8 heures pour optimiser la récupération et limiter le cortisol",
    ],
    rulesAvoid: [
      "Sauces lourdes et fritures après l'entraînement",
      "Boissons énergisantes sucrées inutiles pour des séances de moins d'une heure",
    ],
    sampleDay: {
      breakfast: [
        { name: "Skyr nature (0 % MG)", grams: 220, caloriesPer100g: 63, proteinPer100g: 11, fatPer100g: 0.2, sugarPer100g: 3.9, carbsPer100g: 4 },
        { name: "Flocons d'avoine (secs)", grams: 45, caloriesPer100g: 379, proteinPer100g: 13.2, fatPer100g: 6.5, sugarPer100g: 0.9, carbsPer100g: 67.7 },
        { name: "Myrtilles", grams: 80, caloriesPer100g: 57, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 10, carbsPer100g: 14.5 },
        { name: "Noix", grams: 12, caloriesPer100g: 654, proteinPer100g: 15.2, fatPer100g: 65.2, sugarPer100g: 2.6, carbsPer100g: 13.7 },
      ],
      lunch: [
        { name: "Blanc de dinde (rôti)", grams: 200, caloriesPer100g: 135, proteinPer100g: 29.9, fatPer100g: 1.5, sugarPer100g: 0, carbsPer100g: 0 },
        { name: "Patate douce (au four)", grams: 180, caloriesPer100g: 90, proteinPer100g: 2, fatPer100g: 0.1, sugarPer100g: 6.5, carbsPer100g: 20.7 },
        { name: "Haricots verts (vapeur)", grams: 180, caloriesPer100g: 35, proteinPer100g: 1.9, fatPer100g: 0.3, sugarPer100g: 3.6, carbsPer100g: 7.9 },
        { name: "Huile d'olive vierge extra", grams: 8, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
      ],
      dinner: [
        { name: "Thon au naturel (égoutté)", grams: 180, caloriesPer100g: 116, proteinPer100g: 25.5, fatPer100g: 0.8, sugarPer100g: 0, carbsPer100g: 0 },
        { name: "Riz complet (cuit)", grams: 150, caloriesPer100g: 112, proteinPer100g: 2.6, fatPer100g: 0.9, sugarPer100g: 0.4, carbsPer100g: 23.5 },
        { name: "Tomates cerises", grams: 140, caloriesPer100g: 18, proteinPer100g: 0.9, fatPer100g: 0.2, sugarPer100g: 2.6, carbsPer100g: 3.9 },
        { name: "Huile d'olive vierge extra", grams: 10, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
      ],
      snacks: [
        { name: "Protéine whey isolat", grams: 30, caloriesPer100g: 370, proteinPer100g: 86, fatPer100g: 1.5, sugarPer100g: 2, carbsPer100g: 3 },
        { name: "Pomme", grams: 130, caloriesPer100g: 52, proteinPer100g: 0.3, fatPer100g: 0.2, sugarPer100g: 10.4, carbsPer100g: 13.8 },
      ],
    },
  },
];

export function computeMealTotals(items: DietPlan["sampleDay"][MealType]) {
  return items.reduce(
    (acc, item) => {
      const f = item.grams / 100;
      return {
        calories: acc.calories + item.caloriesPer100g * f,
        protein: acc.protein + item.proteinPer100g * f,
        fat: acc.fat + item.fatPer100g * f,
        sugar: acc.sugar + item.sugarPer100g * f,
        carbs: acc.carbs + item.carbsPer100g * f,
      };
    },
    { calories: 0, protein: 0, fat: 0, sugar: 0, carbs: 0 }
  );
}

export function computePlanDayTotals(plan: DietPlan) {
  const meals: MealType[] = ["breakfast", "lunch", "dinner", "snacks"];
  return meals.reduce(
    (acc, meal) => {
      const mt = computeMealTotals(plan.sampleDay[meal]);
      return {
        calories: acc.calories + mt.calories,
        protein: acc.protein + mt.protein,
        fat: acc.fat + mt.fat,
        sugar: acc.sugar + mt.sugar,
        carbs: acc.carbs + mt.carbs,
      };
    },
    { calories: 0, protein: 0, fat: 0, sugar: 0, carbs: 0 }
  );
}
