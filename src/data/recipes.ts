import { DietMealItem, FoodItem, Recipe } from "../types";
import mediterraneanImg from "../assets/images/diet_mediterranean_1798537060438.jpg";
import lowCarbImg from "../assets/images/diet_lowcarb_1798537060984.jpg";
import fastingImg from "../assets/images/diet_fasting_1798537060957.jpg";
import balancedImg from "../assets/images/diet_balanced_1798537062074.jpg";
import beefBowlImg from "../assets/images/recipe_beef_bowl_1798540632904.jpg";
import shrimpSaladImg from "../assets/images/recipe_shrimp_salad_1798540632242.jpg";
import { EXTRA_RUPTURE_RECIPES } from "./recipesRupture";
import { EXTRA_PLATS_RECIPES } from "./recipesPlats";
import { EXTRA_COLLATIONS_RECIPES } from "./recipesCollations";

export const RECIPES: Recipe[] = [
  // === RUPTURE DE JEÛNE (12h) ===
  {
    id: "r-poached-eggs-skyr",
    title: "Assiette rupture de jeûne : œufs pochés & skyr myrtilles",
    category: "rupture",
    defaultMeal: "lunch",
    prepMinutes: 12,
    image: fastingImg,
    summary: "L'assiette idéale à 12h : zéro pic de sucre, satiété immédiate et presque 50 g de protéines.",
    fastingTip: "Commencez par les œufs et le pain complet avant le bol de skyr aux fruits pour lisser la glycémie.",
    ingredients: [
      { name: "Œuf entier (dur/poché)", grams: 110, caloriesPer100g: 155, proteinPer100g: 12.6, fatPer100g: 10.6, sugarPer100g: 1.1, carbsPer100g: 1.1 },
      { name: "Pain complet", grams: 60, caloriesPer100g: 247, proteinPer100g: 12.5, fatPer100g: 3.4, sugarPer100g: 4.3, carbsPer100g: 41.3 },
      { name: "Skyr nature (0 % MG)", grams: 220, caloriesPer100g: 63, proteinPer100g: 11, fatPer100g: 0.2, sugarPer100g: 3.9, carbsPer100g: 4 },
      { name: "Myrtilles", grams: 80, caloriesPer100g: 57, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 10, carbsPer100g: 14.5 },
      { name: "Noix", grams: 12, caloriesPer100g: 654, proteinPer100g: 15.2, fatPer100g: 65.2, sugarPer100g: 2.6, carbsPer100g: 13.7 },
    ],
    steps: [
      "Faites toaster la tranche de pain complet et pochez 2 œufs pendant 3 minutes dans une eau frémissante.",
      "Déposez les œufs sur le pain, poivrez et ajoutez quelques herbes fraîches.",
      "Servez à côté le bol de skyr nature garni de myrtilles et de noix concassées.",
    ],
  },
  {
    id: "r-omelette-spinach-feta",
    title: "Omelette blanche épinards, feta & dinde",
    category: "rupture",
    defaultMeal: "lunch",
    prepMinutes: 8,
    summary: "Volume énorme dans l'assiette pour moins de 380 kcal et plus de 50 g de protéines pures.",
    fastingTip: "Parfait pour un jeûne 18:6 très pauvre en glucides.",
    ingredients: [
      { name: "Blancs d'œufs", grams: 220, caloriesPer100g: 52, proteinPer100g: 10.9, fatPer100g: 0.2, sugarPer100g: 0.7, carbsPer100g: 0.7 },
      { name: "Œuf entier", grams: 55, caloriesPer100g: 155, proteinPer100g: 12.6, fatPer100g: 10.6, sugarPer100g: 1.1, carbsPer100g: 1.1 },
      { name: "Blanc de dinde (rôti)", grams: 70, caloriesPer100g: 135, proteinPer100g: 29.9, fatPer100g: 1.5, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Épinards (frais)", grams: 100, caloriesPer100g: 23, proteinPer100g: 2.9, fatPer100g: 0.4, sugarPer100g: 0.4, carbsPer100g: 3.6 },
      { name: "Feta", grams: 30, caloriesPer100g: 264, proteinPer100g: 14.2, fatPer100g: 21.3, sugarPer100g: 0.8, carbsPer100g: 4.1 },
    ],
    steps: [
      "Faites tomber rapidement les épinards frais dans une poêle antiadhésive chaude.",
      "Versez les blancs d'œufs battus avec l'œuf entier, la dinde en dés et la feta émiettée.",
      "Cuisez 3 à 4 minutes à feu moyen, repliez et servez avec du poivre noir.",
    ],
  },
  {
    id: "r-proats-skyr-walnuts",
    title: "Porridge hyperprotéiné (Proats) skyr & whey",
    category: "rupture",
    defaultMeal: "lunch",
    prepMinutes: 5,
    summary: "Rapide, crémeux et idéal avant une séance de sport dans une fenêtre 14:10 ou 16:8.",
    fastingTip: "Excellent option sucrée naturelle sans sucre ajouté.",
    ingredients: [
      { name: "Flocons d'avoine (secs)", grams: 50, caloriesPer100g: 379, proteinPer100g: 13.2, fatPer100g: 6.5, sugarPer100g: 0.9, carbsPer100g: 67.7 },
      { name: "Protéine whey isolat", grams: 25, caloriesPer100g: 370, proteinPer100g: 86, fatPer100g: 1.5, sugarPer100g: 2, carbsPer100g: 3 },
      { name: "Skyr nature (0 % MG)", grams: 150, caloriesPer100g: 63, proteinPer100g: 11, fatPer100g: 0.2, sugarPer100g: 3.9, carbsPer100g: 4 },
      { name: "Myrtilles", grams: 70, caloriesPer100g: 57, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 10, carbsPer100g: 14.5 },
      { name: "Noix", grams: 10, caloriesPer100g: 654, proteinPer100g: 15.2, fatPer100g: 65.2, sugarPer100g: 2.6, carbsPer100g: 13.7 },
    ],
    steps: [
      "Mélangez les flocons d'avoine avec 120 ml d'eau chaude et laissez gonfler 3 minutes.",
      "Hors du feu (tiède), incorporez le skyr puis la whey pour obtenir une texture lisse.",
      "Ajoutez les myrtilles, une pincée de cannelle et les noix.",
    ],
  },
  {
    id: "r-cottage-tuna-bowl",
    title: "Bol fraîcheur cottage cheese, thon & concombre",
    category: "rupture",
    defaultMeal: "lunch",
    prepMinutes: 5,
    summary: "Zéro cuisson, ultra-frais et très riche en protéines maigres pour casser le jeûne en 5 minutes.",
    fastingTip: "Idéal au bureau quand vous n'avez pas de micro-ondes.",
    ingredients: [
      { name: "Thon au naturel (égoutté)", grams: 140, caloriesPer100g: 116, proteinPer100g: 25.5, fatPer100g: 0.8, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Fromage blanc / cottage (allégé)", grams: 180, caloriesPer100g: 81, proteinPer100g: 11.1, fatPer100g: 2.3, sugarPer100g: 3.6, carbsPer100g: 3.8 },
      { name: "Concombre", grams: 150, caloriesPer100g: 15, proteinPer100g: 0.7, fatPer100g: 0.1, sugarPer100g: 1.7, carbsPer100g: 3.6 },
      { name: "Tomates cerises", grams: 120, caloriesPer100g: 18, proteinPer100g: 0.9, fatPer100g: 0.2, sugarPer100g: 2.6, carbsPer100g: 3.9 },
      { name: "Huile d'olive vierge extra", grams: 5, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
    ],
    steps: [
      "Coupez le concombre en dés et les tomates cerises en deux.",
      "Déposez le cottage cheese dans un bol, ajoutez le thon émietté et les légumes.",
      "Assaisonnez avec jus de citron, ciboulette, poivre et un filet d'huile d'olive.",
    ],
  },
  {
    id: "r-eggs-avocado-turkey",
    title: "Œufs brouillés, avocat & tranches de dinde",
    category: "rupture",
    defaultMeal: "lunch",
    prepMinutes: 8,
    summary: "Bons lipides et protéines complètes pour une énergie stable pendant 5 heures.",
    fastingTip: "Réduit nettement les fringales sucrées de l'après-midi.",
    ingredients: [
      { name: "Œuf entier", grams: 110, caloriesPer100g: 155, proteinPer100g: 12.6, fatPer100g: 10.6, sugarPer100g: 1.1, carbsPer100g: 1.1 },
      { name: "Blancs d'œufs", grams: 120, caloriesPer100g: 52, proteinPer100g: 10.9, fatPer100g: 0.2, sugarPer100g: 0.7, carbsPer100g: 0.7 },
      { name: "Blanc de dinde (rôti)", grams: 100, caloriesPer100g: 135, proteinPer100g: 29.9, fatPer100g: 1.5, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Avocat", grams: 65, caloriesPer100g: 160, proteinPer100g: 2, fatPer100g: 14.7, sugarPer100g: 0.7, carbsPer100g: 8.5 },
      { name: "Pain complet", grams: 40, caloriesPer100g: 247, proteinPer100g: 12.5, fatPer100g: 3.4, sugarPer100g: 4.3, carbsPer100g: 41.3 },
    ],
    steps: [
      "Battez les œufs entiers et les blancs avec une pincée de sel et de poivre.",
      "Brouillez-les doucement à feu bas pour garder une texture moelleuse.",
      "Servez avec la dinde tiédie, l'avocat en tranches et le pain complet toasté.",
    ],
  },
  ...EXTRA_RUPTURE_RECIPES,

  // === DÉJEUNERS & DÎNERS HYPERPROTÉINÉS ===
  {
    id: "r-med-chicken-bowl",
    title: "Bol méditerranéen poulet grillé & quinoa",
    category: "plat",
    defaultMeal: "lunch",
    prepMinutes: 20,
    image: mediterraneanImg,
    summary: "Le grand classique hyperprotéiné : 62 g de protéines, croquant, frais et facile à préparer en avance.",
    fastingTip: "Se conserve 3 jours au frigo pour vos déjeuners de la semaine.",
    ingredients: [
      { name: "Blanc de poulet (cuit)", grams: 200, caloriesPer100g: 165, proteinPer100g: 31, fatPer100g: 3.6, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Quinoa (cuit)", grams: 150, caloriesPer100g: 120, proteinPer100g: 4.4, fatPer100g: 1.9, sugarPer100g: 0.9, carbsPer100g: 21.3 },
      { name: "Concombre", grams: 120, caloriesPer100g: 15, proteinPer100g: 0.7, fatPer100g: 0.1, sugarPer100g: 1.7, carbsPer100g: 3.6 },
      { name: "Tomates cerises", grams: 120, caloriesPer100g: 18, proteinPer100g: 0.9, fatPer100g: 0.2, sugarPer100g: 2.6, carbsPer100g: 3.9 },
      { name: "Huile d'olive vierge extra", grams: 8, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
    ],
    steps: [
      "Assaisonnez le poulet d'origan, ail et citron puis saisissez-le 5 minutes de chaque côté.",
      "Disposez le quinoa tiède, le concombre et les tomates cerises dans un grand bol.",
      "Tranchez le poulet par-dessus et ajoutez 1 cuillère d'huile d'olive et du citron.",
    ],
  },
  {
    id: "r-salmon-broccoli-avocado",
    title: "Pavé de saumon rôti, brocoli & avocat",
    category: "plat",
    defaultMeal: "dinner",
    prepMinutes: 18,
    image: lowCarbImg,
    summary: "Dîner riche en oméga-3 et très pauvre en sucre pour une récupération nocturne optimale.",
    fastingTip: "Aucun glucide rapide le soir : facilite l'entrée en phase de jeûne à 20h.",
    ingredients: [
      { name: "Filet de saumon (cuit)", grams: 180, caloriesPer100g: 208, proteinPer100g: 20.4, fatPer100g: 13.4, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Brocoli (vapeur)", grams: 220, caloriesPer100g: 35, proteinPer100g: 2.4, fatPer100g: 0.4, sugarPer100g: 1.4, carbsPer100g: 7.2 },
      { name: "Avocat", grams: 60, caloriesPer100g: 160, proteinPer100g: 2, fatPer100g: 14.7, sugarPer100g: 0.7, carbsPer100g: 8.5 },
    ],
    steps: [
      "Enfournez ou poêlez le pavé de saumon côté peau 10 à 12 minutes à 190 °C.",
      "Faites cuire les fleurettes de brocoli à la vapeur 6 minutes pour qu'elles restent croquantes.",
      "Dressez avec l'avocat tranché, un filet de citron et de l'aneth.",
    ],
  },
  {
    id: "r-lean-beef-greenbeans",
    title: "Bavette maigre, haricots verts & patate douce",
    category: "plat",
    defaultMeal: "dinner",
    prepMinutes: 20,
    image: beefBowlImg,
    summary: "Un vrai plat bistrot version sèche : riche en fer, créatine naturelle et 48 g de protéines.",
    fastingTip: "Top après une séance de musculation pour recharger sans excès.",
    ingredients: [
      { name: "Bœuf maigre (5 % MG)", grams: 190, caloriesPer100g: 137, proteinPer100g: 21.4, fatPer100g: 5, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Haricots verts (vapeur)", grams: 200, caloriesPer100g: 35, proteinPer100g: 1.9, fatPer100g: 0.3, sugarPer100g: 3.6, carbsPer100g: 7.9 },
      { name: "Patate douce (au four)", grams: 150, caloriesPer100g: 90, proteinPer100g: 2, fatPer100g: 0.1, sugarPer100g: 6.5, carbsPer100g: 20.7 },
      { name: "Huile d'olive vierge extra", grams: 5, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
    ],
    steps: [
      "Coupez la patate douce en petits dés et rôtissez-les 18 min au four ou à l'airfryer.",
      "Saisissez la viande à feu vif 2 minutes par face, salez, poivrez et laissez reposer 3 minutes.",
      "Servez avec les haricots verts vapeur et du persil frais.",
    ],
  },
  {
    id: "r-shrimp-avocado-bowl",
    title: "Bowl crevettes à l'ail, avocat & quinoa",
    category: "plat",
    defaultMeal: "lunch",
    prepMinutes: 15,
    image: shrimpSaladImg,
    summary: "Ultra-léger en calories mais rassasiant grâce aux crevettes (24 g de protéines / 100 g).",
    fastingTip: "Parfait pour garder de la marge calorique pour le dîner.",
    ingredients: [
      { name: "Crevettes (cuites)", grams: 220, caloriesPer100g: 99, proteinPer100g: 24, fatPer100g: 0.3, sugarPer100g: 0, carbsPer100g: 0.2 },
      { name: "Quinoa (cuit)", grams: 120, caloriesPer100g: 120, proteinPer100g: 4.4, fatPer100g: 1.9, sugarPer100g: 0.9, carbsPer100g: 21.3 },
      { name: "Épinards (frais)", grams: 80, caloriesPer100g: 23, proteinPer100g: 2.9, fatPer100g: 0.4, sugarPer100g: 0.4, carbsPer100g: 3.6 },
      { name: "Concombre", grams: 100, caloriesPer100g: 15, proteinPer100g: 0.7, fatPer100g: 0.1, sugarPer100g: 1.7, carbsPer100g: 3.6 },
      { name: "Tomates cerises", grams: 100, caloriesPer100g: 18, proteinPer100g: 0.9, fatPer100g: 0.2, sugarPer100g: 2.6, carbsPer100g: 3.9 },
      { name: "Avocat", grams: 60, caloriesPer100g: 160, proteinPer100g: 2, fatPer100g: 14.7, sugarPer100g: 0.7, carbsPer100g: 8.5 },
    ],
    steps: [
      "Faites revenir les crevettes 3 minutes avec ail, zeste de citron vert et persil.",
      "Assemblez le quinoa, les pousses d'épinards, le concombre et les tomates cerises.",
      "Ajoutez les crevettes chaudes, l'avocat et quelques graines de sésame.",
    ],
  },
  {
    id: "r-turkey-sweetpotato-hummus",
    title: "Assiette dinde rôtie, patate douce & houmous",
    category: "plat",
    defaultMeal: "lunch",
    prepMinutes: 22,
    image: balancedImg,
    summary: "L'assiette meal-prep par excellence : 60 g de protéines et de bons glucides lents.",
    fastingTip: "Très rassasiante : permet facilement de tenir jusqu'au dîner sans grignoter.",
    ingredients: [
      { name: "Blanc de dinde (rôti)", grams: 200, caloriesPer100g: 135, proteinPer100g: 29.9, fatPer100g: 1.5, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Patate douce (au four)", grams: 180, caloriesPer100g: 90, proteinPer100g: 2, fatPer100g: 0.1, sugarPer100g: 6.5, carbsPer100g: 20.7 },
      { name: "Haricots verts (vapeur)", grams: 160, caloriesPer100g: 35, proteinPer100g: 1.9, fatPer100g: 0.3, sugarPer100g: 3.6, carbsPer100g: 7.9 },
      { name: "Houmous classique", grams: 40, caloriesPer100g: 166, proteinPer100g: 7.9, fatPer100g: 9.6, sugarPer100g: 0.3, carbsPer100g: 14.3 },
    ],
    steps: [
      "Faites rôtir les cubes de patate douce 20 min au four avec paprika et poivre.",
      "Cuisez la dinde à la poêle ou au four puis coupez-la en aiguillettes.",
      "Servez avec les haricots verts vapeur et une belle cuillère de houmous.",
    ],
  },
  {
    id: "r-cod-lentils-broccoli",
    title: "Cabillaud au citron, lentilles vertes & brocoli",
    category: "plat",
    defaultMeal: "dinner",
    prepMinutes: 18,
    summary: "Combo gagnant protéines + fibres pour moins de 450 kcal et 63 g de protéines !",
    fastingTip: "Les fibres des lentilles ralentissent la digestion toute la soirée.",
    ingredients: [
      { name: "Filet de cabillaud (au four)", grams: 220, caloriesPer100g: 105, proteinPer100g: 22.8, fatPer100g: 0.9, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Lentilles vertes (cuites)", grams: 150, caloriesPer100g: 116, proteinPer100g: 9, fatPer100g: 0.4, sugarPer100g: 1.8, carbsPer100g: 20.1 },
      { name: "Brocoli (vapeur)", grams: 200, caloriesPer100g: 35, proteinPer100g: 2.4, fatPer100g: 0.4, sugarPer100g: 1.4, carbsPer100g: 7.2 },
      { name: "Huile d'olive vierge extra", grams: 8, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
    ],
    steps: [
      "Faites cuire le cabillaud 12 minutes au four avec citron, thym et poivre.",
      "Réchauffez les lentilles vertes avec un filet d'huile d'olive et une échalote.",
      "Accompagnez du brocoli vapeur croquant.",
    ],
  },
  {
    id: "r-beef-zucchini-feta",
    title: "Poêlée bœuf 5 %, courgettes & feta",
    category: "plat",
    defaultMeal: "dinner",
    prepMinutes: 15,
    summary: "Recette express à la poêle, faible en glucides et ultra-savoureuse.",
    fastingTip: "Zéro vaisselle : un seul wok et un dîner prêt en 15 min avant 20h.",
    ingredients: [
      { name: "Bœuf haché maigre (5 % MG)", grams: 200, caloriesPer100g: 137, proteinPer100g: 21.4, fatPer100g: 5, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Courgette (cuite)", grams: 250, caloriesPer100g: 17, proteinPer100g: 1.2, fatPer100g: 0.3, sugarPer100g: 2.5, carbsPer100g: 3.1 },
      { name: "Poivron rouge", grams: 120, caloriesPer100g: 31, proteinPer100g: 1, fatPer100g: 0.3, sugarPer100g: 4.2, carbsPer100g: 6 },
      { name: "Feta", grams: 30, caloriesPer100g: 264, proteinPer100g: 14.2, fatPer100g: 21.3, sugarPer100g: 0.8, carbsPer100g: 4.1 },
    ],
    steps: [
      "Faites revenir le poivron et la courgette en dés 6 minutes à feu vif avec des herbes de Provence.",
      "Ajoutez le bœuf haché 5 %, émiettez et poursuivez 5 minutes.",
      "Parsemez de feta hors du feu et servez immédiatement.",
    ],
  },
  {
    id: "r-tuna-chickpea-salad",
    title: "Salade complète thon, pois chiches & œuf dur",
    category: "plat",
    defaultMeal: "lunch",
    prepMinutes: 10,
    summary: "Sans cuisson, économique, riche en fibres et 55 g de protéines.",
    fastingTip: "Excellente option à emporter au travail pour tenir toute l'après-midi.",
    ingredients: [
      { name: "Thon au naturel (égoutté)", grams: 160, caloriesPer100g: 116, proteinPer100g: 25.5, fatPer100g: 0.8, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Pois chiches (cuits)", grams: 100, caloriesPer100g: 164, proteinPer100g: 8.9, fatPer100g: 2.6, sugarPer100g: 4.8, carbsPer100g: 27.4 },
      { name: "Œuf entier (dur)", grams: 55, caloriesPer100g: 155, proteinPer100g: 12.6, fatPer100g: 10.6, sugarPer100g: 1.1, carbsPer100g: 1.1 },
      { name: "Tomates cerises", grams: 120, caloriesPer100g: 18, proteinPer100g: 0.9, fatPer100g: 0.2, sugarPer100g: 2.6, carbsPer100g: 3.9 },
      { name: "Concombre", grams: 120, caloriesPer100g: 15, proteinPer100g: 0.7, fatPer100g: 0.1, sugarPer100g: 1.7, carbsPer100g: 3.6 },
      { name: "Huile d'olive vierge extra", grams: 8, caloriesPer100g: 884, proteinPer100g: 0, fatPer100g: 100, sugarPer100g: 0, carbsPer100g: 0 },
    ],
    steps: [
      "Rincez et égouttez les pois chiches et le thon.",
      "Ajoutez concombre en dés, tomates cerises coupées et l'œuf dur en quartiers.",
      "Assaisonnez avec moutarde, citron, huile d'olive et persil.",
    ],
  },
  {
    id: "r-tofu-rice-broccoli",
    title: "Tofu grillé, riz complet & brocoli sésame",
    category: "plat",
    defaultMeal: "dinner",
    prepMinutes: 20,
    summary: "Option végétarienne croquante et équilibrée pour varier des viandes et poissons.",
    fastingTip: "Associez-la à une collation skyr ou whey pour garder un total quotidien très élevé.",
    ingredients: [
      { name: "Tofu ferme", grams: 200, caloriesPer100g: 144, proteinPer100g: 17.3, fatPer100g: 8.7, sugarPer100g: 0.6, carbsPer100g: 2.8 },
      { name: "Riz complet (cuit)", grams: 140, caloriesPer100g: 112, proteinPer100g: 2.6, fatPer100g: 0.9, sugarPer100g: 0.4, carbsPer100g: 23.5 },
      { name: "Brocoli (vapeur)", grams: 180, caloriesPer100g: 35, proteinPer100g: 2.4, fatPer100g: 0.4, sugarPer100g: 1.4, carbsPer100g: 7.2 },
    ],
    steps: [
      "Coupez le tofu ferme en cubes et dorez-les 8 min à la poêle avec gingembre et ail.",
      "Ajoutez une cuillère de sauce soja réduite en sel en fin de cuisson.",
      "Servez avec le riz complet chaud et le brocoli vapeur.",
    ],
  },
  {
    id: "r-chicken-curry-cauliflower",
    title: "Poulet au curry léger, chou-fleur rôti & épinards",
    category: "plat",
    defaultMeal: "dinner",
    prepMinutes: 20,
    summary: "Réconfortant, épicé et ultra-calé : 69 g de protéines pour ~430 kcal.",
    fastingTip: "Les épices (curry, curcuma, gingembre) rehaussent le plat sans ajouter de calories.",
    ingredients: [
      { name: "Blanc de poulet (cuit)", grams: 220, caloriesPer100g: 165, proteinPer100g: 31, fatPer100g: 3.6, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Yaourt grec (0 % MG)", grams: 80, caloriesPer100g: 59, proteinPer100g: 10.2, fatPer100g: 0.4, sugarPer100g: 3.2, carbsPer100g: 3.6 },
      { name: "Chou-fleur (cuit)", grams: 220, caloriesPer100g: 23, proteinPer100g: 1.8, fatPer100g: 0.5, sugarPer100g: 2.1, carbsPer100g: 4.1 },
      { name: "Épinards (frais)", grams: 80, caloriesPer100g: 23, proteinPer100g: 2.9, fatPer100g: 0.4, sugarPer100g: 0.4, carbsPer100g: 3.6 },
    ],
    steps: [
      "Dorez les morceaux de poulet avec 1 c. à café de curry doux et un peu de gingembre.",
      "Ajoutez le chou-fleur et les épinards, couvrez 5 minutes.",
      "Hors du feu, liez avec le yaourt grec 0 % pour une sauce onctueuse légère.",
    ],
  },
  ...EXTRA_PLATS_RECIPES,

  // === COLLATIONS HYPERPROTÉINÉES ===
  {
    id: "r-whey-almonds-apple",
    title: "Shaker whey isolat, amandes & pomme",
    category: "collation",
    defaultMeal: "snacks",
    prepMinutes: 2,
    summary: "La collation anti-fringale de 16h : 31 g de protéines, croquant et ultra-pratique.",
    fastingTip: "Complète facilement le quota de protéines entre les deux repas principaux.",
    ingredients: [
      { name: "Protéine whey isolat", grams: 30, caloriesPer100g: 370, proteinPer100g: 86, fatPer100g: 1.5, sugarPer100g: 2, carbsPer100g: 3 },
      { name: "Amandes (crues)", grams: 20, caloriesPer100g: 579, proteinPer100g: 21.2, fatPer100g: 49.9, sugarPer100g: 4.4, carbsPer100g: 21.6 },
      { name: "Pomme", grams: 130, caloriesPer100g: 52, proteinPer100g: 0.3, fatPer100g: 0.2, sugarPer100g: 10.4, carbsPer100g: 13.8 },
    ],
    steps: [
      "Mélangez la whey isolat avec 250 ml d'eau bien fraîche dans un shaker.",
      "Accompagnez d'une poignée pesée d'amandes crues et d'une pomme en quartiers.",
    ],
  },
  {
    id: "r-skyr-strawberries-chia",
    title: "Bol skyr, fraises & graines de chia",
    category: "collation",
    defaultMeal: "snacks",
    prepMinutes: 3,
    summary: "Gourmand, léger et riche en fibres pour moins de 260 kcal.",
    fastingTip: "Les graines de chia gonflent dans l'estomac et prolongent la satiété.",
    ingredients: [
      { name: "Skyr nature (0 % MG)", grams: 220, caloriesPer100g: 63, proteinPer100g: 11, fatPer100g: 0.2, sugarPer100g: 3.9, carbsPer100g: 4 },
      { name: "Fraises", grams: 120, caloriesPer100g: 32, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 4.9, carbsPer100g: 7.7 },
      { name: "Graines de chia", grams: 15, caloriesPer100g: 486, proteinPer100g: 16.5, fatPer100g: 30.7, sugarPer100g: 0, carbsPer100g: 42.1 },
    ],
    steps: [
      "Versez le skyr dans un bol et incorporez les graines de chia.",
      "Ajoutez les fraises équeutées en tranches et dégustez frais.",
    ],
  },
  {
    id: "r-cottage-darkchoc",
    title: "Cottage cheese, noix & chocolat noir 85 %",
    category: "collation",
    defaultMeal: "snacks",
    prepMinutes: 2,
    summary: "La touche chocolatée compatible sèche : seulement 8 g de sucre total.",
    fastingTip: "Enlève l'envie de dessert le soir sans faire exploser les sucres.",
    ingredients: [
      { name: "Fromage blanc / cottage (allégé)", grams: 180, caloriesPer100g: 81, proteinPer100g: 11.1, fatPer100g: 2.3, sugarPer100g: 3.6, carbsPer100g: 3.8 },
      { name: "Chocolat noir (85 %)", grams: 15, caloriesPer100g: 598, proteinPer100g: 10.6, fatPer100g: 46, sugarPer100g: 14, carbsPer100g: 30 },
      { name: "Noix", grams: 12, caloriesPer100g: 654, proteinPer100g: 15.2, fatPer100g: 65.2, sugarPer100g: 2.6, carbsPer100g: 13.7 },
    ],
    steps: [
      "Placez le cottage cheese bien froid dans un bol.",
      "Concassez le carré de chocolat noir 85 % et les noix par-dessus.",
    ],
  },
  {
    id: "r-turkey-hummus-rolls",
    title: "Rouleaux de dinde, concombre & houmous",
    category: "collation",
    defaultMeal: "snacks",
    prepMinutes: 4,
    summary: "Collation salée ultra-propre : 32 g de protéines et moins de 2 g de sucre.",
    fastingTip: "Alternative salée idéale si vous ne voulez rien de sucré.",
    ingredients: [
      { name: "Blanc de dinde (rôti)", grams: 100, caloriesPer100g: 135, proteinPer100g: 29.9, fatPer100g: 1.5, sugarPer100g: 0, carbsPer100g: 0 },
      { name: "Houmous classique", grams: 35, caloriesPer100g: 166, proteinPer100g: 7.9, fatPer100g: 9.6, sugarPer100g: 0.3, carbsPer100g: 14.3 },
      { name: "Concombre", grams: 100, caloriesPer100g: 15, proteinPer100g: 0.7, fatPer100g: 0.1, sugarPer100g: 1.7, carbsPer100g: 3.6 },
    ],
    steps: [
      "Tartinez chaque tranche de dinde d'une fine couche de houmous.",
      "Placez un bâtonnet de concombre au centre, roulez serré et poivrez.",
    ],
  },
  {
    id: "r-mousse-greek-whey",
    title: "Mousse express yaourt grec, whey & myrtilles",
    category: "collation",
    defaultMeal: "snacks",
    prepMinutes: 3,
    summary: "Texture dessert bluffante et 46 g de protéines d'un seul coup.",
    fastingTip: "Une arme secrète pour boucler facilement son objectif de 165 g de protéines.",
    ingredients: [
      { name: "Yaourt grec (0 % MG)", grams: 200, caloriesPer100g: 59, proteinPer100g: 10.2, fatPer100g: 0.4, sugarPer100g: 3.2, carbsPer100g: 3.6 },
      { name: "Protéine whey isolat", grams: 30, caloriesPer100g: 370, proteinPer100g: 86, fatPer100g: 1.5, sugarPer100g: 2, carbsPer100g: 3 },
      { name: "Myrtilles", grams: 60, caloriesPer100g: 57, proteinPer100g: 0.7, fatPer100g: 0.3, sugarPer100g: 10, carbsPer100g: 14.5 },
    ],
    steps: [
      "Fouettez énergiquement le yaourt grec avec la whey (vanille, chocolat ou neutre) jusqu'à obtenir une mousse épaisse.",
      "Laissez reposer 5 minutes au frais si vous avez le temps et ajoutez les myrtilles.",
    ],
  },
  ...EXTRA_COLLATIONS_RECIPES,
];

export function computeRecipeTotals(ingredients: DietMealItem[]) {
  return ingredients.reduce(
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

export function computeRecipeWeight(ingredients: DietMealItem[]): number {
  return Math.round(
    ingredients.reduce((sum, item) => sum + (item.grams > 0 ? item.grams : 0), 0)
  );
}

export function computeRecipePer100g(ingredients: DietMealItem[]) {
  const totalGrams = computeRecipeWeight(ingredients);
  if (totalGrams <= 0) {
    return {
      totalGrams: 0,
      caloriesPer100g: 0,
      proteinPer100g: 0,
      fatPer100g: 0,
      sugarPer100g: 0,
      carbsPer100g: 0,
    };
  }
  const totals = computeRecipeTotals(ingredients);
  const factor = 100 / totalGrams;
  const round1 = (val: number) => Math.round(val * factor * 10) / 10;
  return {
    totalGrams,
    caloriesPer100g: Math.round(totals.calories * factor),
    proteinPer100g: round1(totals.protein),
    fatPer100g: round1(totals.fat),
    sugarPer100g: round1(totals.sugar),
    carbsPer100g: round1(totals.carbs),
  };
}

export function recipeToFoodItem(recipe: Recipe): FoodItem {
  const per100 = computeRecipePer100g(recipe.ingredients);
  return {
    id: `recipe-food-${recipe.id}`,
    name: recipe.title,
    brand: recipe.id.startsWith("custom-")
      ? "Recette personnelle"
      : "Recette Nutri-Ours",
    category: "Recettes",
    caloriesPer100g: per100.caloriesPer100g,
    proteinPer100g: per100.proteinPer100g,
    fatPer100g: per100.fatPer100g,
    sugarPer100g: per100.sugarPer100g,
    carbsPer100g: per100.carbsPer100g,
    servingGrams: Math.max(1, per100.totalGrams || 100),
    source: "local",
  };
}
