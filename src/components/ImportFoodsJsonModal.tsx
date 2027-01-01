import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileJson,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { FoodItem } from "../types";
import {
  SAMPLE_FOOD_JSON,
  buildGeminiFoodPrompt,
  copyTextToClipboard,
  parseFoodsFromJson,
} from "../lib/foodJsonImport";
import { cn } from "../lib/utils";

interface ImportFoodsJsonModalProps {
  isOpen: boolean;
  existingFoods: FoodItem[];
  onClose: () => void;
  onImport: (foods: FoodItem[]) => void;
  initialShowPrompt?: boolean;
}

export function ImportFoodsJsonModal({
  isOpen,
  existingFoods,
  onClose,
  onImport,
  initialShowPrompt = false,
}: ImportFoodsJsonModalProps) {
  const [rawJson, setRawJson] = useState("");
  const [desiredFoods, setDesiredFoods] = useState("");
  const [showPrompt, setShowPrompt] = useState(initialShowPrompt);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setShowPrompt(initialShowPrompt);
      setCopied(false);
      setCopyError(false);
      setFileError(null);
    }
  }, [isOpen, initialShowPrompt]);

  const promptText = useMemo(
    () => buildGeminiFoodPrompt(desiredFoods),
    [desiredFoods]
  );

  const parsed = useMemo(
    () => parseFoodsFromJson(rawJson, existingFoods),
    [rawJson, existingFoods]
  );

  useEffect(() => {
    const next = new Set<string>();
    parsed.items.forEach((candidate) => {
      if (!candidate.duplicateReason) {
        next.add(candidate.key);
      }
    });
    setSelectedKeys(next);
  }, [parsed.items]);

  if (!isOpen) return null;

  const selectedFoods = parsed.items
    .filter((c) => selectedKeys.has(c.key))
    .map((c) => c.food);

  const allSelected =
    parsed.items.length > 0 && selectedKeys.size === parsed.items.length;

  const duplicateCount = parsed.items.filter((c) => c.duplicateReason).length;

  const handleCopyPrompt = async () => {
    const ok = await copyTextToClipboard(promptText);
    if (ok) {
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setCopyError(true);
      setShowPrompt(true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setRawJson(content);
    };
    reader.onerror = () => {
      setFileError("Impossible de lire ce fichier. Vérifiez qu'il s'agit bien d'un fichier texte/JSON.");
    };
    reader.readAsText(file, "utf-8");
    e.target.value = "";
  };

  const toggleKey = (key: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(parsed.items.map((c) => c.key)));
    }
  };

  const handleConfirmImport = () => {
    if (selectedFoods.length === 0) return;
    onImport(selectedFoods);
    setRawJson("");
    setDesiredFoods("");
    setFileError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* En-tête */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-line shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <FileJson className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-ink truncate">
                Importer des aliments (JSON)
              </h2>
              <p className="text-xs text-ink-subtle truncate">
                1 ou plusieurs aliments à la fois
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Corps scrollable */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 flex-1">
          {/* Bloc Prompt Gemini */}
          <section className="rounded-2xl border border-line bg-surface-subtle/60 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-ink inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-accent" />
                  Générer votre JSON avec Gemini
                </p>
                <p className="text-xs text-ink-muted leading-relaxed">
                  Copiez ce prompt, collez-le dans Gemini avec vos aliments, puis
                  collez le JSON obtenu ci-dessous.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className={cn(
                    "px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer",
                    copied
                      ? "bg-accent text-white"
                      : "bg-surface border border-line text-ink hover:border-accent hover:text-accent"
                  )}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Prompt copié
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copier le prompt
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={desiredFoods}
                onChange={(e) => setDesiredFoods(e.target.value)}
                placeholder="Optionnel : listez les aliments à demander (ex. skyr vanille, semoule complète…)"
                className="w-full px-3.5 py-2 bg-surface border border-line rounded-xl text-xs sm:text-sm text-ink outline-none focus:border-accent"
              />
              <button
                type="button"
                onClick={() => setShowPrompt((prev) => !prev)}
                className="text-xs font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1 cursor-pointer"
              >
                {showPrompt ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    Masquer le prompt
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    Voir / modifier manuellement le prompt
                  </>
                )}
              </button>
            </div>

            {copyError && (
              <p className="text-xs text-sugar">
                Copie automatique indisponible : sélectionnez le texte ci-dessous pour
                le copier manuellement.
              </p>
            )}

            {showPrompt && (
              <textarea
                readOnly
                value={promptText}
                onFocus={(e) => e.currentTarget.select()}
                rows={10}
                className="w-full p-3 bg-surface border border-line rounded-xl font-mono text-[11px] leading-relaxed text-ink-muted outline-none focus:border-accent"
              />
            )}
          </section>

          {/* Zone de saisie / upload JSON */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="food-json-input"
                className="text-xs font-semibold text-ink"
              >
                Coller votre JSON (objet unique ou tableau)
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-subtle hover:bg-line text-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Fichier .json
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFileError(null);
                    setRawJson(SAMPLE_FOOD_JSON);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-subtle hover:bg-line text-ink-muted hover:text-ink transition-colors cursor-pointer"
                >
                  Exemple
                </button>
                {rawJson && (
                  <button
                    type="button"
                    onClick={() => {
                      setFileError(null);
                      setRawJson("");
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-ink-subtle hover:text-sugar transition-colors cursor-pointer"
                  >
                    Vider
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="food-json-input"
              value={rawJson}
              onChange={(e) => {
                setFileError(null);
                setRawJson(e.target.value);
              }}
              rows={8}
              spellCheck={false}
              placeholder={`{\n  "name": "Mon aliment",\n  "category": "Protéines",\n  "caloriesPer100g": 165,\n  "proteinPer100g": 31,\n  "fatPer100g": 3.6,\n  "sugarPer100g": 0,\n  "carbsPer100g": 0,\n  "servingGrams": 150\n}`}
              className="w-full p-3.5 bg-surface-subtle border border-line rounded-xl font-mono text-xs text-ink outline-none focus:bg-surface focus:border-accent leading-relaxed"
            />

            <p className="text-[11px] text-ink-subtle">
              Les blocs Markdown <span className="font-mono">```json</span> sont
              retirés automatiquement. Si <span className="font-mono">caloriesPer100g</span>{" "}
              est absent, il est calculé automatiquement à partir des macros.
            </p>
          </section>

          {/* Erreurs */}
          {(fileError || parsed.fatalError) && (
            <div className="p-3.5 rounded-xl border border-sugar/30 bg-sugar/5 text-sugar text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{fileError || parsed.fatalError}</span>
            </div>
          )}

          {parsed.errors.length > 0 && (
            <div className="p-3.5 rounded-xl border border-fat/30 bg-fat/5 text-ink text-xs space-y-1">
              <p className="font-semibold text-fat">
                {parsed.errors.length} entrée{parsed.errors.length > 1 ? "s" : ""} ignorée
                {parsed.errors.length > 1 ? "s" : ""} :
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-ink-muted">
                {parsed.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Aperçu */}
          {parsed.items.length > 0 && (
            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink">
                  Aperçu ({selectedFoods.length} / {parsed.items.length} sélectionné
                  {selectedFoods.length > 1 ? "s" : ""})
                  {duplicateCount > 0 && (
                    <span className="font-normal text-ink-subtle ml-1.5">
                      · {duplicateCount} doublon{duplicateCount > 1 ? "s" : ""} décoché
                      {duplicateCount > 1 ? "s" : ""}
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-medium text-accent hover:underline cursor-pointer"
                >
                  {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
                </button>
              </div>

              <div className="border border-line rounded-xl divide-y divide-line overflow-hidden max-h-60 overflow-y-auto">
                {parsed.items.map((candidate) => {
                  const checked = selectedKeys.has(candidate.key);
                  const { food, duplicateReason } = candidate;
                  return (
                    <label
                      key={candidate.key}
                      className={cn(
                        "flex items-start gap-3 p-3 cursor-pointer transition-colors",
                        checked ? "bg-surface" : "bg-surface-subtle/40 opacity-75"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleKey(candidate.key)}
                        className="mt-1 accent-accent cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-ink leading-snug">
                            {food.name}
                          </span>
                          {duplicateReason && (
                            <span className="text-[11px] font-medium text-fat bg-fat/10 px-1.5 py-0.5 rounded">
                              {duplicateReason === "library"
                                ? "Déjà présent"
                                : "Doublon"}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-subtle">
                          {food.brand ? `${food.brand} · ` : ""}
                          {food.category}
                          {food.servingGrams ? ` · Portion ${food.servingGrams} g` : ""}
                          {food.nutriScore ? ` · Nutri-Score ${food.nutriScore}` : ""}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-ink-muted">
                          <span className="text-ink font-semibold">
                            {food.caloriesPer100g} kcal
                          </span>
                          {" · "}
                          <span className="text-protein">{food.proteinPer100g}g P</span>
                          {" · "}
                          <span className="text-fat">{food.fatPer100g}g L</span>
                          {" · "}
                          <span className="text-sugar">{food.sugarPer100g}g S</span>
                          {" · "}
                          <span className="text-carbs">{food.carbsPer100g}g G</span>
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Pied de modale */}
        <div className="px-5 sm:px-6 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4 border-t border-line flex items-center justify-end gap-2.5 shrink-0 bg-surface">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={selectedFoods.length === 0}
            onClick={handleConfirmImport}
            className="px-5 py-2.5 rounded-xl text-sm font-medium bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
          >
            {selectedFoods.length === 0
              ? "Créer les aliments"
              : selectedFoods.length === 1
                ? "Ajouter 1 aliment"
                : `Ajouter ${selectedFoods.length} aliments`}
          </button>
        </div>
      </div>
    </div>
  );
}
