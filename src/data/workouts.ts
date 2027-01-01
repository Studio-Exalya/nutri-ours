import { WorkoutGoal, WorkoutLevel, WorkoutProgram } from "../types";

export interface WorkoutGoalMeta {
  id: WorkoutGoal;
  label: string;
  shortLabel: string;
  description: string;
  weeklyGuideline: string;
  keyTips: string[];
  sources: string[];
}

export const WORKOUT_GOAL_ORDER: WorkoutGoal[] = [
  "weight_loss",
  "muscle_gain",
  "maintenance",
  "light_activity",
];

export const WORKOUT_GOAL_META: Record<WorkoutGoal, WorkoutGoalMeta> = {
  weight_loss: {
    id: "weight_loss",
    label: "Perte de poids",
    shortLabel: "Perte",
    description:
      "Maximiser la dépense énergétique tout en préservant la masse musculaire grâce au duo cardio + renforcement.",
    weeklyGuideline:
      "150 à 250+ min/sem. d'activité modérée (souvent > 250 min pour stabiliser) + 2 à 3 séances de renforcement.",
    keyTips: [
      "Associez les circuits métaboliques au renforcement musculaire pour protéger la masse maigre en déficit calorique.",
      "Privilégiez des formats fractionnés (ex. 40 s d'effort / 20 s de repos) adaptés à votre niveau.",
      "Ajoutez de la marche quotidienne entre les séances pour augmenter le NEAT sans fatigue excessive.",
      "L'activité physique complète un léger déficit calorique et un apport protéique suffisant.",
    ],
    sources: ["OMS (WHO)", "ACSM", "NHS", "Healthline"],
  },
  muscle_gain: {
    id: "muscle_gain",
    label: "Prise de muscle",
    shortLabel: "Muscle",
    description:
      "Stimuler l'hypertrophie avec un volume hebdomadaire structuré, une tension mécanique progressive et une récupération suffisante.",
    weeklyGuideline:
      "Chaque groupe musculaire ≥ 2×/sem. avec au moins 10 séries hebdomadaires (10 à 20 pour intermédiaires/avancés).",
    keyTips: [
      "Travaillez majoritairement entre 6 et 12 répétitions, à 1 à 3 répétitions de l'échec technique (RIR 1–3).",
      "Prenez 90 s à 3 min de repos sur les exercices polyarticulaires afin de maintenir une bonne qualité d'effort.",
      "Appliquez la surcharge progressive : ajoutez graduellement une répétition, une série ou une légère charge.",
      "Assurez 7 à 9 h de sommeil et un apport protéique régulier pour optimiser la récupération.",
    ],
    sources: ["ACSM", "NSCA", "OMS (WHO)"],
  },
  maintenance: {
    id: "maintenance",
    label: "Maintien en forme",
    shortLabel: "Maintien",
    description:
      "Entretenir le cœur, la force fonctionnelle, la posture et la mobilité sur le long terme avec un rythme réaliste.",
    weeklyGuideline:
      "150 à 300 min/sem. d'endurance modérée (ou 75 à 150 min soutenue) + renforcement global ≥ 2 j/sem.",
    keyTips: [
      "Variez les qualités travaillées : endurance cardio, force polyarticulaire et gainage postural.",
      "Alternez jours actifs et jours de récupération pour installer une routine durable sans surmenage.",
      "Réduisez le temps assis continu en vous levant régulièrement au fil de la journée.",
    ],
    sources: ["OMS (WHO)", "ACSM", "Manger Bouger"],
  },
  light_activity: {
    id: "light_activity",
    label: "Activité légère",
    shortLabel: "Doux",
    description:
      "Reprendre en douceur, entretenir la souplesse articulaire et rompre la sédentarité sans impact.",
    weeklyGuideline:
      "15 à 30 min de mouvement doux par jour (fractionnable en blocs de 10 min) et pause active toutes les 2 h.",
    keyTips: [
      "Commencez toujours par des rotations articulaires lentes et amples sans jamais forcer sur une douleur.",
      "Pour la marche active, gardez une allure parlée où vous pouvez converser sans être essoufflé.",
      "Tenez chaque étirement statique 10 à 30 s en respirant calmement, sans à-coup.",
      "Chaque minute de mouvement compte : mieux vaut une séance courte régulière qu'aucune.",
    ],
    sources: ["Ameli", "Manger Bouger", "OMS (WHO)"],
  },
};

export const WORKOUT_LEVEL_LABELS: Record<WorkoutLevel, string> = {
  debutant: "Débutant",
  intermediaire: "Intermédiaire",
  avance: "Avancé",
};

export function isCustomWorkout(program: WorkoutProgram): boolean {
  return Boolean(program.isCustom || program.id.startsWith("custom-w-"));
}

/**
 * Validates an optional user-provided video URL, allowing only http(s) schemes.
 * Returns undefined for empty or invalid values.
 */
export function sanitizeSafeVideoUrl(raw?: string): string | undefined {
  const trimmed = (raw || "").trim();
  if (!trimmed) return undefined;
  const candidate =
    !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) &&
    /^(www\.)?(youtube\.com|youtu\.be|vimeo\.com|m\.youtube\.com)\//i.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return undefined;
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

export function isYouTubeUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.includes("youtube.com") || host.includes("youtu.be");
  } catch {
    return false;
  }
}

export const WORKOUT_PROGRAMS: WorkoutProgram[] = [
  // ================= PERTE DE POIDS =================
  {
    id: "w-wl-hiit-bodyweight",
    title: "Circuit HIIT & renforcement poids du corps",
    goal: "weight_loss",
    level: "intermediaire",
    equipment: "Aucun matériel (tapis recommandé)",
    durationMin: 25,
    frequencyPerWeek: 3,
    estimatedCalories: 240,
    summary:
      "Enchaînement intense en format 40 s d'effort / 20 s de récupération inspiré des circuits NHS et Healthline pour stimuler la dépense calorique et solliciter tout le corps.",
    warmup:
      "5 min : rotations épaules/hanches/chevilles, montées de genoux douces, squats lents sans charge et Jumping Jacks modérés.",
    cooldown:
      "5 min : marche lente sur place jusqu'au retour au calme respiratoire, puis étirements doux des quadriceps, ischio-jambiers et épaules (20 s chacun).",
    exercises: [
      {
        name: "Squats (classiques ou sautés)",
        sets: 4,
        reps: "40 s",
        restSeconds: 20,
        notes: "Gardez le dos droit et les talons ancrés ; version sans saut si besoin.",
        videoUrl: "https://www.youtube.com/watch?v=OMNnle4yTT8",
      },
      {
        name: "Pompes (genoux ou pieds)",
        sets: 4,
        reps: "40 s",
        restSeconds: 20,
        notes: "Alignement épaules-bassin-chevilles, descente contrôlée.",
        videoUrl: "https://www.youtube.com/watch?v=50Yr6Mm78u0",
      },
      {
        name: "Fentes alternées",
        sets: 4,
        reps: "40 s",
        restSeconds: 20,
        notes: "Alterner jambe gauche / droite, buste fier et genou arrière proche du sol.",
        videoUrl: "https://www.youtube.com/watch?v=3OdHfba5ZhE",
      },
      {
        name: "Mountain climbers",
        sets: 4,
        reps: "40 s",
        restSeconds: 20,
        notes: "Mains sous les épaules, ramenez les genoux rapidement sans cambrer le dos.",
        videoUrl: "https://www.youtube.com/watch?v=AjDba32wgdg",
      },
      {
        name: "Gainage dynamique (coude à main)",
        sets: 4,
        reps: "40 s",
        restSeconds: 60,
        notes: "Restez stable au niveau du bassin ; 1 min de repos complet à la fin de chaque tour.",
        videoUrl: "https://www.youtube.com/shorts/QXdvd3qfEA4",
      },
    ],
    sources: ["NHS", "Healthline", "OMS (WHO)"],
  },
  {
    id: "w-wl-fullbody-dumbbells",
    title: "Full-body métabolique haltères",
    goal: "weight_loss",
    level: "intermediaire",
    equipment: "Paire d'haltères modulables",
    durationMin: 40,
    frequencyPerWeek: 3,
    estimatedCalories: 310,
    summary:
      "Séance de renforcement polyarticulaire à cadence soutenue pour conserver votre masse musculaire tout en maintenant une fréquence cardiaque élevée.",
    warmup:
      "6 min : mobilité des épaules et des hanches, 2 × 10 squats poids du corps et 2 × 8 pompes inclinées.",
    cooldown:
      "5 min : respiration abdominale profonde allongée et étirements doux du dos, pectoraux et fessiers (25 s par côté).",
    exercises: [
      {
        name: "Goblet squat avec haltère",
        sets: 3,
        reps: "12",
        restSeconds: 45,
        notes: "Haltère maintenu contre la poitrine, amplitude complète et contrôlée.",
        videoUrl: "https://www.youtube.com/watch?v=-bY4vzgf-R8",
      },
      {
        name: "Rowing buste penché haltères",
        sets: 3,
        reps: "12",
        restSeconds: 45,
        notes: "Dos plat, tirez les coudes vers l'arrière en serrant les omoplates.",
        videoUrl: "https://www.youtube.com/watch?v=4FaJSimBogk",
      },
      {
        name: "Développé couché ou sol haltères",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        notes: "Poussez de façon symétrique sans claquer les haltères en haut.",
        videoUrl: "https://www.youtube.com/watch?v=HBXn_SAlPw0",
      },
      {
        name: "Soulevé de terre roumain haltères",
        sets: 3,
        reps: "12",
        restSeconds: 60,
        notes: "Charnière de hanche franche, haltères près des jambes.",
        videoUrl: "https://www.youtube.com/watch?v=Iy3J5_qzUdo",
      },
      {
        name: "Thrusters (squat + développé épaules)",
        sets: 3,
        reps: "10",
        restSeconds: 60,
        notes: "Enchaînez fluidement pour élever le cardio en fin de séance.",
        videoUrl: "https://www.youtube.com/watch?v=MxCuMRmhaS0",
      },
      {
        name: "Planche abdominale",
        sets: 3,
        reps: "45 s",
        restSeconds: 45,
        notes: "Contractez abdos et fessiers, nuque neutre.",
        videoUrl: "https://www.youtube.com/watch?v=pHrzdyFNB24",
      },
    ],
    sources: ["ACSM", "OMS (WHO)"],
  },
  {
    id: "w-wl-low-impact-cardio",
    title: "Brûle-calories sans impact",
    goal: "weight_loss",
    level: "debutant",
    equipment: "Aucun matériel",
    durationMin: 30,
    frequencyPerWeek: 4,
    estimatedCalories: 210,
    summary:
      "Circuit cardio-renfo accessible sans saut pour ménager les articulations, idéal en reprise ou en appartement tout en accumulant du volume actif.",
    warmup:
      "5 min : marche dynamique sur place, cercles de bras progressifs et inclinaisons douces du buste.",
    cooldown:
      "5 min : marche lente et étirements doux des mollets, ischios et fléchisseurs de hanche (20 s chacun).",
    exercises: [
      {
        name: "Step touch rapide avec bras",
        sets: 3,
        reps: "60 s",
        restSeconds: 20,
        notes: "Déplacez-vous latéralement d'un bon rythme en balançant les bras.",
        videoUrl: "https://www.youtube.com/watch?v=BHqqXuOb15o",
      },
      {
        name: "Squat chaise (demi-amplitude)",
        sets: 3,
        reps: "12-15",
        restSeconds: 30,
        notes: "Utilisez une chaise derrière vous pour sécuriser le mouvement.",
        videoUrl: "https://www.youtube.com/watch?v=bAiHLkX0iWo",
      },
      {
        name: "Montées de genoux rythmées (sans saut)",
        sets: 3,
        reps: "45 s",
        restSeconds: 20,
        notes: "Engagez le ventre et alternez rapidement à un rythme confortable.",
        videoUrl: "https://www.youtube.com/watch?v=gXW4c0eM8t0",
      },
      {
        name: "Pompes contre un mur ou table stable",
        sets: 3,
        reps: "10-12",
        restSeconds: 30,
        notes: "Inclinaison adaptée pour garder une exécution fluide.",
        videoUrl: "https://www.youtube.com/watch?v=50Yr6Mm78u0",
      },
      {
        name: "Jumping jacks sans saut (pas latéral)",
        sets: 3,
        reps: "45 s",
        restSeconds: 30,
        notes: "Sortez un pied à droite puis à gauche en levant les bras au-dessus de la tête.",
        videoUrl: "https://www.youtube.com/watch?v=kefNHIKaNkU",
      },
      {
        name: "Pont fessier au sol",
        sets: 3,
        reps: "15",
        restSeconds: 45,
        notes: "Maintenez 1 s en haut en serrant les fessiers.",
        videoUrl: "https://www.youtube.com/watch?v=X3bzL1zDTIY",
      },
    ],
    sources: ["NHS", "OMS (WHO)", "Ameli"],
  },

  // ================= PRISE DE MUSCLE =================
  {
    id: "w-mg-upper-a",
    title: "Haut du corps — Hypertrophie A",
    goal: "muscle_gain",
    level: "intermediaire",
    equipment: "Salle ou banc + barre/haltères",
    durationMin: 50,
    frequencyPerWeek: 4,
    estimatedCalories: 290,
    summary:
      "Séance Upper/Lower axée sur le développement des pectoraux, du dos, des épaules et des bras. Visez 1 à 3 reps en réserve (RIR 1–3) et notez vos charges.",
    warmup:
      "7 min : mobilité scapulaire, élastique ou rotations externes d'épaules, puis 2 séries légères progressives sur le premier exercice.",
    cooldown:
      "5 min : étirements doux des pectoraux, grand dorsal et trapèzes (25 s par côté).",
    exercises: [
      {
        name: "Développé couché (barre ou haltères)",
        sets: 4,
        reps: "6-10",
        restSeconds: 150,
        notes: "Omoplates serrées, trajectoire maîtrisée. Repos long pour la tension mécanique.",
        videoUrl: "https://www.youtube.com/watch?v=HBXn_SAlPw0",
      },
      {
        name: "Tirage vertical poitrine (ou tractions)",
        sets: 4,
        reps: "8-12",
        restSeconds: 120,
        notes: "Tirez les coudes vers le bas sans vous balancer excessivement.",
        videoUrl: "https://www.youtube.com/watch?v=qgkKyENeK7o",
      },
      {
        name: "Développé incliné haltères",
        sets: 3,
        reps: "8-12",
        restSeconds: 120,
        notes: "Banc incliné à 30° pour cibler le faisceau supérieur des pectoraux.",
        videoUrl: "https://www.youtube.com/watch?v=evKkCO7Sbfk",
      },
      {
        name: "Rowing horizontal assis ou haltère unilatéral",
        sets: 3,
        reps: "10-12",
        restSeconds: 90,
        notes: "Marquez une légère pause en contraction en fin de tirage.",
        videoUrl: "https://www.youtube.com/watch?v=6rMrnmN-wf0",
      },
      {
        name: "Élévations latérales haltères",
        sets: 3,
        reps: "12-15",
        restSeconds: 60,
        notes: "Coudes légèrement fléchis, montez à hauteur d'épaules sans élan.",
        videoUrl: "https://www.youtube.com/watch?v=7L8KCZMj6_g",
      },
      {
        name: "Curl biceps prise marteau",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        notes: "En superset possible avec les extensions triceps. Coudes fixes près du corps.",
        videoUrl: "https://www.youtube.com/watch?v=2CqCpby14HI",
      },
      {
        name: "Extensions triceps haltères",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        notes: "Contrôlez la flexion des coudes sans cambrer le bas du dos.",
        videoUrl: "https://www.youtube.com/watch?v=Reitru3_Srk",
      },
    ],
    sources: ["ACSM", "NSCA"],
  },
  {
    id: "w-mg-lower-a",
    title: "Bas du corps — Hypertrophie B",
    goal: "muscle_gain",
    level: "intermediaire",
    equipment: "Salle ou rack + haltères",
    durationMin: 50,
    frequencyPerWeek: 4,
    estimatedCalories: 330,
    summary:
      "Complément idéal de la séance Upper pour atteindre au moins 10 séries hebdomadaires par grand groupe musculaire (quadriceps, ischios, fessiers, mollets).",
    warmup:
      "8 min : vélo ou marche inclinée 3 min, mobilité hanches/chevilles, puis 2 séries légères d'échauffement au squat.",
    cooldown:
      "5 min : étirements lents des quadriceps, ischio-jambiers et fessiers (30 s chacun).",
    exercises: [
      {
        name: "Squat barre (ou presse à cuisses)",
        sets: 4,
        reps: "6-10",
        restSeconds: 180,
        notes: "Descente contrôlée, remontée dynamique en gardant la cage thoracique haute.",
        videoUrl: "https://www.youtube.com/watch?v=J_Zm4XvE__s",
      },
      {
        name: "Soulevé de terre roumain",
        sets: 3,
        reps: "8-12",
        restSeconds: 150,
        notes: "Étirez les ischios en poussant les hanches vers l'arrière, dos neutre.",
        videoUrl: "https://www.youtube.com/watch?v=hyBx3QViCw8",
      },
      {
        name: "Fentes bulgares (ou fentes marchées)",
        sets: 3,
        reps: "10 / jambe",
        restSeconds: 90,
        notes: "Excellente sollicitation unilatérale des quadriceps et fessiers.",
        videoUrl: "https://www.youtube.com/watch?v=eCJxHKDXBqk",
      },
      {
        name: "Leg curl allongé ou assis",
        sets: 3,
        reps: "10-15",
        restSeconds: 75,
        notes: "Contrôlez bien la phase de retour (excentrique).",
        videoUrl: "https://www.youtube.com/watch?v=jVyjWSIsv9s",
      },
      {
        name: "Extensions mollets debout",
        sets: 4,
        reps: "12-15",
        restSeconds: 60,
        notes: "Amplitude complète avec 1 s d'étirement en bas.",
        videoUrl: "https://www.youtube.com/watch?v=AwSRPiZdtbI",
      },
      {
        name: "Crunch câble ou relevé de genoux suspendu",
        sets: 3,
        reps: "12-15",
        restSeconds: 60,
        notes: "Enroulez réellement le bassin ou la colonne sans tirer sur la nuque.",
        videoUrl: "https://www.youtube.com/watch?v=VFINAHIeDUQ",
      },
    ],
    sources: ["ACSM", "NSCA"],
  },
  {
    id: "w-mg-home-dumbbells",
    title: "Prise de masse maison (haltères)",
    goal: "muscle_gain",
    level: "debutant",
    equipment: "Paire d'haltères (banc optionnel)",
    durationMin: 45,
    frequencyPerWeek: 3,
    estimatedCalories: 270,
    summary:
      "Programme full-body 3×/sem. pensé pour progresser à domicile sur l'ensemble du corps avec un matériel minimal et des bases techniques solides.",
    warmup:
      "6 min : rotations articulaires globales, 15 squats lents et 10 pompes faciles.",
    cooldown:
      "5 min : étirements statiques légers des cuisses, du dos et des bras (20 s par zone).",
    exercises: [
      {
        name: "Goblet squat haltère",
        sets: 3,
        reps: "10-12",
        restSeconds: 90,
        notes: "Essayez d'ajouter 1 rep ou +1 kg chaque semaine si la forme reste propre.",
        videoUrl: "https://www.youtube.com/watch?v=-bY4vzgf-R8",
      },
      {
        name: "Développé au sol haltères (floor press)",
        sets: 3,
        reps: "10-12",
        restSeconds: 90,
        notes: "Arrêtez brièvement les coudes au sol avant de repousser.",
        videoUrl: "https://www.youtube.com/watch?v=7xTGtJWnozw",
      },
      {
        name: "Rowing unilatéral avec appui",
        sets: 3,
        reps: "10-12 / bras",
        restSeconds: 75,
        notes: "Genou et main opposés en appui stable, tirez vers la hanche.",
        videoUrl: "https://www.youtube.com/watch?v=VLzDhlGdpS0",
      },
      {
        name: "Soulevé de terre roumain haltères",
        sets: 3,
        reps: "10-12",
        restSeconds: 90,
        notes: "Gardez les genoux souples et les haltères collés aux cuisses.",
        videoUrl: "https://www.youtube.com/watch?v=Iy3J5_qzUdo",
      },
      {
        name: "Développé épaules assis ou debout",
        sets: 3,
        reps: "10-12",
        restSeconds: 75,
        notes: "Gainez le ventre pour éviter de cambrer le bas du dos.",
        videoUrl: "https://www.youtube.com/watch?v=CE9KiCPFw0E",
      },
      {
        name: "Curl biceps marteau",
        sets: 3,
        reps: "12",
        restSeconds: 60,
        notes: "Coudes fixes le long du buste, phase de descente lente.",
        videoUrl: "https://www.youtube.com/watch?v=2CqCpby14HI",
      },
    ],
    sources: ["ACSM", "NSCA", "OMS (WHO)"],
  },

  // ================= MAINTIEN EN FORME =================
  {
    id: "w-mt-fullbody-balanced",
    title: "Full-body équilibre & tonicité",
    goal: "maintenance",
    level: "debutant",
    equipment: "Tapis + élastique ou haltères légers",
    durationMin: 35,
    frequencyPerWeek: 3,
    estimatedCalories: 230,
    summary:
      "Séance complète et accessible pour cocher les recommandations OMS de renforcement musculaire hebdomadaire (≥ 2 j/sem.) sans équipement complexe.",
    warmup:
      "5 min : mobilité douce cervicales, épaules, bassin et genoux + 1 min de marche dynamique.",
    cooldown:
      "5 min : étirements globaux calmes (chaîne postérieure, dos, ouverture de poitrine).",
    exercises: [
      {
        name: "Squats poids du corps",
        sets: 3,
        reps: "12-15",
        restSeconds: 60,
        notes: "Descente fluide jusqu'à ce que les cuisses soient proches de l'horizontale.",
        videoUrl: "https://www.youtube.com/watch?v=OMNnle4yTT8",
      },
      {
        name: "Pompes adaptées",
        sets: 3,
        reps: "8-12",
        restSeconds: 60,
        notes: "Pieds, genoux ou surélevées selon votre aisance du jour.",
        videoUrl: "https://www.youtube.com/watch?v=50Yr6Mm78u0",
      },
      {
        name: "Tirage élastique (ou rowing léger)",
        sets: 3,
        reps: "12-15",
        restSeconds: 60,
        notes: "Excellent pour ouvrir les épaules et compenser le travail assis.",
        videoUrl: "https://www.youtube.com/watch?v=BOjQqBl2jpM",
      },
      {
        name: "Fentes arrière alternées",
        sets: 3,
        reps: "10 / jambe",
        restSeconds: 60,
        notes: "Plus douces pour les genoux que les fentes avant.",
        videoUrl: "https://www.youtube.com/watch?v=nwXoQIidGO8",
      },
      {
        name: "Pont fessier unilatéral ou classique",
        sets: 3,
        reps: "12-15",
        restSeconds: 45,
        notes: "Protège le bas du dos en renforçant la chaîne postérieure.",
        videoUrl: "https://www.youtube.com/watch?v=X3bzL1zDTIY",
      },
      {
        name: "Bird-dog (extension bras-jambe opposés)",
        sets: 3,
        reps: "8 / côté",
        restSeconds: 45,
        notes: "Maintenez 2 s en extension horizontale, hanches bien parallèles au sol.",
        videoUrl: "https://www.youtube.com/watch?v=l2DXJoi0WYE",
      },
    ],
    sources: ["OMS (WHO)", "ACSM", "Manger Bouger"],
  },
  {
    id: "w-mt-cardio-strength-mix",
    title: "Cardio-renforcement hybride",
    goal: "maintenance",
    level: "intermediaire",
    equipment: "Espace dégagé + tapis (haltères optionnels)",
    durationMin: 40,
    frequencyPerWeek: 3,
    estimatedCalories: 300,
    summary:
      "Mélange d'endurance cardiovasculaire modérée à soutenue et de force fonctionnelle pour garder du souffle et de l'énergie au quotidien.",
    warmup:
      "6 min : footing léger sur place ou corde imaginaire, mobilité hanches/épaules.",
    cooldown:
      "5 min : marche lente et respiration profonde pour redescendre en fréquence cardiaque.",
    exercises: [
      {
        name: "Course légère / vélo / rameur modéré",
        sets: 1,
        reps: "12 min",
        restSeconds: 60,
        notes: "Allure soutenue mais régulière (zone 2–3, phrases courtes possibles).",
        videoUrl: "https://www.youtube.com/watch?v=CZxMeO5ak6U",
      },
      {
        name: "Squats + press léger (ou saut léger)",
        sets: 3,
        reps: "12",
        restSeconds: 45,
        notes: "Rythme dynamique mais technique impeccable.",
        videoUrl: "https://www.youtube.com/watch?v=N0dtRABhraY",
      },
      {
        name: "Pompes avec tap épaules",
        sets: 3,
        reps: "10",
        restSeconds: 45,
        notes: "Limitez la rotation du bassin quand vous touchez l'épaule.",
        videoUrl: "https://www.youtube.com/watch?v=oP02LweS8jk",
      },
      {
        name: "Fentes marchées",
        sets: 3,
        reps: "12 / jambe",
        restSeconds: 45,
        notes: "Maintenez un pas stable et dynamique.",
        videoUrl: "https://www.youtube.com/watch?v=L7iPmk1GThE",
      },
      {
        name: "Gainage latéral",
        sets: 2,
        reps: "35 s / côté",
        restSeconds: 45,
        notes: "Corps aligné des chevilles aux épaules.",
        videoUrl: "https://www.youtube.com/watch?v=hAWS7C17uJY",
      },
      {
        name: "Fractionné doux (30 s vite / 30 s lent)",
        sets: 6,
        reps: "30 s / 30 s",
        restSeconds: 0,
        notes: "Sur place (genoux hauts / jumping jacks) ou sur appareil cardio.",
        videoUrl: "https://www.youtube.com/watch?v=kefNHIKaNkU",
      },
    ],
    sources: ["OMS (WHO)", "ACSM"],
  },
  {
    id: "w-mt-core-posture",
    title: "Posture, dos & sangle abdominale",
    goal: "maintenance",
    level: "debutant",
    equipment: "Tapis de sol",
    durationMin: 25,
    frequencyPerWeek: 3,
    estimatedCalories: 140,
    summary:
      "Routine idéale pour les personnes travaillant assises : renforce le gainage profond, stabilise le dos et délie les épaules.",
    warmup:
      "4 min : mobilisations dos rond / dos creux (chat-vache) et rotations douces de la cage thoracique.",
    cooldown:
      "4 min : posture de l'enfant et étirements des trapèzes et fléchisseurs de hanche (25 s chacun).",
    exercises: [
      {
        name: "Dead bug (bras-jambe opposés au sol)",
        sets: 3,
        reps: "8 / côté",
        restSeconds: 45,
        notes: "Gardez les lombaires plaquées contre le tapis sur toute l'expiration.",
        videoUrl: "https://www.youtube.com/watch?v=gZtAwS79jJw",
      },
      {
        name: "Superman contrôlé (extension dos)",
        sets: 3,
        reps: "10",
        restSeconds: 45,
        notes: "Levez légèrement buste et jambes, regard vers le tapis, pause de 2 s.",
        videoUrl: "https://www.youtube.com/watch?v=1kNr9QzXzjg",
      },
      {
        name: "Planche sur les avant-bras",
        sets: 3,
        reps: "35-45 s",
        restSeconds: 45,
        notes: "Privilégiez la qualité de gainage plutôt que la durée.",
        videoUrl: "https://www.youtube.com/watch?v=pHrzdyFNB24",
      },
      {
        name: "Pont fessier avec maintien",
        sets: 3,
        reps: "12 (pause 2 s)",
        restSeconds: 45,
        notes: "Évitez de creuser le bas du dos en haut du mouvement.",
        videoUrl: "https://www.youtube.com/watch?v=X3bzL1zDTIY",
      },
      {
        name: "Y-T-W au sol (ouverture épaules)",
        sets: 2,
        reps: "8 par lettre",
        restSeconds: 45,
        notes: "Renforce les muscles posturaux du haut du dos.",
        videoUrl: "https://www.youtube.com/watch?v=G0nPXt_TgRg",
      },
    ],
    sources: ["OMS (WHO)", "Ameli", "Manger Bouger"],
  },

  // ================= ACTIVITÉ LÉGÈRE =================
  {
    id: "w-la-mobility-morning",
    title: "Réveil articulaire & mobilité douce",
    goal: "light_activity",
    level: "debutant",
    equipment: "Aucun matériel",
    durationMin: 15,
    frequencyPerWeek: 5,
    estimatedCalories: 65,
    summary:
      "Routine matinale ou pause bureau pour déverrouiller toutes les articulations en douceur et rompre les périodes prolongées de sédentarité.",
    warmup:
      "2 min : 5 respirations profondes debout en grandissant la colonne vertébrale.",
    cooldown:
      "2 min : relâchement des épaules et secouage doux des bras et des jambes.",
    exercises: [
      {
        name: "Cercles doux de la nuque et des épaules",
        sets: 2,
        reps: "8 dans chaque sens",
        restSeconds: 15,
        notes: "Amplitude confortable, mouvement très lent et sans à-coup.",
        videoUrl: "https://www.youtube.com/watch?v=1u69mx2cRSA",
      },
      {
        name: "Mobilisation des poignets et des coudes",
        sets: 2,
        reps: "10 rotations",
        restSeconds: 10,
        notes: "Parfait avant ou pendant une journée devant l'ordinateur.",
        videoUrl: "https://www.youtube.com/watch?v=JemyLvAxMVo",
      },
      {
        name: "Cercles de hanches et bascule du bassin",
        sets: 2,
        reps: "10 par sens",
        restSeconds: 15,
        notes: "Mains sur les hanches, gardez les genoux souples.",
        videoUrl: "https://www.youtube.com/watch?v=1u69mx2cRSA",
      },
      {
        name: "Flexions légères des genoux + talons-fesses lents",
        sets: 2,
        reps: "10 / côté",
        restSeconds: 15,
        notes: "Réveille la circulation des membres inférieurs en douceur.",
        videoUrl: "https://www.youtube.com/watch?v=JemyLvAxMVo",
      },
      {
        name: "Rotations de chevilles (pied au sol ou levé)",
        sets: 2,
        reps: "10 / cheville",
        restSeconds: 10,
        notes: "Aide à prévenir les raideurs avant la marche.",
        videoUrl: "https://www.youtube.com/watch?v=JemyLvAxMVo",
      },
    ],
    sources: ["Ameli", "Manger Bouger"],
  },
  {
    id: "w-la-active-walk",
    title: "Marche active progressive",
    goal: "light_activity",
    level: "debutant",
    equipment: "Chaussures confortables",
    durationMin: 30,
    frequencyPerWeek: 5,
    estimatedCalories: 160,
    summary:
      "Séance simple et efficace fondée sur les recommandations de Manger Bouger et d'Ameli : fractionnable en blocs de 10 min dans la journée si besoin.",
    warmup:
      "5 min : marche lente à allure naturelle pour réveiller progressivement les chevilles et le cœur.",
    cooldown:
      "5 min : ralentissement progressif puis étirements des mollets contre un mur (20 s par jambe).",
    exercises: [
      {
        name: "Marche allure modérée (« allure parlée »)",
        sets: 1,
        reps: "10 min",
        restSeconds: 0,
        notes: "Vous devez pouvoir parler confortablement sans être essoufflé.",
        videoUrl: "https://www.youtube.com/watch?v=RhDsmWD2hUk",
      },
      {
        name: "Accélération douce (pas actif + balancier des bras)",
        sets: 2,
        reps: "4 min",
        restSeconds: 60,
        notes: "Grandissez-vous, posez bien le talon puis déroulez jusqu'aux orteils.",
        videoUrl: "https://www.youtube.com/watch?v=CZxMeO5ak6U",
      },
      {
        name: "Retour en marche confortable",
        sets: 1,
        reps: "5 min",
        restSeconds: 0,
        notes: "Respirez calmement par le nez autant que possible.",
        videoUrl: "https://www.youtube.com/watch?v=RhDsmWD2hUk",
      },
    ],
    sources: ["Manger Bouger", "Ameli", "OMS (WHO)"],
  },
  {
    id: "w-la-stretch-recovery",
    title: "Étirements & récupération complète",
    goal: "light_activity",
    level: "debutant",
    equipment: "Tapis ou chaise stable",
    durationMin: 20,
    frequencyPerWeek: 4,
    estimatedCalories: 75,
    summary:
      "Séquence apaisante d'étirements lents (10 à 30 s sans à-coup) pour relâcher les tensions accumulées et améliorer la récupération après vos séances.",
    warmup:
      "2 min : respirations lentes (inspiration 4 s, expiration 6 s) en relâchant la mâchoire et les épaules.",
    cooldown:
      "2 min : pause immobile allongé ou assis, yeux fermés, écoute du rythme respiratoire.",
    exercises: [
      {
        name: "Étirement haut du corps (bras levés et doigts entrecroisés)",
        sets: 2,
        reps: "20-30 s",
        restSeconds: 15,
        notes: "Poussez doucement les paumes vers le ciel en expirant longuement.",
        videoUrl: "https://www.youtube.com/watch?v=p0UkXcFSRUE",
      },
      {
        name: "Étirement des épaules (bras croisé devant la poitrine)",
        sets: 2,
        reps: "20 s / côté",
        restSeconds: 10,
        notes: "Gardez l'épaule étirée bien basse, loin de l'oreille.",
        videoUrl: "https://www.youtube.com/watch?v=UJwjAGZY8yo",
      },
      {
        name: "Étirement des mollets contre un mur",
        sets: 2,
        reps: "25 s / jambe",
        restSeconds: 10,
        notes: "Jambe arrière tendue, talon bien plaqué au sol.",
        videoUrl: "https://www.youtube.com/watch?v=s2-zguesu1o",
      },
      {
        name: "Étirement des cuisses (assis ou debout avec appui)",
        sets: 2,
        reps: "25 s / jambe",
        restSeconds: 10,
        notes: "Ramenez le talon vers le fessier sans cambrer le bas du dos.",
        videoUrl: "https://www.youtube.com/watch?v=NKpre5q90wI",
      },
      {
        name: "Posture de l'enfant (relâchement lombaire)",
        sets: 2,
        reps: "30 s",
        restSeconds: 15,
        notes: "Laissez le front et les bras reposer confortablement sur le tapis.",
        videoUrl: "https://www.youtube.com/watch?v=W2hM6cqI6fs",
      },
    ],
    sources: ["Ameli", "Manger Bouger"],
  },
];
