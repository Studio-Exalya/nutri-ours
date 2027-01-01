import { DietMealItem } from "../types";

export interface NutritionBase {
  name: string;
  kcal: number;
  p: number;
  f: number;
  s: number;
  c: number;
}

export const ING: Record<string, NutritionBase> = {
  // Volailles & viandes maigres
  poulet: { name: "Blanc de poulet (cuit)", kcal: 165, p: 31, f: 3.6, s: 0, c: 0 },
  dinde: { name: "Blanc de dinde (rôti)", kcal: 135, p: 29.9, f: 1.5, s: 0, c: 0 },
  jambonDinde: { name: "Blanc de dinde en tranches", kcal: 112, p: 23, f: 1.8, s: 0.5, c: 1 },
  jambonBlanc: { name: "Jambon blanc dégraissé", kcal: 108, p: 21, f: 2.5, s: 0.5, c: 0.5 },
  bresaola: { name: "Bresaola (bœuf séché)", kcal: 151, p: 32, f: 2, s: 0, c: 0 },
  boeuf5: { name: "Bœuf haché maigre (5 % MG)", kcal: 137, p: 21.4, f: 5, s: 0, c: 0 },
  bavette: { name: "Bavette / steak maigre", kcal: 145, p: 24, f: 5.2, s: 0, c: 0 },
  veau: { name: "Escalope de veau", kcal: 122, p: 21.8, f: 3.5, s: 0, c: 0 },
  porcFilet: { name: "Filet mignon de porc", kcal: 143, p: 26, f: 3.5, s: 0, c: 0 },
  canardMaigre: { name: "Magret dégraissé (sans peau)", kcal: 140, p: 24, f: 4.5, s: 0, c: 0 },

  // Poissons & fruits de mer
  saumon: { name: "Filet de saumon", kcal: 208, p: 20.4, f: 13.4, s: 0, c: 0 },
  saumonFume: { name: "Saumon fumé", kcal: 175, p: 23, f: 9, s: 0, c: 0 },
  truite: { name: "Filet de truite", kcal: 148, p: 20.5, f: 6.6, s: 0, c: 0 },
  truiteFumee: { name: "Truite fumée", kcal: 155, p: 24, f: 6.2, s: 0, c: 0 },
  cabillaud: { name: "Filet de cabillaud", kcal: 105, p: 22.8, f: 0.9, s: 0, c: 0 },
  colin: { name: "Dos de colin / lieu", kcal: 92, p: 20.4, f: 0.9, s: 0, c: 0 },
  dorade: { name: "Filet de dorade", kcal: 118, p: 20.5, f: 3.8, s: 0, c: 0 },
  bar: { name: "Filet de bar", kcal: 124, p: 21, f: 4.2, s: 0, c: 0 },
  thonNaturel: { name: "Thon au naturel (égoutté)", kcal: 116, p: 25.5, f: 0.8, s: 0, c: 0 },
  thonSteak: { name: "Steak de thon frais", kcal: 144, p: 23.3, f: 4.9, s: 0, c: 0 },
  sardines: { name: "Sardines au naturel", kcal: 155, p: 22, f: 7.5, s: 0, c: 0 },
  maquereau: { name: "Filet de maquereau grillé", kcal: 205, p: 19, f: 14, s: 0, c: 0 },
  crevettes: { name: "Crevettes (cuites)", kcal: 99, p: 24, f: 0.3, s: 0, c: 0.2 },
  gambas: { name: "Gambas grillées", kcal: 105, p: 22.5, f: 1.2, s: 0, c: 0.5 },
  calamar: { name: "Calamars / encornets", kcal: 92, p: 15.6, f: 1.4, s: 0, c: 3.1 },
  moules: { name: "Moules cuites (chair)", kcal: 110, p: 18, f: 2.2, s: 0, c: 4 },
  stJacques: { name: "Noix de Saint-Jacques", kcal: 111, p: 20.5, f: 0.8, s: 0, c: 5.4 },

  // Œufs & végétal protéiné
  oeuf: { name: "Œuf entier", kcal: 155, p: 12.6, f: 10.6, s: 1.1, c: 1.1 },
  blancOeuf: { name: "Blancs d'œufs", kcal: 52, p: 10.9, f: 0.2, s: 0.7, c: 0.7 },
  tofu: { name: "Tofu ferme", kcal: 144, p: 17.3, f: 8.7, s: 0.6, c: 2.8 },
  tofuSoyeux: { name: "Tofu soyeux", kcal: 61, p: 6.5, f: 3, s: 0.8, c: 2 },
  tempeh: { name: "Tempeh", kcal: 192, p: 20.3, f: 10.8, s: 0.4, c: 7.6 },
  edamame: { name: "Edamame (écossés)", kcal: 121, p: 11.9, f: 5.2, s: 2.2, c: 8.9 },
  seitan: { name: "Seitan grillé", kcal: 142, p: 25, f: 1.8, s: 0.5, c: 6 },
  whey: { name: "Protéine whey isolat", kcal: 370, p: 86, f: 1.5, s: 2, c: 3 },
  caseine: { name: "Caséine micellaire", kcal: 365, p: 82, f: 1.5, s: 3, c: 4 },

  // Laitiers protéinés
  skyr: { name: "Skyr nature (0 % MG)", kcal: 63, p: 11, f: 0.2, s: 3.9, c: 4 },
  yaourtGrec: { name: "Yaourt grec (0 % MG)", kcal: 59, p: 10.2, f: 0.4, s: 3.2, c: 3.6 },
  fromageBlanc0: { name: "Fromage blanc (0 % MG)", kcal: 48, p: 8, f: 0.2, s: 3.5, c: 3.6 },
  cottage: { name: "Fromage blanc frais allégé", kcal: 81, p: 11.1, f: 2.3, s: 3.6, c: 3.8 },
  ricotta: { name: "Ricotta légère", kcal: 128, p: 11, f: 8, s: 2.8, c: 3.2 },
  feta: { name: "Feta", kcal: 264, p: 14.2, f: 21.3, s: 0.8, c: 4.1 },
  mozzaLight: { name: "Mozzarella allégée", kcal: 158, p: 20, f: 8.5, s: 0.8, c: 1 },
  parmesan: { name: "Parmesan râpé", kcal: 392, p: 35.8, f: 25.8, s: 0.9, c: 3.2 },
  chevreFrais: { name: "Fromage de chèvre frais léger", kcal: 150, p: 10, f: 11, s: 2, c: 2.5 },
  laitAmande: { name: "Boisson amande sans sucre", kcal: 15, p: 0.5, f: 1.2, s: 0, c: 0.2 },
  laitSkim: { name: "Lait demi-écrémé", kcal: 46, p: 3.4, f: 1.6, s: 4.8, c: 4.8 },

  // Légumineuses & féculents complets
  lentilles: { name: "Lentilles vertes (cuites)", kcal: 116, p: 9, f: 0.4, s: 1.8, c: 20.1 },
  lentillesCorail: { name: "Lentilles corail (cuites)", kcal: 118, p: 9.2, f: 0.5, s: 1.5, c: 20.5 },
  poisChiches: { name: "Pois chiches (cuits)", kcal: 164, p: 8.9, f: 2.6, s: 4.8, c: 27.4 },
  haricotsRouges: { name: "Haricots rouges (cuits)", kcal: 127, p: 8.7, f: 0.5, s: 0.3, c: 22.8 },
  haricotsNoirs: { name: "Haricots noirs (cuits)", kcal: 132, p: 8.9, f: 0.5, s: 0.3, c: 23.7 },
  houmous: { name: "Houmous classique", kcal: 166, p: 7.9, f: 9.6, s: 0.3, c: 14.3 },
  avoine: { name: "Flocons d'avoine (secs)", kcal: 379, p: 13.2, f: 6.5, s: 0.9, c: 67.7 },
  quinoa: { name: "Quinoa (cuit)", kcal: 120, p: 4.4, f: 1.9, s: 0.9, c: 21.3 },
  rizComplet: { name: "Riz complet (cuit)", kcal: 112, p: 2.6, f: 0.9, s: 0.4, c: 23.5 },
  sarrasin: { name: "Sarrasin (cuit)", kcal: 92, p: 3.4, f: 0.6, s: 0.9, c: 19.9 },
  boulgour: { name: "Boulgour (cuit)", kcal: 83, p: 3.1, f: 0.2, s: 0.1, c: 18.6 },
  patateDouce: { name: "Patate douce (cuite)", kcal: 90, p: 2, f: 0.1, s: 6.5, c: 20.7 },
  pommeDeTerre: { name: "Pomme de terre vapeur", kcal: 77, p: 2, f: 0.1, s: 0.8, c: 17.5 },
  painComplet: { name: "Pain complet", kcal: 247, p: 12.5, f: 3.4, s: 4.3, c: 41.3 },
  patesComplet: { name: "Pâtes complètes (cuites)", kcal: 124, p: 5.3, f: 0.5, s: 0.8, c: 26.5 },
  wrapComplet: { name: "Tortilla / wrap complet", kcal: 295, p: 8.5, f: 6, s: 3, c: 49 },
  galetteRiz: { name: "Galettes de sarrasin / maïs", kcal: 380, p: 8, f: 2.5, s: 1, c: 80 },

  // Légumes
  brocoli: { name: "Brocoli (vapeur)", kcal: 35, p: 2.4, f: 0.4, s: 1.4, c: 7.2 },
  epinards: { name: "Épinards (frais)", kcal: 23, p: 2.9, f: 0.4, s: 0.4, c: 3.6 },
  concombre: { name: "Concombre", kcal: 15, p: 0.7, f: 0.1, s: 1.7, c: 3.6 },
  tomatesCerises: { name: "Tomates cerises", kcal: 18, p: 0.9, f: 0.2, s: 2.6, c: 3.9 },
  tomateConcasse: { name: "Tomates concassées", kcal: 24, p: 1.1, f: 0.2, s: 3, c: 4.2 },
  courgette: { name: "Courgette", kcal: 17, p: 1.2, f: 0.3, s: 2.5, c: 3.1 },
  aubergine: { name: "Aubergine (grillée)", kcal: 33, p: 0.8, f: 0.2, s: 3.2, c: 8.1 },
  haricotsVerts: { name: "Haricots verts (vapeur)", kcal: 35, p: 1.9, f: 0.3, s: 3.6, c: 7.9 },
  poivron: { name: "Poivron rouge", kcal: 31, p: 1, f: 0.3, s: 4.2, c: 6 },
  chouFleur: { name: "Chou-fleur", kcal: 23, p: 1.8, f: 0.5, s: 2.1, c: 4.1 },
  asperges: { name: "Asperges vertes", kcal: 20, p: 2.2, f: 0.2, s: 1.9, c: 3.9 },
  champignons: { name: "Champignons de Paris", kcal: 22, p: 3.1, f: 0.3, s: 2, c: 3.3 },
  roquette: { name: "Roquette / salade verte", kcal: 25, p: 2.6, f: 0.7, s: 2, c: 3.7 },
  fenouil: { name: "Fenouil", kcal: 31, p: 1.2, f: 0.2, s: 3.9, c: 7.3 },
  carotte: { name: "Carotte", kcal: 41, p: 0.9, f: 0.2, s: 4.7, c: 9.6 },
  chouKale: { name: "Chou kale", kcal: 35, p: 2.9, f: 1.5, s: 1, c: 4.4 },
  radis: { name: "Radis croquants", kcal: 16, p: 0.7, f: 0.1, s: 1.9, c: 3.4 },
  celeri: { name: "Céleri branche", kcal: 16, p: 0.7, f: 0.2, s: 1.3, c: 3 },
  oignon: { name: "Oignon émincé", kcal: 40, p: 1.1, f: 0.1, s: 4.2, c: 9.3 },

  // Fruits faibles en sucre
  pomme: { name: "Pomme", kcal: 52, p: 0.3, f: 0.2, s: 10.4, c: 13.8 },
  poire: { name: "Poire", kcal: 57, p: 0.4, f: 0.1, s: 9.8, c: 15.2 },
  myrtilles: { name: "Myrtilles", kcal: 57, p: 0.7, f: 0.3, s: 10, c: 14.5 },
  framboises: { name: "Framboises", kcal: 52, p: 1.2, f: 0.7, s: 4.4, c: 11.9 },
  fraises: { name: "Fraises", kcal: 32, p: 0.7, f: 0.3, s: 4.9, c: 7.7 },
  kiwi: { name: "Kiwi", kcal: 61, p: 1.1, f: 0.5, s: 9, c: 14.7 },
  pamplemousse: { name: "Pamplemousse", kcal: 42, p: 0.8, f: 0.1, s: 6.9, c: 10.7 },
  orange: { name: "Orange", kcal: 47, p: 0.9, f: 0.1, s: 9.4, c: 11.8 },
  banane: { name: "Banane", kcal: 89, p: 1.1, f: 0.3, s: 12.2, c: 22.8 },

  // Bons lipides, oléagineux & extras
  avocat: { name: "Avocat", kcal: 160, p: 2, f: 14.7, s: 0.7, c: 8.5 },
  huileOlive: { name: "Huile d'olive vierge extra", kcal: 884, p: 0, f: 100, s: 0, c: 0 },
  amandes: { name: "Amandes (crues)", kcal: 579, p: 21.2, f: 49.9, s: 4.4, c: 21.6 },
  noix: { name: "Noix", kcal: 654, p: 15.2, f: 65.2, s: 2.6, c: 13.7 },
  noisettes: { name: "Noisettes", kcal: 628, p: 15, f: 60.8, s: 4.3, c: 16.7 },
  pistaches: { name: "Pistaches non salées", kcal: 562, p: 20.2, f: 45.3, s: 7.7, c: 27.2 },
  beurreCacahuete: { name: "Beurre de cacahuète naturel", kcal: 588, p: 25, f: 50, s: 6.2, c: 20 },
  beurreAmande: { name: "Purée d'amande complète", kcal: 614, p: 21, f: 55.5, s: 4.5, c: 18.8 },
  chia: { name: "Graines de chia", kcal: 486, p: 16.5, f: 30.7, s: 0, c: 42.1 },
  lin: { name: "Graines de lin moulues", kcal: 534, p: 18.3, f: 42.2, s: 1.6, c: 28.9 },
  courge: { name: "Graines de courge", kcal: 559, p: 30.2, f: 49.1, s: 1.4, c: 10.7 },
  cacao: { name: "Cacao pur sans sucre", kcal: 228, p: 19.6, f: 13.7, s: 1.8, c: 57.9 },
  chocolat85: { name: "Chocolat noir (85 %)", kcal: 598, p: 10.6, f: 46, s: 14, c: 30 },
  olives: { name: "Olives noires", kcal: 115, p: 0.8, f: 10.7, s: 0, c: 6.3 },
  pesto: { name: "Pesto vert (petite dose)", kcal: 410, p: 4.5, f: 40, s: 2, c: 6 },
};

export function ing(key: keyof typeof ING, grams: number): DietMealItem {
  const b = ING[key];
  return {
    name: b.name,
    grams,
    caloriesPer100g: b.kcal,
    proteinPer100g: b.p,
    fatPer100g: b.f,
    sugarPer100g: b.s,
    carbsPer100g: b.c,
  };
}
