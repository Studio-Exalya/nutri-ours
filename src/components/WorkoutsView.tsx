import React, { useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  CalendarPlus,
  Clock,
  Dumbbell,
  ExternalLink,
  Flame,
  HeartPulse,
  Leaf,
  Pencil,
  PlayCircle,
  Plus,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import {
  WORKOUT_GOAL_META,
  WORKOUT_GOAL_ORDER,
  WORKOUT_LEVEL_LABELS,
  WORKOUT_PROGRAMS,
  isCustomWorkout,
  isYouTubeUrl,
  sanitizeSafeVideoUrl,
} from "../data/workouts";
import { WorkoutGoal, WorkoutLevel, WorkoutProgram } from "../types";
import { CreateWorkoutModal } from "./CreateWorkoutModal";
import { cn } from "../lib/utils";

interface WorkoutsViewProps {
  customWorkouts: WorkoutProgram[];
  onSaveCustomWorkout: (program: WorkoutProgram) => void;
  onDeleteCustomWorkout: (id: string) => void;
  onLogWorkout: (program: WorkoutProgram) => void;
}

const GOAL_ICONS: Record<
  WorkoutGoal,
  React.ComponentType<{ className?: string }>
> = {
  weight_loss: Flame,
  muscle_gain: Dumbbell,
  maintenance: HeartPulse,
  light_activity: Leaf,
};

type ScopeFilter = "all" | "custom";

function formatRest(seconds: number): string {
  if (seconds <= 0) return "—";
  if (seconds < 60) return `${seconds} s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m} min` : `${m}m${String(s).padStart(2, "0")}`;
}

export function WorkoutsView({
  customWorkouts,
  onSaveCustomWorkout,
  onDeleteCustomWorkout,
  onLogWorkout,
}: WorkoutsViewProps) {
  const [selectedGoal, setSelectedGoal] = useState<WorkoutGoal>("weight_loss");
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>("all");
  const [levelFilter, setLevelFilter] = useState<"all" | WorkoutLevel>("all");
  const [openWorkout, setOpenWorkout] = useState<WorkoutProgram | null>(null);
  const [isCreatorOpen, setIsCreatorOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutProgram | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = useState<WorkoutProgram | null>(
    null
  );

  const allWorkouts = useMemo(
    () => [...customWorkouts, ...WORKOUT_PROGRAMS],
    [customWorkouts]
  );

  const filteredWorkouts = useMemo(() => {
    return allWorkouts.filter((w) => {
      if (scopeFilter === "custom") {
        if (!isCustomWorkout(w)) return false;
      } else {
        if (w.goal !== selectedGoal) return false;
      }
      if (levelFilter !== "all" && w.level !== levelFilter) return false;
      return true;
    });
  }, [allWorkouts, scopeFilter, selectedGoal, levelFilter]);

  const activeGoalMeta = WORKOUT_GOAL_META[selectedGoal];
  const ActiveGoalIcon = GOAL_ICONS[selectedGoal];

  const handleOpenCreate = () => {
    setEditingWorkout(null);
    setIsCreatorOpen(true);
  };

  const handleOpenEdit = (program: WorkoutProgram) => {
    setOpenWorkout(null);
    setEditingWorkout(program);
    setIsCreatorOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    onDeleteCustomWorkout(confirmDelete.id);
    if (openWorkout?.id === confirmDelete.id) {
      setOpenWorkout(null);
    }
    setConfirmDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
            Exercices & Programmes
          </h1>
          <p className="text-sm text-ink-muted max-w-2xl">
            Des routines structurées selon votre objectif, fondées sur les
            recommandations de l&apos;OMS, l&apos;ACSM, la NSCA, le NHS, Ameli et
            Manger Bouger.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Créer un programme
        </button>
      </section>

      {/* Sélecteur d'objectif */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {WORKOUT_GOAL_ORDER.map((goalId) => {
          const meta = WORKOUT_GOAL_META[goalId];
          const Icon = GOAL_ICONS[goalId];
          const count = allWorkouts.filter((w) => w.goal === goalId).length;
          const isSelected = scopeFilter === "all" && selectedGoal === goalId;

          return (
            <button
              key={goalId}
              type="button"
              onClick={() => {
                setScopeFilter("all");
                setSelectedGoal(goalId);
              }}
              className={cn(
                "text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2",
                isSelected
                  ? "bg-accent-soft/70 border-accent shadow-sm"
                  : "bg-surface border-line hover:border-ink-subtle/40 hover:bg-surface-subtle/50"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                    isSelected
                      ? "bg-accent text-white"
                      : "bg-surface-subtle text-accent"
                  )}
                >
                  <Icon className="w-4.5 h-4.5" />
                </span>
                <span className="font-mono tabular-nums text-[11px] font-medium text-ink-subtle">
                  {count} prog.
                </span>
              </div>
              <div>
                <h2 className="font-display text-sm sm:text-base font-bold text-ink leading-tight">
                  {meta.label}
                </h2>
                <p className="text-[11px] text-ink-muted line-clamp-2 mt-0.5 leading-snug">
                  {meta.description}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Recommandations officielles */}
      {scopeFilter === "all" && (
        <section className="rounded-2xl border border-line bg-surface p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <ActiveGoalIcon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-ink">
                    Recommandation de référence — {activeGoalMeta.label}
                  </h3>
                </div>
                <p className="text-sm font-medium text-ink">
                  {activeGoalMeta.weeklyGuideline}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-subtle shrink-0">
              <BookOpen className="w-3.5 h-3.5 text-accent" />
              <span>{activeGoalMeta.sources.join(" · ")}</span>
            </div>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-3 border-t border-line">
            {activeGoalMeta.keyTips.map((tip, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs text-ink-muted leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-accent mt-1.5 shrink-0" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Barre de filtres */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-surface border border-line p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setScopeFilter("all")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              scopeFilter === "all"
                ? "bg-accent text-white"
                : "text-ink-muted hover:text-ink"
            )}
          >
            {activeGoalMeta.label}
          </button>
          <button
            type="button"
            onClick={() => setScopeFilter("custom")}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              scopeFilter === "custom"
                ? "bg-accent text-white"
                : "text-ink-muted hover:text-ink"
            )}
          >
            Mes programmes ({customWorkouts.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-subtle">Niveau :</span>
          <select
            value={levelFilter}
            onChange={(e) =>
              setLevelFilter(e.target.value as "all" | WorkoutLevel)
            }
            className="px-3 py-1.5 rounded-xl border border-line bg-surface text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
          >
            <option value="all">Tous niveaux</option>
            <option value="debutant">Débutant</option>
            <option value="intermediaire">Intermédiaire</option>
            <option value="avance">Avancé</option>
          </select>
        </div>
      </section>

      {/* Grille des programmes */}
      {filteredWorkouts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-surface-subtle text-accent flex items-center justify-center mx-auto">
            <Dumbbell className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-ink">
              {scopeFilter === "custom"
                ? "Aucun programme personnalisé pour le moment"
                : "Aucun programme pour ce filtre"}
            </h3>
            <p className="text-xs text-ink-muted max-w-sm mx-auto">
              {scopeFilter === "custom"
                ? "Composez votre propre séance avec vos exercices, séries, répétitions et temps de repos."
                : "Essayez un autre niveau ou créez un programme sur mesure."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Créer un programme
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkouts.map((program) => {
            const custom = isCustomWorkout(program);
            return (
              <article
                key={program.id}
                className="rounded-2xl border border-line bg-surface p-5 flex flex-col justify-between gap-4 hover:border-ink-subtle/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-ink-subtle">
                        <span>{WORKOUT_LEVEL_LABELS[program.level]}</span>
                        <span>·</span>
                        <span>{WORKOUT_GOAL_META[program.goal].shortLabel}</span>
                        {custom && (
                          <>
                            <span>·</span>
                            <span className="text-accent font-semibold">
                              Personnel
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-base font-bold text-ink leading-snug">
                        {program.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs text-ink-muted leading-relaxed line-clamp-3">
                    {program.summary}
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-line">
                    <div className="flex items-center gap-1.5 text-xs text-ink">
                      <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span className="font-mono tabular-nums font-medium">
                        {program.durationMin}m
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-ink">
                      <Repeat className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span className="font-mono tabular-nums font-medium">
                        {program.frequencyPerWeek}×/s
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-ink">
                      <Flame className="w-3.5 h-3.5 text-accent shrink-0" />
                      <span className="font-mono tabular-nums font-medium">
                        ~{program.estimatedCalories}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-ink-subtle flex items-center gap-1.5 min-w-0">
                    <span className="truncate">
                      {program.equipment} · {program.exercises.length} exercice
                      {program.exercises.length > 1 ? "s" : ""}
                    </span>
                    {(() => {
                      const videoCount = program.exercises.filter((ex) =>
                        Boolean(sanitizeSafeVideoUrl(ex.videoUrl))
                      ).length;
                      if (videoCount === 0) return null;
                      return (
                        <span className="inline-flex items-center gap-1 text-accent font-medium shrink-0">
                          <PlayCircle className="w-3 h-3" />
                          <span className="font-mono tabular-nums">{videoCount}</span>
                        </span>
                      );
                    })()}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setOpenWorkout(program)}
                    className="flex-1 px-3 py-2 rounded-xl border border-line hover:bg-surface-subtle text-xs font-medium text-ink transition-colors cursor-pointer"
                  >
                    Voir la séance
                  </button>
                  <button
                    type="button"
                    onClick={() => onLogWorkout(program)}
                    className="px-3 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Enregistrer
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Modal détail d'une séance */}
      {openWorkout && (
        <div
          className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setOpenWorkout(null)}
        >
          <div
            className="w-full sm:max-w-2xl max-h-[92dvh] bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-line flex items-start justify-between gap-3 shrink-0">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-ink-subtle">
                  <span>{WORKOUT_GOAL_META[openWorkout.goal].label}</span>
                  <span>·</span>
                  <span>{WORKOUT_LEVEL_LABELS[openWorkout.level]}</span>
                  {isCustomWorkout(openWorkout) && (
                    <>
                      <span>·</span>
                      <span className="text-accent font-semibold">Personnel</span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
                  {openWorkout.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpenWorkout(null)}
                aria-label="Fermer"
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              <p className="text-sm text-ink-muted leading-relaxed">
                {openWorkout.summary}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-canvas border border-line">
                  <span className="block text-[10px] text-ink-subtle">Durée</span>
                  <span className="font-mono tabular-nums text-sm font-bold text-ink">
                    {openWorkout.durationMin} min
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-canvas border border-line">
                  <span className="block text-[10px] text-ink-subtle">
                    Fréquence
                  </span>
                  <span className="font-mono tabular-nums text-sm font-bold text-ink">
                    {openWorkout.frequencyPerWeek}× / sem.
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-canvas border border-line">
                  <span className="block text-[10px] text-ink-subtle">
                    Dépense est.
                  </span>
                  <span className="font-mono tabular-nums text-sm font-bold text-ink">
                    ~{openWorkout.estimatedCalories} kcal
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-canvas border border-line">
                  <span className="block text-[10px] text-ink-subtle">
                    Matériel
                  </span>
                  <span className="text-xs font-semibold text-ink line-clamp-2 leading-tight mt-0.5">
                    {openWorkout.equipment}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-subtle/70 border border-line space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Activity className="w-3.5 h-3.5 text-accent" />
                  Échauffement
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {openWorkout.warmup}
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-ink">
                  Exercices ({openWorkout.exercises.length})
                </h3>
                <div className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-canvas">
                  {openWorkout.exercises.map((ex, idx) => {
                    const safeVideoUrl = sanitizeSafeVideoUrl(ex.videoUrl);
                    return (
                      <div key={idx} className="p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="w-5 h-5 rounded-md bg-surface-subtle text-ink-muted font-mono tabular-nums text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="text-sm font-semibold text-ink">
                              {ex.name}
                            </span>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="font-mono tabular-nums text-xs font-bold text-accent">
                              {ex.sets} × {ex.reps}
                            </div>
                            <div className="font-mono tabular-nums text-[10px] text-ink-subtle">
                              Repos : {formatRest(ex.restSeconds)}
                            </div>
                          </div>
                        </div>
                        {ex.notes && (
                          <p className="pl-7.5 text-xs text-ink-muted leading-relaxed">
                            {ex.notes}
                          </p>
                        )}
                        {safeVideoUrl && (
                          <div className="pl-7.5 pt-0.5">
                            <a
                              href={safeVideoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-accent-soft/80 hover:bg-accent hover:text-white text-accent text-[11px] font-medium transition-colors"
                            >
                              <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {isYouTubeUrl(safeVideoUrl)
                                  ? "Tutoriel YouTube"
                                  : "Voir la vidéo"}
                              </span>
                              <ExternalLink className="w-3 h-3 shrink-0 opacity-80" />
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-subtle/70 border border-line space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  <Leaf className="w-3.5 h-3.5 text-accent" />
                  Retour au calme
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {openWorkout.cooldown}
                </p>
              </div>

              {openWorkout.sources && openWorkout.sources.length > 0 && (
                <p className="text-[11px] text-ink-subtle flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-accent shrink-0" />
                  <span>Sources : {openWorkout.sources.join(" · ")}</span>
                </p>
              )}
            </div>

            <div className="px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] border-t border-line bg-surface flex flex-wrap items-center justify-between gap-2 shrink-0">
              {isCustomWorkout(openWorkout) ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(openWorkout)}
                    className="px-3 py-2 rounded-xl border border-line hover:bg-surface-subtle text-xs font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Modifier
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(openWorkout)}
                    className="px-3 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-medium text-rose-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer
                  </button>
                </div>
              ) : (
                <span className="text-[11px] text-ink-subtle">
                  Pensez à adapter les charges et rythmes à votre forme du jour.
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  onLogWorkout(openWorkout);
                  setOpenWorkout(null);
                }}
                className="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ml-auto"
              >
                <CalendarPlus className="w-4 h-4" />
                Enregistrer dans le journal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation suppression programme personnalisé */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-[60] bg-ink/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-surface border border-line shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h3 className="font-display text-base font-bold text-ink">
                Supprimer ce programme ?
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                « {confirmDelete.title} » sera retiré de vos programmes
                personnalisés. Les séances déjà enregistrées dans votre journal
                resteront intactes.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-3.5 py-2 rounded-xl border border-line text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      <CreateWorkoutModal
        isOpen={isCreatorOpen}
        editingWorkout={editingWorkout}
        defaultGoal={selectedGoal}
        onClose={() => {
          setIsCreatorOpen(false);
          setEditingWorkout(null);
        }}
        onSave={onSaveCustomWorkout}
      />
    </div>
  );
}
