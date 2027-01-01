import React, { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  WORKOUT_GOAL_META,
  WORKOUT_GOAL_ORDER,
  WORKOUT_LEVEL_LABELS,
  sanitizeSafeVideoUrl,
} from "../data/workouts";
import {
  WorkoutExercise,
  WorkoutGoal,
  WorkoutLevel,
  WorkoutProgram,
} from "../types";
import { cn } from "../lib/utils";

interface CreateWorkoutModalProps {
  isOpen: boolean;
  editingWorkout: WorkoutProgram | null;
  defaultGoal?: WorkoutGoal;
  onClose: () => void;
  onSave: (program: WorkoutProgram) => void;
}

const LEVELS: WorkoutLevel[] = ["debutant", "intermediaire", "avance"];

function makeEmptyExercise(): WorkoutExercise {
  return {
    name: "",
    sets: 3,
    reps: "10-12",
    restSeconds: 60,
    notes: "",
    videoUrl: "",
  };
}

function parsePositiveInt(raw: string, fallback: number): number {
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function CreateWorkoutModal({
  isOpen,
  editingWorkout,
  defaultGoal = "maintenance",
  onClose,
  onSave,
}: CreateWorkoutModalProps) {
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState<WorkoutGoal>(defaultGoal);
  const [level, setLevel] = useState<WorkoutLevel>("debutant");
  const [equipment, setEquipment] = useState("Aucun matériel");
  const [durationMin, setDurationMin] = useState("30");
  const [frequencyPerWeek, setFrequencyPerWeek] = useState("3");
  const [estimatedCalories, setEstimatedCalories] = useState("200");
  const [summary, setSummary] = useState("");
  const [warmup, setWarmup] = useState("");
  const [cooldown, setCooldown] = useState("");
  const [exercises, setExercises] = useState<WorkoutExercise[]>([
    makeEmptyExercise(),
  ]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingWorkout) {
      setTitle(editingWorkout.title);
      setGoal(editingWorkout.goal);
      setLevel(editingWorkout.level);
      setEquipment(editingWorkout.equipment);
      setDurationMin(String(editingWorkout.durationMin));
      setFrequencyPerWeek(String(editingWorkout.frequencyPerWeek));
      setEstimatedCalories(String(editingWorkout.estimatedCalories));
      setSummary(editingWorkout.summary);
      setWarmup(editingWorkout.warmup);
      setCooldown(editingWorkout.cooldown);
      setExercises(
        editingWorkout.exercises.length > 0
          ? editingWorkout.exercises.map((ex) => ({ ...ex }))
          : [makeEmptyExercise()]
      );
    } else {
      setTitle("");
      setGoal(defaultGoal);
      setLevel("debutant");
      setEquipment("Aucun matériel");
      setDurationMin("30");
      setFrequencyPerWeek("3");
      setEstimatedCalories("200");
      setSummary("");
      setWarmup("5 min de mobilité articulaire douce et montée progressive.");
      setCooldown("5 min de retour au calme et d'étirements lents.");
      setExercises([makeEmptyExercise()]);
    }
    setError(null);
  }, [isOpen, editingWorkout, defaultGoal]);

  if (!isOpen) return null;

  const updateExercise = (
    idx: number,
    patch: Partial<WorkoutExercise>
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex))
    );
  };

  const addExercise = () => {
    setExercises((prev) => [...prev, makeEmptyExercise()]);
  };

  const removeExercise = (idx: number) => {
    setExercises((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Veuillez saisir un nom pour votre programme.");
      return;
    }

    const invalidVideoIdx = exercises.findIndex(
      (ex) =>
        ex.name.trim().length > 0 &&
        Boolean(ex.videoUrl?.trim()) &&
        !sanitizeSafeVideoUrl(ex.videoUrl)
    );
    if (invalidVideoIdx >= 0) {
      setError(
        `Le lien vidéo de l'exercice ${invalidVideoIdx + 1} n'est pas valide (utilisez une URL https://...).`
      );
      return;
    }

    const cleanExercises = exercises
      .map((ex) => ({
        name: ex.name.trim(),
        sets: Math.max(1, ex.sets || 1),
        reps: ex.reps.trim() || "10",
        restSeconds: Math.max(0, ex.restSeconds || 0),
        notes: ex.notes?.trim() || undefined,
        videoUrl: sanitizeSafeVideoUrl(ex.videoUrl),
      }))
      .filter((ex) => ex.name.length > 0);

    if (cleanExercises.length === 0) {
      setError("Ajoutez au moins un exercice avec un nom.");
      return;
    }

    const program: WorkoutProgram = {
      id: editingWorkout?.id || `custom-w-${crypto.randomUUID()}`,
      title: cleanTitle,
      goal,
      level,
      equipment: equipment.trim() || "Aucun matériel",
      durationMin: Math.max(5, parsePositiveInt(durationMin, 30)),
      frequencyPerWeek: Math.min(
        7,
        Math.max(1, parsePositiveInt(frequencyPerWeek, 3))
      ),
      estimatedCalories: Math.max(10, parsePositiveInt(estimatedCalories, 200)),
      summary:
        summary.trim() ||
        `Programme personnalisé orienté ${WORKOUT_GOAL_META[goal].label.toLowerCase()}.`,
      warmup: warmup.trim() || "5 min d'échauffement progressif.",
      cooldown: cooldown.trim() || "5 min de retour au calme et étirements.",
      exercises: cleanExercises,
      sources: editingWorkout?.sources,
      isCustom: true,
    };

    onSave(program);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[92dvh] bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              {editingWorkout
                ? "Modifier le programme"
                : "Créer un programme"}
            </h2>
            <p className="text-xs text-ink-muted">
              Sauvegardé automatiquement dans votre journal Google Sheets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
        >
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* Nom & objectif */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Nom du programme *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setError(null);
                }}
                placeholder="Ex. Full-body maison mardi/jeudi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Objectif principal
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {WORKOUT_GOAL_ORDER.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGoal(g)}
                    className={cn(
                      "px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer",
                      goal === g
                        ? "bg-accent-soft border-accent text-accent"
                        : "bg-surface border-line text-ink-muted hover:text-ink hover:bg-surface-subtle"
                    )}
                  >
                    {WORKOUT_GOAL_META[g].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Paramètres */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Niveau
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as WorkoutLevel)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
              >
                {LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {WORKOUT_LEVEL_LABELS[lv]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Durée (min)
              </label>
              <input
                type="number"
                min={5}
                max={240}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Fréq. (/sem.)
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={frequencyPerWeek}
                onChange={(e) => setFrequencyPerWeek(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                kcal estimées
              </label>
              <input
                type="number"
                min={10}
                max={2500}
                value={estimatedCalories}
                onChange={(e) => setEstimatedCalories(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm font-mono tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Matériel
              </label>
              <input
                type="text"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="Ex. Haltères, tapis, élastiques"
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Résumé (optionnel)
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Objectif de la séance..."
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>
          </div>

          {/* Exercices */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-ink">
                Exercices ({exercises.length})
              </label>
              <button
                type="button"
                onClick={addExercise}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-soft text-accent text-xs font-medium hover:bg-accent hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Ajouter un exercice
              </button>
            </div>

            <div className="space-y-2.5">
              {exercises.map((ex, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-line bg-canvas space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-surface-subtle text-ink-muted font-mono tabular-nums text-[11px] font-semibold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={ex.name}
                      onChange={(e) =>
                        updateExercise(idx, { name: e.target.value })
                      }
                      placeholder="Nom de l'exercice (ex. Squats, Pompes...)"
                      className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-line bg-surface text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                    <button
                      type="button"
                      onClick={() => removeExercise(idx)}
                      disabled={exercises.length <= 1}
                      aria-label="Supprimer cet exercice"
                      className="p-1.5 rounded-lg text-ink-subtle hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pl-8">
                    <div>
                      <span className="block text-[10px] font-medium text-ink-subtle mb-0.5">
                        Séries
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={ex.sets}
                        onChange={(e) =>
                          updateExercise(idx, {
                            sets: Math.max(1, parsePositiveInt(e.target.value, 1)),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs font-mono tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-medium text-ink-subtle mb-0.5">
                        Reps / durée
                      </span>
                      <input
                        type="text"
                        value={ex.reps}
                        onChange={(e) =>
                          updateExercise(idx, { reps: e.target.value })
                        }
                        placeholder="10-12 / 40 s"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs font-mono text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-medium text-ink-subtle mb-0.5">
                        Repos (s)
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={600}
                        value={ex.restSeconds}
                        onChange={(e) =>
                          updateExercise(idx, {
                            restSeconds: parsePositiveInt(e.target.value, 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs font-mono tabular-nums text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
                      />
                    </div>
                  </div>

                  <div className="pl-8 space-y-2">
                    <input
                      type="text"
                      value={ex.notes || ""}
                      onChange={(e) =>
                        updateExercise(idx, { notes: e.target.value })
                      }
                      placeholder="Conseil ou consigne technique (optionnel)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                    <input
                      type="url"
                      inputMode="url"
                      value={ex.videoUrl || ""}
                      onChange={(e) => {
                        updateExercise(idx, { videoUrl: e.target.value });
                        if (error) setError(null);
                      }}
                      placeholder="Lien vidéo tutoriel YouTube (optionnel)"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-line bg-surface text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Échauffement / retour au calme */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Échauffement
              </label>
              <textarea
                rows={2}
                value={warmup}
                onChange={(e) => setWarmup(e.target.value)}
                placeholder="Mobilité, montée en température..."
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-muted mb-1">
                Retour au calme
              </label>
              <textarea
                rows={2}
                value={cooldown}
                onChange={(e) => setCooldown(e.target.value)}
                placeholder="Respiration, étirements..."
                className="w-full px-3 py-2 rounded-xl border border-line bg-canvas text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-accent/30 resize-none"
              />
            </div>
          </div>

          <div className="pt-2 pb-[env(safe-area-inset-bottom)] flex items-center justify-end gap-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-line text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {editingWorkout ? "Enregistrer" : "Créer le programme"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
