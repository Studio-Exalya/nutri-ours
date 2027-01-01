import React, { useEffect, useMemo, useState } from "react";
import {
  addDays,
  format,
  isSameDay,
  parseISO,
  startOfDay,
  subDays,
} from "date-fns";
import { fr } from "date-fns/locale";
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
  Minus,
  Plus,
  Trash2,
  Timer,
  Coffee,
  Sun,
  Moon,
  Apple,
  ArrowRight,
  Footprints,
  Play,
  Square,
  Pencil,
  SlidersHorizontal,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowLeftRight,
  RotateCcw,
  X,
  Check,
  Eye,
  EyeOff,
  ChefHat,
  ChevronDown,
} from "lucide-react";
import {
  ActivityEntry,
  DailyTotals,
  DiaryLayout,
  DiaryPanelId,
  FastingState,
  LogEntry,
  LoggedRecipeGroup,
  MealType,
  UserObjectives,
  WeightEntry,
  WeightGoal,
} from "../types";
import { cn } from "../lib/utils";
import {
  ALL_DIARY_PANELS,
  DEFAULT_DIARY_LAYOUT,
  storageService,
  toDateKey,
} from "../services/storageService";
import { BearLogo, BearPawIcon } from "./BearLogo";

const PANEL_LABELS: Record<DiaryPanelId, string> = {
  energy: "Énergie & Macros",
  meals: "Repas du jour",
  goal: "Objectif 6 mois",
  fasting: "Jeûne intermittent",
  water: "Eau",
  activity: "Activité physique",
};

const COMPACT_PANELS = new Set<DiaryPanelId>(["goal", "fasting", "water", "activity"]);

interface DiaryViewProps {
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  logEntries: LogEntry[];
  activities: ActivityEntry[];
  waterMl: number;
  objectives: UserObjectives;
  fasting: FastingState;
  weightEntries: WeightEntry[];
  weightGoal: WeightGoal;
  streakDays: number;
  onOpenAddFood: (mealType: MealType) => void;
  onEditLogEntry: (entry: LogEntry) => void;
  onDeleteLogEntry: (id: string) => void;
  onEditRecipeGroup?: (group: LoggedRecipeGroup) => void;
  onDeleteRecipeGroup?: (recipeGroupId: string) => void;
  onAdjustWater: (deltaMl: number) => void;
  onAddActivity: (name: string, durationMin: number, caloriesBurned: number) => void;
  onDeleteActivity: (id: string) => void;
  onUpdateFasting: (next: FastingState) => void;
  onAddWeight: (weight: number, dateKey: string, note?: string) => void;
  onOpenObjectives: () => void;
  onNavigateTab: (tab: "diary" | "planner" | "diets" | "workouts" | "foods" | "shopping" | "weight") => void;
  layoutVersion?: number;
}

const MEAL_META: {
  id: MealType;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "breakfast", label: "Petit-déjeuner", hint: "Énergie du matin", icon: Coffee },
  { id: "lunch", label: "Déjeuner", hint: "Repas principal de midi", icon: Sun },
  { id: "dinner", label: "Dîner", hint: "Repas léger le soir", icon: Moon },
  { id: "snacks", label: "Collations", hint: "Entre les repas", icon: Apple },
];

const ACTIVITY_PRESETS = [
  { name: "Marche rapide", durationMin: 30, caloriesBurned: 165 },
  { name: "Course à pied", durationMin: 30, caloriesBurned: 340 },
  { name: "Musculation", durationMin: 45, caloriesBurned: 260 },
  { name: "Vélo", durationMin: 40, caloriesBurned: 300 },
];

export function DiaryView({
  selectedDateKey,
  onSelectDateKey,
  logEntries,
  activities,
  waterMl,
  objectives,
  fasting,
  weightEntries,
  weightGoal,
  streakDays,
  onOpenAddFood,
  onEditLogEntry,
  onDeleteLogEntry,
  onEditRecipeGroup,
  onDeleteRecipeGroup,
  onAdjustWater,
  onAddActivity,
  onDeleteActivity,
  onUpdateFasting,
  onAddWeight,
  onOpenObjectives,
  onNavigateTab,
  layoutVersion = 0,
}: DiaryViewProps) {
  const [now, setNow] = useState(Date.now());
  const [showActivityForm, setShowActivityForm] = useState(false);
  const [customActName, setCustomActName] = useState("");
  const [customActMin, setCustomActMin] = useState(30);
  const [customActKcal, setCustomActKcal] = useState(200);
  const [quickWeightInput, setQuickWeightInput] = useState("");

  const [layout, setLayout] = useState<DiaryLayout>(() =>
    storageService.getDiaryLayout()
  );
  useEffect(() => {
    if (layoutVersion > 0) {
      setLayout(storageService.getDiaryLayout());
    }
  }, [layoutVersion]);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [draggingId, setDraggingId] = useState<DiaryPanelId | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
  const [expandedRecipeGroups, setExpandedRecipeGroups] = useState<
    Record<string, boolean>
  >({});
  const [energyMealFilter, setEnergyMealFilter] = useState<"all" | MealType>("all");

  const toggleRecipeGroup = (groupId: string) => {
    setExpandedRecipeGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  const updateLayout = (next: DiaryLayout) => {
    setLayout(next);
    storageService.saveDiaryLayout(next);
  };

  const flatOrder = useMemo(
    () => [...layout.main, ...layout.side],
    [layout]
  );

  const hiddenPanels = useMemo(
    () => ALL_DIARY_PANELS.filter((id) => !flatOrder.includes(id)),
    [flatOrder]
  );

  const hiddenMealSet = useMemo(
    () => new Set<MealType>(layout.hiddenMeals || []),
    [layout.hiddenMeals]
  );

  const visibleMeals = useMemo(
    () => MEAL_META.filter((m) => !hiddenMealSet.has(m.id)),
    [hiddenMealSet]
  );

  const handleToggleMealVisibility = (mealId: MealType) => {
    const current = layout.hiddenMeals || [];
    const next = current.includes(mealId)
      ? current.filter((id) => id !== mealId)
      : [...current, mealId];
    updateLayout({ ...layout, hiddenMeals: next });
  };

  const handleMovePanelStep = (id: DiaryPanelId, direction: -1 | 1) => {
    const combined = [...layout.main, ...layout.side];
    const idx = combined.indexOf(id);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= combined.length) return;

    const mainLen = layout.main.length;
    const swapped = [...combined];
    [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
    updateLayout({
      ...layout,
      main: swapped.slice(0, mainLen),
      side: swapped.slice(mainLen),
    });
  };

  const handleToggleColumn = (id: DiaryPanelId) => {
    if (layout.main.includes(id)) {
      updateLayout({
        ...layout,
        main: layout.main.filter((p) => p !== id),
        side: [...layout.side, id],
      });
    } else if (layout.side.includes(id)) {
      updateLayout({
        ...layout,
        main: [...layout.main, id],
        side: layout.side.filter((p) => p !== id),
      });
    }
  };

  const handleHidePanel = (id: DiaryPanelId) => {
    updateLayout({
      ...layout,
      main: layout.main.filter((p) => p !== id),
      side: layout.side.filter((p) => p !== id),
    });
  };

  const handleRestorePanel = (id: DiaryPanelId) => {
    if (COMPACT_PANELS.has(id)) {
      updateLayout({ ...layout, side: [...layout.side, id] });
    } else {
      updateLayout({ ...layout, main: [...layout.main, id] });
    }
  };

  const handleResetLayout = () => {
    updateLayout({
      main: [...DEFAULT_DIARY_LAYOUT.main],
      side: [...DEFAULT_DIARY_LAYOUT.side],
      hiddenMeals: [],
    });
  };

  const handleDropOnPanel = (
    targetId: DiaryPanelId,
    targetCol: "main" | "side"
  ) => {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null);
      setDragOverTarget(null);
      return;
    }
    const nextMain = layout.main.filter((p) => p !== draggingId);
    const nextSide = layout.side.filter((p) => p !== draggingId);
    const dest = targetCol === "main" ? nextMain : nextSide;
    const targetIdx = dest.indexOf(targetId);
    if (targetIdx >= 0) {
      dest.splice(targetIdx, 0, draggingId);
    } else {
      dest.push(draggingId);
    }
    updateLayout({ ...layout, main: nextMain, side: nextSide });
    setDraggingId(null);
    setDragOverTarget(null);
  };

  const handleDropOnColumnEnd = (targetCol: "main" | "side") => {
    if (!draggingId) return;
    const nextMain = layout.main.filter((p) => p !== draggingId);
    const nextSide = layout.side.filter((p) => p !== draggingId);
    if (targetCol === "main") nextMain.push(draggingId);
    else nextSide.push(draggingId);
    updateLayout({ ...layout, main: nextMain, side: nextSide });
    setDraggingId(null);
    setDragOverTarget(null);
  };

  useEffect(() => {
    if (!fasting.isFasting) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [fasting.isFasting]);

  const selectedDate = useMemo(() => parseISO(selectedDateKey), [selectedDateKey]);
  const today = useMemo(() => startOfDay(new Date()), []);
  const isToday = isSameDay(selectedDate, today);

  const weekDays = useMemo(() => {
    const start = subDays(selectedDate, 3);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selectedDate]);

  const dayLogs = useMemo(
    () => logEntries.filter((e) => e.dateKey === selectedDateKey),
    [logEntries, selectedDateKey]
  );

  const dayActivities = useMemo(
    () => activities.filter((a) => a.dateKey === selectedDateKey),
    [activities, selectedDateKey]
  );

  const burnedKcal = useMemo(
    () => dayActivities.reduce((sum, a) => sum + a.caloriesBurned, 0),
    [dayActivities]
  );

  const totals = useMemo<DailyTotals>(
    () =>
      dayLogs.reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          protein: acc.protein + e.protein,
          fat: acc.fat + e.fat,
          sugar: acc.sugar + e.sugar,
          carbs: acc.carbs + e.carbs,
        }),
        { calories: 0, protein: 0, fat: 0, sugar: 0, carbs: 0 }
      ),
    [dayLogs]
  );

  const effectiveEnergyFilter: "all" | MealType =
    energyMealFilter !== "all" && hiddenMealSet.has(energyMealFilter)
      ? "all"
      : energyMealFilter;
  const isMealFiltered = effectiveEnergyFilter !== "all";

  const displayedTotals = useMemo<DailyTotals>(() => {
    if (!isMealFiltered) return totals;
    return dayLogs
      .filter((e) => e.mealType === effectiveEnergyFilter)
      .reduce(
        (acc, e) => ({
          calories: acc.calories + e.calories,
          protein: acc.protein + e.protein,
          fat: acc.fat + e.fat,
          sugar: acc.sugar + e.sugar,
          carbs: acc.carbs + e.carbs,
        }),
        { calories: 0, protein: 0, fat: 0, sugar: 0, carbs: 0 }
      );
  }, [dayLogs, effectiveEnergyFilter, isMealFiltered, totals]);

  const adjustedGoal = objectives.calories + burnedKcal;
  const remainingKcal = Math.round(adjustedGoal - totals.calories);
  const eatenPct = Math.min(100, Math.round((totals.calories / Math.max(1, adjustedGoal)) * 100));
  const mealGoalPct = Math.min(
    100,
    Math.round((displayedTotals.calories / Math.max(1, adjustedGoal)) * 100)
  );
  const mealShareOfDayPct =
    totals.calories > 0
      ? Math.round((displayedTotals.calories / totals.calories) * 100)
      : 0;
  const isOverCalories = remainingKcal < 0;

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const ringPct = isMealFiltered ? mealGoalPct : eatenPct;
  const strokeDashoffset = circumference * (1 - ringPct / 100);

  const latestWeight = useMemo(() => {
    const sorted = [...weightEntries].sort((a, b) => b.timestamp - a.timestamp);
    return sorted[0]?.weight ?? weightGoal.startWeight;
  }, [weightEntries, weightGoal.startWeight]);

  const selectedDayWeight = useMemo(() => {
    const forDay = weightEntries
      .filter((w) => w.dateKey === selectedDateKey)
      .sort((a, b) => b.timestamp - a.timestamp);
    return forDay[0]?.weight ?? null;
  }, [weightEntries, selectedDateKey]);

  useEffect(() => {
    const base = selectedDayWeight ?? latestWeight;
    setQuickWeightInput(base.toFixed(1));
  }, [selectedDateKey, selectedDayWeight, latestWeight]);

  const parseQuickWeight = (): number | null => {
    const parsed = Number(quickWeightInput.trim().replace(",", "."));
    if (!Number.isFinite(parsed) || parsed < 25 || parsed > 350) return null;
    return Math.round(parsed * 10) / 10;
  };

  const handleAdjustQuickWeight = (delta: number) => {
    const current = parseQuickWeight() ?? selectedDayWeight ?? latestWeight;
    const next = Math.max(25, Math.min(350, Math.round((current + delta) * 10) / 10));
    setQuickWeightInput(next.toFixed(1));
  };

  const handleQuickWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseQuickWeight();
    if (parsed === null) return;
    onAddWeight(parsed, selectedDateKey);
  };

  const totalToLose = Math.max(0.1, weightGoal.startWeight - weightGoal.targetWeight);
  const lostSoFar = weightGoal.startWeight - latestWeight;
  const journeyPct = Math.max(0, Math.min(100, Math.round((lostSoFar / totalToLose) * 100)));

  const targetMs = fasting.protocolHours * 3600 * 1000;
  const elapsedMs = fasting.isFasting && fasting.startTime ? Math.max(0, now - fasting.startTime) : 0;
  const fastingPct = fasting.isFasting ? Math.min(100, (elapsedMs / targetMs) * 100) : 0;
  const fastingLeftMs = Math.max(0, targetMs - elapsedMs);
  const fastComplete = fasting.isFasting && elapsedMs >= targetMs;

  const formatDuration = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const handleToggleFast = () => {
    if (fasting.isFasting) {
      const completed = elapsedMs >= targetMs ? fasting.completedCount + 1 : fasting.completedCount;
      onUpdateFasting({
        ...fasting,
        isFasting: false,
        startTime: null,
        completedCount: completed,
      });
    } else {
      onUpdateFasting({
        ...fasting,
        isFasting: true,
        startTime: Date.now(),
      });
    }
  };

  const handleCustomActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customActName.trim() || customActKcal <= 0) return;
    onAddActivity(customActName.trim(), Math.max(1, customActMin), Math.round(customActKcal));
    setCustomActName("");
    setCustomActMin(30);
    setCustomActKcal(200);
    setShowActivityForm(false);
  };

  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, objectives.waterMl)) * 100));
  const formattedDateHeading = format(selectedDate, "EEEE d MMMM yyyy", { locale: fr });
  const capitalizedDate =
    formattedDateHeading.charAt(0).toUpperCase() + formattedDateHeading.slice(1);

  return (
    <div className="space-y-6">
      {/* Barre de date */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-ink-subtle tabular-nums inline-flex items-center gap-1.5 flex-wrap">
            <span>{capitalizedDate}</span>
            {streakDays > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-accent">
                  <BearPawIcon className="w-3.5 h-3.5" />
                  Série de {streakDays} {streakDays > 1 ? "jours" : "jour"}
                </span>
              </>
            )}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            {isToday
              ? "Journal du jour"
              : `Journal du ${format(selectedDate, "d MMM", { locale: fr })}`}
          </h1>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
          {!isToday && (
            <button
              onClick={() => onSelectDateKey(toDateKey(today))}
              className="px-3 py-2.5 sm:py-2 text-xs font-medium text-accent bg-accent-soft hover:bg-accent/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Aujourd'hui
            </button>
          )}
          <div className="flex-1 sm:flex-initial flex items-center justify-between sm:justify-start gap-1 bg-surface border border-line rounded-xl p-1">
            <button
              onClick={() => onSelectDateKey(toDateKey(subDays(selectedDate, 1)))}
              aria-label="Jour précédent"
              className="p-2.5 sm:p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-1 px-1">
              {weekDays.map((d) => {
                const key = toDateKey(d);
                const active = key === selectedDateKey;
                return (
                  <button
                    key={key}
                    onClick={() => onSelectDateKey(key)}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex flex-col items-center min-w-[42px] cursor-pointer",
                      active
                        ? "bg-accent text-white"
                        : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                    )}
                  >
                    <span className="text-[10px] opacity-80 capitalize">
                      {format(d, "EEE", { locale: fr }).replace(".", "")}
                    </span>
                    <span className="font-mono tabular-nums font-semibold mt-0.5">
                      {format(d, "d")}
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="sm:hidden px-3 text-xs font-medium text-ink tabular-nums">
              {format(selectedDate, "d MMM", { locale: fr })}
            </span>
            <button
              onClick={() => onSelectDateKey(toDateKey(addDays(selectedDate, 1)))}
              aria-label="Jour suivant"
              className="p-2.5 sm:p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => setIsCustomizing((v) => !v)}
            className={cn(
              "px-3 py-2.5 sm:py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border",
              isCustomizing
                ? "bg-accent text-white border-accent hover:bg-accent-hover"
                : "bg-surface text-ink-muted border-line hover:text-ink hover:border-line-strong"
            )}
          >
            {isCustomizing ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Terminé
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Personnaliser</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Barre de personnalisation des panneaux */}
      {isCustomizing && (
        <div className="bg-surface border border-accent/25 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Organiser le journal du jour
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Déplacez les panneaux avec les flèches ou par glisser-déposer, et
                masquez ceux dont vous n’avez pas besoin.
              </p>
            </div>
            <button
              onClick={handleResetLayout}
              className="px-3 py-2 rounded-lg bg-surface-subtle hover:bg-line text-xs font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Réinitialiser
            </button>
          </div>

          <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-ink-subtle mr-1">
              {hiddenPanels.length > 0
                ? "Panneaux masqués :"
                : "Tous les panneaux sont affichés."}
            </span>
            {hiddenPanels.map((id) => (
              <button
                key={id}
                onClick={() => handleRestorePanel(id)}
                className="px-3 py-1.5 rounded-lg bg-accent-soft hover:bg-accent text-accent hover:text-white text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {PANEL_LABELS[id]}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-line flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-ink-subtle mr-1">
              Repas affichés :
            </span>
            {MEAL_META.map((meal) => {
              const Icon = meal.icon;
              const isHidden = hiddenMealSet.has(meal.id);
              return (
                <button
                  key={meal.id}
                  type="button"
                  onClick={() => handleToggleMealVisibility(meal.id)}
                  aria-pressed={!isHidden}
                  className={cn(
                    "px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer min-h-[34px]",
                    isHidden
                      ? "bg-surface-subtle/70 border-dashed border-line-strong text-ink-subtle line-through"
                      : "bg-canvas border-line text-ink hover:border-line-strong"
                  )}
                >
                  {isHidden ? (
                    <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 shrink-0 text-ink-muted" />
                  )}
                  <span>{meal.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Espace principal personnalisable */}
      {(() => {
        const renderPanelContent = (id: DiaryPanelId) => {
          switch (id) {
            case "energy":
              return (
          <section className="bg-surface border border-line rounded-2xl p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-base font-semibold text-ink">Énergie & Macros</h2>
              <button
                onClick={onOpenObjectives}
                className="text-xs font-medium text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Modifier les objectifs
              </button>
            </div>

            <div className="flex items-center gap-1 p-1 bg-surface-subtle rounded-xl mb-6 overflow-x-auto">
              <button
                type="button"
                onClick={() => setEnergyMealFilter("all")}
                aria-pressed={effectiveEnergyFilter === "all"}
                className={cn(
                  "px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex-1",
                  effectiveEnergyFilter === "all"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                Journée
              </button>
              {visibleMeals.map((m) => {
                const active = effectiveEnergyFilter === m.id;
                const shortLabel =
                  m.id === "breakfast" ? "Petit-déj." : m.label;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setEnergyMealFilter(m.id)}
                    aria-pressed={active}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer flex-1",
                      active
                        ? "bg-surface text-ink shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 flex flex-col items-center">
                <div className="relative w-40 h-40">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="#E5DACB"
                      strokeWidth="12"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke={!isMealFiltered && isOverCalories ? "#B8324A" : "#7B4B2A"}
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span
                      className={cn(
                        "font-mono tabular-nums text-3xl font-semibold tracking-tight",
                        !isMealFiltered && isOverCalories ? "text-sugar" : "text-ink"
                      )}
                    >
                      {isMealFiltered
                        ? Math.round(displayedTotals.calories)
                        : Math.abs(remainingKcal)}
                    </span>
                    <span className="text-xs text-ink-muted mt-0.5">
                      {isMealFiltered
                        ? "kcal consommées"
                        : isOverCalories
                        ? "kcal en trop"
                        : "kcal restantes"}
                    </span>
                  </div>
                </div>

                {isMealFiltered ? (
                  <div className="grid grid-cols-3 gap-4 w-full max-w-[270px] mt-4 pt-4 border-t border-line text-center">
                    <div>
                      <p className="font-mono tabular-nums text-sm font-semibold text-ink">
                        {mealShareOfDayPct} %
                      </p>
                      <p className="text-[11px] text-ink-subtle">Du total</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-sm font-semibold text-accent">
                        {mealGoalPct} %
                      </p>
                      <p className="text-[11px] text-ink-subtle">De la cible</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-sm font-semibold text-ink">
                        {Math.round(objectives.calories)}
                      </p>
                      <p className="text-[11px] text-ink-subtle">Objectif / j</p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-4 w-full max-w-[270px] mt-4 pt-4 border-t border-line text-center">
                    <div>
                      <p className="font-mono tabular-nums text-sm font-semibold text-ink">
                        {Math.round(objectives.calories)}
                      </p>
                      <p className="text-[11px] text-ink-subtle">Objectif</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-sm font-semibold text-ink">
                        {Math.round(totals.calories)}
                      </p>
                      <p className="text-[11px] text-ink-subtle">Consommé</p>
                    </div>
                    <div>
                      <p className="font-mono tabular-nums text-sm font-semibold text-accent">
                        +{Math.round(burnedKcal)}
                      </p>
                      <p className="text-[11px] text-ink-subtle">Brûlé</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="md:col-span-7 space-y-4">
                <MacroMeter
                  label="Protéines"
                  current={displayedTotals.protein}
                  target={objectives.protein}
                  barColor="bg-protein"
                  textColor="text-protein"
                  note="objectif"
                />
                <MacroMeter
                  label="Lipides"
                  current={displayedTotals.fat}
                  target={objectives.fat}
                  barColor="bg-fat"
                  textColor="text-fat"
                  note="limite"
                />
                <MacroMeter
                  label="Sucres"
                  current={displayedTotals.sugar}
                  target={objectives.sugar}
                  barColor="bg-sugar"
                  textColor="text-sugar"
                  note="limite max"
                />
                <MacroMeter
                  label="Glucides"
                  current={displayedTotals.carbs}
                  target={objectives.carbs}
                  barColor="bg-carbs"
                  textColor="text-carbs"
                  note="budget"
                />
              </div>
            </div>
          </section>
              );
            case "meals": {
              const hiddenMealsWithLogs = MEAL_META.filter(
                (m) =>
                  hiddenMealSet.has(m.id) &&
                  dayLogs.some((e) => e.mealType === m.id)
              );
              return (
          /* Repas du jour (filtrables pour le jeûne intermittent) */
          <section className="bg-surface border border-line rounded-2xl overflow-hidden divide-y divide-line">
            {visibleMeals.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm font-medium text-ink">
                  Tous les repas sont masqués.
                </p>
                <p className="text-xs text-ink-subtle">
                  Réactivez un ou plusieurs repas depuis le mode Personnaliser.
                </p>
              </div>
            ) : (
              visibleMeals.map((meal) => {
                const Icon = meal.icon;
                const items = dayLogs.filter((e) => e.mealType === meal.id);
                const mealKcal = Math.round(items.reduce((s, i) => s + i.calories, 0));
                const mealProtein = Math.round(items.reduce((s, i) => s + i.protein, 0));
                const mealFat = Math.round(items.reduce((s, i) => s + i.fat, 0));
                const mealSugar = Math.round(items.reduce((s, i) => s + i.sugar, 0));

                return (
                  <div key={meal.id} className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-surface-subtle text-ink-muted flex items-center justify-center shrink-0">
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-ink">{meal.label}</h3>
                          <p className="text-xs text-ink-subtle tabular-nums truncate">
                            {items.length > 0
                              ? `${mealKcal} kcal · ${mealProtein}g prot. · ${mealFat}g lip. · ${mealSugar}g suc.`
                              : meal.hint}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isCustomizing && (
                          <button
                            type="button"
                            onClick={() => handleToggleMealVisibility(meal.id)}
                            aria-label={`Masquer ${meal.label}`}
                            title={`Masquer ${meal.label}`}
                            className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-ink-subtle hover:text-sugar bg-canvas hover:bg-sugar/10 border border-line rounded-lg transition-colors whitespace-nowrap cursor-pointer min-h-[38px]"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Masquer</span>
                          </button>
                        )}
                        <button
                          onClick={() => onOpenAddFood(meal.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Ajouter
                        </button>
                      </div>
                    </div>

                    {items.length > 0 && (() => {
                      type DisplayItem =
                        | { kind: "entry"; entry: LogEntry }
                        | { kind: "recipe"; group: LoggedRecipeGroup };

                      const displayItems: DisplayItem[] = [];
                      const groupMap = new Map<string, LoggedRecipeGroup>();

                      for (const entry of items) {
                        if (entry.recipeGroupId) {
                          const existing = groupMap.get(entry.recipeGroupId);
                          if (existing) {
                            existing.entries.push(entry);
                          } else {
                            const group: LoggedRecipeGroup = {
                              recipeGroupId: entry.recipeGroupId,
                              recipeId: entry.recipeId,
                              recipeName: entry.recipeName || "Recette",
                              mealType: entry.mealType,
                              dateKey: entry.dateKey,
                              entries: [entry],
                            };
                            groupMap.set(entry.recipeGroupId, group);
                            displayItems.push({ kind: "recipe", group });
                          }
                        } else {
                          displayItems.push({ kind: "entry", entry });
                        }
                      }

                      return (
                        <div className="mt-4 pt-3 border-t border-line/70 space-y-1.5">
                          {displayItems.map((item) => {
                            if (item.kind === "entry") {
                              const entry = item.entry;
                              return (
                                <div
                                  key={entry.id}
                                  className="flex items-center justify-between gap-3 py-2 px-2 -mx-2 rounded-lg hover:bg-surface-subtle/70 transition-colors"
                                >
                                  <button
                                    onClick={() => onEditLogEntry(entry)}
                                    className="text-left min-w-0 flex-1 cursor-pointer group"
                                  >
                                    <p className="text-sm font-medium text-ink group-hover:text-accent transition-colors truncate">
                                      {entry.foodName}
                                    </p>
                                    <p className="text-xs text-ink-subtle tabular-nums truncate">
                                      {entry.weightGrams} g · {Math.round(entry.protein * 10) / 10}g P ·{" "}
                                      {Math.round(entry.fat * 10) / 10}g L ·{" "}
                                      {Math.round(entry.sugar * 10) / 10}g S
                                    </p>
                                  </button>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="font-mono tabular-nums text-sm font-medium text-ink mr-1">
                                      {Math.round(entry.calories)}
                                    </span>
                                    <button
                                      onClick={() => onEditLogEntry(entry)}
                                      aria-label={`Modifier ${entry.foodName}`}
                                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-accent hover:bg-surface-subtle transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => onDeleteLogEntry(entry.id)}
                                      aria-label={`Supprimer ${entry.foodName}`}
                                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-sugar hover:bg-surface-subtle transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            }

                            const { group } = item;
                            const isExpanded = Boolean(
                              expandedRecipeGroups[group.recipeGroupId]
                            );
                            const gKcal = Math.round(
                              group.entries.reduce((s, e) => s + e.calories, 0)
                            );
                            const gProt =
                              Math.round(
                                group.entries.reduce((s, e) => s + e.protein, 0) * 10
                              ) / 10;
                            const gFat =
                              Math.round(
                                group.entries.reduce((s, e) => s + e.fat, 0) * 10
                              ) / 10;
                            const gSugar =
                              Math.round(
                                group.entries.reduce((s, e) => s + e.sugar, 0) * 10
                              ) / 10;

                            return (
                              <div
                                key={group.recipeGroupId}
                                className="rounded-xl border border-line bg-canvas/70 overflow-hidden"
                              >
                                <div className="flex items-center justify-between gap-2 py-2.5 pl-3 pr-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleRecipeGroup(group.recipeGroupId)
                                    }
                                    aria-expanded={isExpanded}
                                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                                  >
                                    <span className="w-7 h-7 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                                      <ChefHat className="w-3.5 h-3.5" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <p className="text-sm font-medium text-ink group-hover:text-accent transition-colors truncate">
                                          {group.recipeName}
                                        </p>
                                        {isExpanded ? (
                                          <ChevronDown className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                                        ) : (
                                          <ChevronRight className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                                        )}
                                      </div>
                                      <p className="text-xs text-ink-subtle tabular-nums truncate">
                                        {group.entries.length} ingrédient
                                        {group.entries.length > 1 ? "s" : ""} · {gProt}g P ·{" "}
                                        {gFat}g L · {gSugar}g S
                                      </p>
                                    </div>
                                  </button>

                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <span className="font-mono tabular-nums text-sm font-medium text-ink mr-1">
                                      {gKcal}
                                    </span>
                                    {onEditRecipeGroup && (
                                      <button
                                        type="button"
                                        onClick={() => onEditRecipeGroup(group)}
                                        aria-label={`Modifier la variante de ${group.recipeName}`}
                                        title="Modifier cette variante"
                                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-accent hover:bg-surface-subtle transition-colors cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    {onDeleteRecipeGroup && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onDeleteRecipeGroup(group.recipeGroupId)
                                        }
                                        aria-label={`Supprimer ${group.recipeName}`}
                                        title="Supprimer la recette du repas"
                                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-ink-subtle hover:text-sugar hover:bg-surface-subtle transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {isExpanded && (
                                  <div className="border-t border-line/70 bg-surface/60 px-3 py-1.5 divide-y divide-line/50">
                                    {group.entries.map((entry) => (
                                      <div
                                        key={entry.id}
                                        className="flex items-center justify-between gap-3 py-2 text-xs"
                                      >
                                        <div className="min-w-0">
                                          <p className="text-ink font-medium truncate">
                                            {entry.foodName}
                                          </p>
                                          <p className="text-[11px] text-ink-subtle tabular-nums truncate">
                                            {Math.round(entry.weightGrams)} g ·{" "}
                                            {Math.round(entry.protein * 10) / 10}g P ·{" "}
                                            {Math.round(entry.fat * 10) / 10}g L ·{" "}
                                            {Math.round(entry.sugar * 10) / 10}g S
                                          </p>
                                        </div>
                                        <span className="font-mono tabular-nums text-xs text-ink-muted shrink-0">
                                          {Math.round(entry.calories)}
                                        </span>
                                      </div>
                                    ))}
                                    {onEditRecipeGroup && (
                                      <div className="pt-2 pb-1 flex justify-end">
                                        <button
                                          type="button"
                                          onClick={() => onEditRecipeGroup(group)}
                                          className="text-[11px] font-medium text-accent hover:underline inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <Pencil className="w-3 h-3" />
                                          Modifier les ingrédients pour ce repas
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                );
              })
            )}

            {hiddenMealsWithLogs.length > 0 && (
              <div className="px-4 py-3 bg-surface-subtle/50 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  Des aliments sont enregistrés dans{" "}
                  {hiddenMealsWithLogs.map((m) => m.label).join(", ")} (masqué).
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {hiddenMealsWithLogs.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleToggleMealVisibility(m.id)}
                      className="px-2.5 py-1 rounded-lg bg-surface border border-line text-accent font-medium inline-flex items-center gap-1 hover:border-accent/50 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      Afficher {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
              );
            }
            case "goal":
              return (
          /* Objectif 6 mois */
          <section className="bg-surface border border-line rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-ink">Objectif 6 mois</h2>
              <button
                onClick={() => onNavigateTab("weight")}
                className="text-xs font-medium text-accent hover:text-accent-hover inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Parcours
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="font-mono text-2xl font-semibold text-ink">
                {latestWeight.toFixed(1)} kg
              </span>
              <span className="text-xs text-ink-muted">
                Cible {weightGoal.targetWeight.toFixed(1)} kg
              </span>
            </div>
            <div className="h-2 bg-surface-subtle rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-accent rounded-full transition-all duration-300"
                style={{ width: `${journeyPct}%` }}
              />
            </div>
            <p className="text-xs text-ink-subtle mt-2 tabular-nums">
              {lostSoFar >= 0
                ? `${lostSoFar.toFixed(1)} kg perdus · ${Math.max(0, latestWeight - weightGoal.targetWeight).toFixed(1)} kg restants`
                : `${Math.abs(lostSoFar).toFixed(1)} kg au-dessus du départ (${weightGoal.startWeight} kg)`}
            </p>

            <form
              onSubmit={handleQuickWeightSubmit}
              className="mt-4 pt-3.5 border-t border-line space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="diary-quick-weight"
                  className="text-xs font-medium text-ink-muted"
                >
                  {isToday ? "Pesée du jour" : `Pesée du ${format(selectedDate, "d MMM", { locale: fr })}`}
                </label>
                {selectedDayWeight !== null && (
                  <span className="font-mono tabular-nums text-[11px] text-protein">
                    Noté : {selectedDayWeight.toFixed(1)} kg
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAdjustQuickWeight(-0.1)}
                  aria-label="Retirer 0,1 kg"
                  className="w-9 h-9 rounded-lg bg-surface-subtle hover:bg-line text-ink inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="relative flex-1 min-w-0">
                  <input
                    id="diary-quick-weight"
                    type="text"
                    inputMode="decimal"
                    value={quickWeightInput}
                    onChange={(e) => setQuickWeightInput(e.target.value)}
                    placeholder="85.0"
                    className="w-full h-9 pl-3 pr-8 rounded-lg bg-canvas border border-line focus:border-accent focus:outline-none font-mono tabular-nums text-sm text-ink text-center"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-ink-subtle">
                    kg
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdjustQuickWeight(0.1)}
                  aria-label="Ajouter 0,1 kg"
                  className="w-9 h-9 rounded-lg bg-surface-subtle hover:bg-line text-ink inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="submit"
                  disabled={parseQuickWeight() === null}
                  className="h-9 px-3 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  OK
                </button>
              </div>
            </form>
          </section>
              );
            case "fasting":
              return (
          /* Jeûne intermittent */
          <section className="bg-surface border border-line rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-ink-muted" />
                <h2 className="text-sm font-semibold text-ink">Jeûne intermittent</h2>
              </div>
              <span className="font-mono text-xs text-ink-subtle tabular-nums">
                {fasting.protocolHours}:{24 - fasting.protocolHours}
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-surface-subtle rounded-lg mb-4">
              {[14, 16, 18, 20].map((hrs) => (
                <button
                  key={hrs}
                  disabled={fasting.isFasting}
                  onClick={() => onUpdateFasting({ ...fasting, protocolHours: hrs })}
                  className={cn(
                    "flex-1 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer disabled:opacity-50",
                    fasting.protocolHours === hrs
                      ? "bg-surface text-ink shadow-xs"
                      : "text-ink-muted hover:text-ink"
                  )}
                >
                  {hrs}:{24 - hrs}
                </button>
              ))}
            </div>

            <div className="text-center py-2">
              <p className="font-mono tabular-nums text-2xl font-semibold text-ink">
                {fasting.isFasting
                  ? fastComplete
                    ? formatDuration(elapsedMs)
                    : formatDuration(fastingLeftMs)
                  : `${fasting.protocolHours}:00:00`}
              </p>
              <p className="text-xs text-ink-subtle mt-1">
                {fasting.isFasting
                  ? fastComplete
                    ? "Objectif atteint — prêt à rompre le jeûne"
                    : `Écoulé ${formatDuration(elapsedMs)} · ${Math.round(fastingPct)} %`
                  : `${fasting.completedCount} ${fasting.completedCount > 1 ? "jeûnes terminés" : "jeûne terminé"}`}
              </p>
            </div>

            <div className="h-2 bg-surface-subtle rounded-full overflow-hidden my-4">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  fastComplete ? "bg-accent" : "bg-ink"
                )}
                style={{ width: `${fastingPct}%` }}
              />
            </div>

            <button
              onClick={handleToggleFast}
              className={cn(
                "w-full py-2.5 px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer",
                fasting.isFasting
                  ? "bg-surface-subtle text-ink hover:bg-line"
                  : "bg-accent text-white hover:bg-accent-hover"
              )}
            >
              {fasting.isFasting ? (
                <>
                  <Square className="w-3.5 h-3.5" />
                  Arrêter le jeûne
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Démarrer un jeûne de {fasting.protocolHours} h
                </>
              )}
            </button>
          </section>
              );
            case "water":
              return (
          /* Hydratation */
          <section className="bg-surface border border-line rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-water" />
                <h2 className="text-sm font-semibold text-ink">Eau</h2>
              </div>
              <span className="font-mono text-xs text-ink-subtle tabular-nums">{waterPct} %</span>
            </div>

            <p className="font-mono tabular-nums text-2xl font-semibold text-ink">
              {(waterMl / 1000).toFixed(2)}{" "}
              <span className="text-sm font-sans font-normal text-ink-subtle">
                / {(objectives.waterMl / 1000).toFixed(1)} L
              </span>
            </p>

            <div className="h-2 bg-surface-subtle rounded-full overflow-hidden my-3">
              <div
                className="h-full bg-water rounded-full transition-all duration-300"
                style={{ width: `${waterPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => onAdjustWater(-250)}
                disabled={waterMl <= 0}
                className="py-2 rounded-lg text-xs font-medium bg-surface-subtle text-ink-muted hover:text-ink hover:bg-line disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1 cursor-pointer tabular-nums"
              >
                <Minus className="w-3 h-3" />
                250 ml
              </button>
              <button
                onClick={() => onAdjustWater(250)}
                className="py-2 rounded-lg text-xs font-medium bg-accent-soft text-accent hover:bg-accent hover:text-white transition-colors inline-flex items-center justify-center gap-1 cursor-pointer tabular-nums"
              >
                <Plus className="w-3 h-3" />
                250 ml
              </button>
              <button
                onClick={() => onAdjustWater(500)}
                className="py-2 rounded-lg text-xs font-medium bg-surface-subtle text-ink hover:bg-line transition-colors inline-flex items-center justify-center gap-1 cursor-pointer tabular-nums"
              >
                <Plus className="w-3 h-3" />
                500 ml
              </button>
            </div>
          </section>
              );
            case "activity":
              return (
          /* Activité */
          <section className="bg-surface border border-line rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Footprints className="w-4 h-4 text-ink-muted" />
                <h2 className="text-sm font-semibold text-ink">Activité physique</h2>
              </div>
              <span className="font-mono text-xs text-accent tabular-nums">
                +{Math.round(burnedKcal)} kcal
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              {ACTIVITY_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() =>
                    onAddActivity(preset.name, preset.durationMin, preset.caloriesBurned)
                  }
                  className="text-left p-2.5 rounded-xl bg-surface-subtle hover:bg-line/80 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-medium text-ink truncate">{preset.name}</p>
                  <p className="text-[11px] text-ink-subtle tabular-nums mt-0.5">
                    {preset.durationMin} min · {preset.caloriesBurned} kcal
                  </p>
                </button>
              ))}
            </div>

            {showActivityForm ? (
              <form onSubmit={handleCustomActivitySubmit} className="space-y-2 pt-2 border-t border-line">
                <input
                  type="text"
                  placeholder="Nom de l'activité"
                  value={customActName}
                  onChange={(e) => setCustomActName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs bg-surface-subtle rounded-lg outline-none focus:ring-2 focus:ring-accent"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="1"
                    value={customActMin}
                    onChange={(e) => setCustomActMin(Number(e.target.value))}
                    placeholder="Minutes"
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-surface-subtle rounded-lg outline-none focus:ring-2 focus:ring-accent"
                  />
                  <input
                    type="number"
                    min="1"
                    value={customActKcal}
                    onChange={(e) => setCustomActKcal(Number(e.target.value))}
                    placeholder="kcal"
                    className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-surface-subtle rounded-lg outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowActivityForm(false)}
                    className="flex-1 py-2 text-xs font-medium text-ink-muted hover:text-ink bg-surface-subtle rounded-lg cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setShowActivityForm(true)}
                className="w-full py-2 text-xs font-medium text-accent hover:text-accent-hover transition-colors cursor-pointer"
              >
                + Ajouter une activité personnalisée
              </button>
            )}

            {dayActivities.length > 0 && (
              <div className="mt-3 pt-3 border-t border-line space-y-2">
                {dayActivities.map((act) => (
                  <div key={act.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">{act.name}</p>
                      <p className="text-ink-subtle tabular-nums">{act.durationMin} min</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-accent font-medium">
                        +{act.caloriesBurned}
                      </span>
                      <button
                        onClick={() => onDeleteActivity(act.id)}
                        aria-label={`Supprimer ${act.name}`}
                        className="p-1 text-ink-subtle hover:text-sugar cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
              );
          }
        };

        const renderWrappedPanel = (id: DiaryPanelId, col: "main" | "side") => {
          const flatIdx = flatOrder.indexOf(id);
          const isFirst = flatIdx === 0;
          const isLast = flatIdx === flatOrder.length - 1;
          const isDragged = draggingId === id;
          const isOver = dragOverTarget === id && draggingId !== id;

          if (!isCustomizing) {
            return <React.Fragment key={id}>{renderPanelContent(id)}</React.Fragment>;
          }

          return (
            <div
              key={id}
              draggable
              onDragStart={() => setDraggingId(id)}
              onDragEnd={() => {
                setDraggingId(null);
                setDragOverTarget(null);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverTarget !== id) setDragOverTarget(id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnPanel(id, col);
              }}
              className={cn(
                "rounded-2xl transition-all border",
                isDragged && "opacity-50",
                isOver
                  ? "border-accent ring-2 ring-accent/25"
                  : "border-dashed border-line-strong/80"
              )}
            >
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-surface-subtle/80 rounded-t-2xl border-b border-line">
                <div className="flex items-center gap-1.5 min-w-0 cursor-grab active:cursor-grabbing">
                  <GripVertical className="w-4 h-4 text-ink-subtle shrink-0" />
                  <span className="text-xs font-semibold text-ink truncate">
                    {PANEL_LABELS[id]}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMovePanelStep(id, -1)}
                    disabled={isFirst}
                    aria-label={`Monter ${PANEL_LABELS[id]}`}
                    className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-surface hover:bg-line text-ink-muted hover:text-ink disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMovePanelStep(id, 1)}
                    disabled={isLast}
                    aria-label={`Descendre ${PANEL_LABELS[id]}`}
                    className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-surface hover:bg-line text-ink-muted hover:text-ink disabled:opacity-35 inline-flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleColumn(id)}
                    aria-label={`Déplacer ${PANEL_LABELS[id]} vers l'autre colonne`}
                    title={
                      col === "main"
                        ? "Déplacer vers la colonne latérale"
                        : "Déplacer vers la colonne principale"
                    }
                    className="hidden lg:inline-flex w-7 h-7 rounded-lg bg-surface hover:bg-line text-ink-muted hover:text-ink items-center justify-center cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleHidePanel(id)}
                    aria-label={`Masquer ${PANEL_LABELS[id]}`}
                    title="Masquer ce panneau"
                    className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-surface hover:bg-sugar/10 text-ink-subtle hover:text-sugar inline-flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="p-2">{renderPanelContent(id)}</div>
            </div>
          );
        };

        if (flatOrder.length === 0 && !isCustomizing) {
          return (
            <div className="bg-surface border border-line rounded-2xl p-10 sm:p-12 text-center space-y-4 flex flex-col items-center">
              <BearLogo size="xl" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink">
                  Tous les panneaux du journal sont masqués.
                </p>
                <p className="text-xs text-ink-muted">
                  Réaffichez ceux dont vous avez besoin pour reprendre votre suivi.
                </p>
              </div>
              <button
                onClick={() => setIsCustomizing(true)}
                className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Ajouter des panneaux
              </button>
            </div>
          );
        }

        const showBothCols =
          isCustomizing || (layout.main.length > 0 && layout.side.length > 0);

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {(showBothCols || layout.main.length > 0) && (
              <div
                onDragOver={(e) => {
                  if (!isCustomizing) return;
                  e.preventDefault();
                  setDragOverTarget("col-main");
                }}
                onDrop={(e) => {
                  if (!isCustomizing) return;
                  e.preventDefault();
                  handleDropOnColumnEnd("main");
                }}
                className={cn(
                  "space-y-6 rounded-2xl transition-colors",
                  showBothCols ? "lg:col-span-8" : "lg:col-span-12",
                  isCustomizing && dragOverTarget === "col-main" && "ring-2 ring-accent/25"
                )}
              >
                {layout.main.map((id) => renderWrappedPanel(id, "main"))}
                {isCustomizing && layout.main.length === 0 && (
                  <div className="border-2 border-dashed border-line rounded-2xl p-8 text-center text-xs text-ink-subtle">
                    Colonne principale vide — déposez un panneau ici
                  </div>
                )}
              </div>
            )}

            {(showBothCols || layout.side.length > 0) && (
              <div
                onDragOver={(e) => {
                  if (!isCustomizing) return;
                  e.preventDefault();
                  setDragOverTarget("col-side");
                }}
                onDrop={(e) => {
                  if (!isCustomizing) return;
                  e.preventDefault();
                  handleDropOnColumnEnd("side");
                }}
                className={cn(
                  "space-y-6 rounded-2xl transition-colors",
                  showBothCols
                    ? "lg:col-span-4"
                    : "lg:col-span-12 grid grid-cols-1 md:grid-cols-2 lg:space-y-0 gap-6 items-start",
                  isCustomizing && dragOverTarget === "col-side" && "ring-2 ring-accent/25"
                )}
              >
                {layout.side.map((id) => renderWrappedPanel(id, "side"))}
                {isCustomizing && layout.side.length === 0 && (
                  <div className="border-2 border-dashed border-line rounded-2xl p-8 text-center text-xs text-ink-subtle">
                    Colonne latérale vide — déposez un panneau ici
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}

function MacroMeter({
  label,
  current,
  target,
  barColor,
  textColor,
  note,
}: {
  label: string;
  current: number;
  target: number;
  barColor: string;
  textColor: string;
  note: string;
}) {
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.round((current / safeTarget) * 100));
  const isOver = current > safeTarget && label !== "Protéines";
  const roundedCur = Math.round(current * 10) / 10;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-medium text-ink">{label}</span>
          <span className="text-xs text-ink-subtle">{note}</span>
        </div>
        <div className="font-mono tabular-nums text-xs">
          <span className={cn("font-semibold", isOver ? "text-sugar" : textColor)}>
            {roundedCur} g
          </span>
          <span className="text-ink-subtle"> / {target} g</span>
        </div>
      </div>
      <div className="h-2 bg-surface-subtle rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            isOver ? "bg-sugar" : barColor
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
