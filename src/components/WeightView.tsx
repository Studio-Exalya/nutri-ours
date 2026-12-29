import React, { useMemo, useState } from "react";
import { addDays, differenceInDays, format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Trash2, Check, SlidersHorizontal } from "lucide-react";
import { UserObjectives, WeightEntry, WeightGoal } from "../types";
import { toDateKey } from "../services/storageService";
import { BearPawIcon } from "./BearLogo";
import { cn } from "../lib/utils";

interface WeightViewProps {
  weightEntries: WeightEntry[];
  weightGoal: WeightGoal;
  objectives: UserObjectives;
  onAddWeight: (weight: number, dateKey: string, note?: string) => void;
  onDeleteWeight: (id: string) => void;
  onUpdateGoal: (goal: WeightGoal) => void;
  onApplyRecommendedCalories: (calories: number) => void;
}

export function WeightView({
  weightEntries,
  weightGoal,
  objectives,
  onAddWeight,
  onDeleteWeight,
  onUpdateGoal,
  onApplyRecommendedCalories,
}: WeightViewProps) {
  const sortedAsc = useMemo(
    () =>
      [...weightEntries].sort((a, b) =>
        a.dateKey === b.dateKey ? a.timestamp - b.timestamp : a.dateKey.localeCompare(b.dateKey)
      ),
    [weightEntries]
  );

  const latestWeight = sortedAsc[sortedAsc.length - 1]?.weight ?? weightGoal.startWeight;
  const [inputWeight, setInputWeight] = useState<string>(latestWeight.toFixed(1));
  const [inputDate, setInputDate] = useState<string>(toDateKey(new Date()));
  const [inputNote, setInputNote] = useState("");
  const [showGoalEdit, setShowGoalEdit] = useState(false);

  const [editStart, setEditStart] = useState(weightGoal.startWeight);
  const [editTarget, setEditTarget] = useState(weightGoal.targetWeight);
  const [editWeeks, setEditWeeks] = useState(weightGoal.durationWeeks);
  const [editTdee, setEditTdee] = useState(weightGoal.estimatedTdee);

  const totalToLose = Math.max(0.1, weightGoal.startWeight - weightGoal.targetWeight);
  const lostSoFar = weightGoal.startWeight - latestWeight;
  const remaining = Math.max(0, latestWeight - weightGoal.targetWeight);
  const progressPct = Math.max(0, Math.min(100, Math.round((lostSoFar / totalToLose) * 100)));

  const startDate = useMemo(() => parseISO(weightGoal.startDateKey), [weightGoal.startDateKey]);
  const endDate = useMemo(
    () => addDays(startDate, weightGoal.durationWeeks * 7),
    [startDate, weightGoal.durationWeeks]
  );

  const requiredWeeklyLoss = totalToLose / Math.max(1, weightGoal.durationWeeks);
  const requiredDailyDeficit = Math.round((requiredWeeklyLoss * 7700) / 7);
  const recommendedCalories = Math.max(
    1300,
    Math.round(weightGoal.estimatedTdee - requiredDailyDeficit)
  );

  const chartData = useMemo(() => {
    const map = new Map<
      string,
      { dateKey: string; label: string; actual?: number; target?: number }
    >();
    const totalDays = Math.max(7, weightGoal.durationWeeks * 7);

    for (let w = 0; w <= weightGoal.durationWeeks; w += 2) {
      const d = addDays(startDate, w * 7);
      const dk = toDateKey(d);
      const expected = weightGoal.startWeight - (totalToLose * (w * 7)) / totalDays;
      map.set(dk, {
        dateKey: dk,
        label: format(d, "d MMM", { locale: fr }),
        target: Math.round(expected * 10) / 10,
      });
    }

    const endKey = toDateKey(endDate);
    map.set(endKey, {
      dateKey: endKey,
      label: format(endDate, "d MMM", { locale: fr }),
      target: weightGoal.targetWeight,
    });

    for (const entry of sortedAsc) {
      const d = parseISO(entry.dateKey);
      const daysElapsed = differenceInDays(d, startDate);
      const expected =
        daysElapsed >= 0 && daysElapsed <= totalDays
          ? Math.round(
              (weightGoal.startWeight - (totalToLose * daysElapsed) / totalDays) * 10
            ) / 10
          : undefined;
      const existing = map.get(entry.dateKey);
      map.set(entry.dateKey, {
        dateKey: entry.dateKey,
        label: format(d, "d MMM", { locale: fr }),
        actual: entry.weight,
        target: existing?.target ?? expected,
      });
    }

    return Array.from(map.values()).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [sortedAsc, startDate, endDate, weightGoal, totalToLose]);

  const milestones = useMemo(() => {
    const list: number[] = [];
    let step = weightGoal.startWeight - 5;
    while (step > weightGoal.targetWeight) {
      list.push(Math.round(step * 10) / 10);
      step -= 5;
    }
    list.push(weightGoal.targetWeight);
    return list;
  }, [weightGoal]);

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(inputWeight);
    if (!Number.isFinite(w) || w <= 20 || w > 350) return;
    onAddWeight(Math.round(w * 10) / 10, inputDate, inputNote.trim() || undefined);
    setInputNote("");
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateGoal({
      ...weightGoal,
      startWeight: Math.max(40, editStart),
      targetWeight: Math.max(35, editTarget),
      durationWeeks: Math.max(4, editWeeks),
      estimatedTdee: Math.max(1400, editTdee),
    });
    setShowGoalEdit(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-ink-subtle tabular-nums inline-flex items-center gap-1.5 flex-wrap">
            <BearPawIcon className="w-3.5 h-3.5 text-accent" />
            <span>
              Date cible : {format(endDate, "d MMMM yyyy", { locale: fr })} ·{" "}
              {weightGoal.durationWeeks} semaines
            </span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink mt-1">
            Suivi du poids
          </h1>
        </div>
        <button
          onClick={() => {
            setEditStart(weightGoal.startWeight);
            setEditTarget(weightGoal.targetWeight);
            setEditWeeks(weightGoal.durationWeeks);
            setEditTdee(weightGoal.estimatedTdee);
            setShowGoalEdit((v) => !v);
          }}
          className="px-4 py-2 rounded-xl text-xs font-medium bg-surface border border-line hover:border-line-strong text-ink inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Modifier l'objectif
        </button>
      </div>

      {showGoalEdit && (
        <form
          onSubmit={handleSaveGoal}
          className="bg-surface border border-line rounded-2xl p-6 space-y-4"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Poids de départ (kg)</span>
              <input
                type="number"
                step="0.1"
                value={editStart}
                onChange={(e) => setEditStart(Number(e.target.value))}
                className="mt-1.5 w-full px-3 py-2 bg-surface-subtle rounded-lg font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Poids cible (kg)</span>
              <input
                type="number"
                step="0.1"
                value={editTarget}
                onChange={(e) => setEditTarget(Number(e.target.value))}
                className="mt-1.5 w-full px-3 py-2 bg-surface-subtle rounded-lg font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Durée (semaines)</span>
              <input
                type="number"
                min="4"
                max="104"
                value={editWeeks}
                onChange={(e) => setEditWeeks(Number(e.target.value))}
                className="mt-1.5 w-full px-3 py-2 bg-surface-subtle rounded-lg font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Maintien estimé (kcal)</span>
              <input
                type="number"
                step="50"
                value={editTdee}
                onChange={(e) => setEditTdee(Number(e.target.value))}
                className="mt-1.5 w-full px-3 py-2 bg-surface-subtle rounded-lg font-mono tabular-nums text-sm outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
            <p className="text-xs text-ink-muted tabular-nums">
              Rythme requis :{" "}
              {((editStart - editTarget) / Math.max(1, editWeeks)).toFixed(2)} kg/semaine ·
              Apport conseillé :{" "}
              <span className="font-mono font-semibold text-ink">
                {Math.max(
                  1300,
                  Math.round(
                    editTdee - (((editStart - editTarget) / Math.max(1, editWeeks)) * 7700) / 7
                  )
                )}{" "}
                kcal/jour
              </span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowGoalEdit(false)}
                className="px-4 py-2 text-xs font-medium text-ink-muted bg-surface-subtle rounded-lg cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-accent hover:bg-accent-hover rounded-lg cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-subtle">Poids actuel</p>
          <p className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-ink mt-1">
            {latestWeight.toFixed(1)} kg
          </p>
          <p className="text-[11px] sm:text-xs text-ink-muted mt-1 tabular-nums">
            Départ : {weightGoal.startWeight.toFixed(1)} kg
          </p>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-subtle">Évolution totale</p>
          <p
            className={cn(
              "font-mono tabular-nums text-xl sm:text-2xl font-semibold mt-1",
              lostSoFar >= 0 ? "text-accent" : "text-sugar"
            )}
          >
            {lostSoFar >= 0 ? `-${lostSoFar.toFixed(1)}` : `+${Math.abs(lostSoFar).toFixed(1)}`} kg
          </p>
          <p className="text-[11px] sm:text-xs text-ink-muted mt-1 tabular-nums">{progressPct} % de l'objectif</p>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-subtle">Reste à perdre</p>
          <p className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-ink mt-1">
            {remaining.toFixed(1)} kg
          </p>
          <p className="text-[11px] sm:text-xs text-ink-muted mt-1 tabular-nums">
            Cible : {weightGoal.targetWeight.toFixed(1)} kg
          </p>
        </div>
        <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-ink-subtle">Rythme conseillé</p>
          <p className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-ink mt-1">
            {requiredWeeklyLoss.toFixed(2)} kg
          </p>
          <p className="text-[11px] sm:text-xs text-ink-muted mt-1 tabular-nums">
            / sem. · ~{requiredDailyDeficit} kcal déficit
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-surface border border-line rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-ink">Courbe réelle vs trajectoire cible</h2>
              <p className="text-xs text-ink-subtle mt-0.5">
                Trait plein : vos pesées · Pointillés : descente linéaire vers{" "}
                {weightGoal.targetWeight} kg
              </p>
            </div>
            {Math.abs(objectives.calories - recommendedCalories) > 50 && (
              <button
                onClick={() => onApplyRecommendedCalories(recommendedCalories)}
                className="text-xs font-medium text-accent bg-accent-soft hover:bg-accent hover:text-white px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                Utiliser {recommendedCalories} kcal/jour
              </button>
            )}
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5DACB" />
                <XAxis
                  dataKey="label"
                  minTickGap={24}
                  tick={{ fontSize: 11, fill: "#8A7665" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[
                    Math.floor(weightGoal.targetWeight - 2),
                    Math.ceil(Math.max(weightGoal.startWeight, latestWeight) + 2),
                  ]}
                  tick={{ fontSize: 11, fill: "#8A7665" }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kg"
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E5DACB",
                    boxShadow: "0 4px 16px rgba(38,26,18,0.08)",
                    fontSize: "12px",
                  }}
                />
                <ReferenceLine
                  y={weightGoal.targetWeight}
                  stroke="#4D6B53"
                  strokeDasharray="4 4"
                  strokeOpacity={0.6}
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Trajectoire cible (kg)"
                  stroke="#A69483"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Poids réel (kg)"
                  stroke="#7B4B2A"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: "#7B4B2A", stroke: "#FFFFFF", strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: "#C9822B", stroke: "#FFFFFF", strokeWidth: 2 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <div className="lg:col-span-4 space-y-6">
          <form
            onSubmit={handleLogWeight}
            className="bg-surface border border-line rounded-2xl p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-ink">Nouvelle pesée</h2>
            <div className="space-y-3">
              <label className="block">
                <span className="text-xs text-ink-muted">Poids (kg)</span>
                <input
                  type="number"
                  step="0.1"
                  value={inputWeight}
                  onChange={(e) => setInputWeight(e.target.value)}
                  required
                  className="mt-1 w-full px-3.5 py-2.5 bg-surface-subtle rounded-xl font-mono tabular-nums text-lg font-semibold text-ink outline-none focus:ring-2 focus:ring-accent"
                />
              </label>
              <label className="block">
                <span className="text-xs text-ink-muted">Date</span>
                <input
                  type="date"
                  value={inputDate}
                  onChange={(e) => setInputDate(e.target.value)}
                  required
                  className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl text-sm text-ink outline-none focus:ring-2 focus:ring-accent"
                />
              </label>
              <label className="block">
                <span className="text-xs text-ink-muted">Note (optionnel)</span>
                <input
                  type="text"
                  value={inputNote}
                  onChange={(e) => setInputNote(e.target.value)}
                  placeholder="Pesée du matin à jeun"
                  className="mt-1 w-full px-3.5 py-2 bg-surface-subtle rounded-xl text-sm text-ink outline-none focus:ring-2 focus:ring-accent"
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-accent hover:bg-accent-hover text-white rounded-xl text-sm font-medium transition-colors cursor-pointer"
            >
              Enregistrer le poids
            </button>
          </form>

          <section className="bg-surface border border-line rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-ink mb-3">Paliers</h2>
            <ul className="space-y-2.5">
              {milestones.map((m) => {
                const reached = latestWeight <= m;
                return (
                  <li key={m} className="flex items-center justify-between text-sm">
                    <span
                      className={cn(
                        "font-mono tabular-nums",
                        reached ? "text-accent font-semibold" : "text-ink"
                      )}
                    >
                      {m.toFixed(1)} kg
                    </span>
                    <span className="text-xs text-ink-subtle inline-flex items-center gap-1 tabular-nums">
                      {reached ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-accent" />
                          Atteint
                        </>
                      ) : (
                        `${(latestWeight - m).toFixed(1)} kg restants`
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <section className="bg-surface border border-line rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h2 className="text-sm font-semibold text-ink">Historique des pesées</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-xs text-ink-subtle font-medium">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-4 text-right">Poids</th>
                <th className="py-3 px-4 text-right">Variation</th>
                <th className="py-3 px-4 hidden sm:table-cell">Note</th>
                <th className="py-3 px-5 text-right">Supprimer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-sm">
              {[...sortedAsc].reverse().map((entry, idx, arr) => {
                const prev = arr[idx + 1];
                const diff = prev ? entry.weight - prev.weight : null;
                return (
                  <tr key={entry.id} className="hover:bg-surface-subtle/50 transition-colors">
                    <td className="py-3 px-4 sm:px-5 tabular-nums text-ink">
                      <p>{format(parseISO(entry.dateKey), "d MMM yyyy", { locale: fr })}</p>
                      {entry.note && (
                        <p className="sm:hidden text-[11px] text-ink-subtle mt-0.5 truncate max-w-[140px]">
                          {entry.note}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 sm:px-4 text-right font-mono tabular-nums font-semibold text-ink whitespace-nowrap">
                      {entry.weight.toFixed(1)} kg
                    </td>
                    <td
                      className={cn(
                        "py-3 px-4 text-right font-mono tabular-nums text-xs",
                        diff === null
                          ? "text-ink-subtle"
                          : diff < 0
                          ? "text-accent"
                          : diff > 0
                          ? "text-sugar"
                          : "text-ink-subtle"
                      )}
                    >
                      {diff === null
                        ? "Départ"
                        : diff > 0
                        ? `+${diff.toFixed(1)}`
                        : diff.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-xs text-ink-muted hidden sm:table-cell">
                      {entry.note || "—"}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        onClick={() => onDeleteWeight(entry.id)}
                        disabled={weightEntries.length <= 1}
                        aria-label={`Supprimer la pesée du ${entry.dateKey}`}
                        className="p-1.5 text-ink-subtle hover:text-sugar disabled:opacity-30 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
