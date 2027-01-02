import { useEffect, useMemo, useState } from "react";
import { User } from "firebase/auth";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Copy,
  Database,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Upload,
  X,
} from "lucide-react";
import { GoogleSheetConfig, ShoppingItem } from "../types";
import { DriveSpreadsheetSummary } from "../services/googleSheetsService";
import { LogSheetStatus, SyncBusyState } from "../hooks/useGoogleSheetsSync";
import {
  LOG_SHEET_DEFAULT_TITLE,
  formatBackupSummary,
} from "../lib/backup";
import { GoogleSignInButton } from "./GoogleSignInButton";
import { cn } from "../lib/utils";

export interface GoogleSheetsSyncController {
  isCheckingAuth: boolean;
  googleUser: User | null;
  accessToken: string | null;
  needsTokenRefresh: boolean;
  isSigningIn: boolean;
  authError: string | null;
  driveFiles: DriveSpreadsheetSummary[];
  isLoadingDriveFiles: boolean;
  availableTabs: string[];
  logSheetStatus: LogSheetStatus | null;
  syncBusy: SyncBusyState;
  syncError: string | null;
  autoSyncEnabled: boolean;
  setAutoSyncEnabled: (enabled: boolean) => void;
  loadDriveFiles: () => Promise<void>;
  refreshAvailableTabs: () => Promise<void>;
  connectGoogle: () => Promise<void>;
  connectGoogleWithRedirect: () => Promise<void>;
  disconnectGoogle: () => Promise<void>;
  createSheet: () => Promise<void>;
  linkSheetByUrlOrId: (rawIdOrUrl: string) => Promise<void>;
  inspectAndSelectLogSheet: (rawName: string) => Promise<LogSheetStatus | null>;
  saveBackupNow: (customTabName?: string) => Promise<void>;
  loadBackupNow: (customTabName?: string) => Promise<void>;
  manualPull: () => Promise<void>;
  manualPush: (items: ShoppingItem[]) => Promise<void>;
  manualSyncNow: () => Promise<void>;
  pullSilently: () => void;
}

interface GoogleSheetsSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  sheetConfig: GoogleSheetConfig | null;
  sync: GoogleSheetsSyncController;
  shoppingItems: ShoppingItem[];
  plannedMealsCount: number;
  onUpdateSheetConfig: (config: GoogleSheetConfig | null) => void;
  onNotify: (msg: string) => void;
}

/** Shared full-featured Google Sheets sync popup used by Courses and Planning tabs. */
export function GoogleSheetsSyncModal({
  isOpen,
  onClose,
  sheetConfig,
  sync,
  shoppingItems,
  plannedMealsCount,
  onUpdateSheetConfig,
  onNotify,
}: GoogleSheetsSyncModalProps) {
  const [sheetUrlInput, setSheetUrlInput] = useState("");
  const [confirmPushOpen, setConfirmPushOpen] = useState(false);
  const [logTabInput, setLogTabInput] = useState(
    sheetConfig?.logSheetName || LOG_SHEET_DEFAULT_TITLE
  );
  const [confirmLoadStatus, setConfirmLoadStatus] =
    useState<LogSheetStatus | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLogTabInput(sheetConfig?.logSheetName || LOG_SHEET_DEFAULT_TITLE);
    }
  }, [isOpen, sheetConfig?.spreadsheetId, sheetConfig?.logSheetName]);

  const otherTabs = useMemo(() => {
    if (!sheetConfig) return [];
    const reserved = new Set(
      [sheetConfig.sheetName, sheetConfig.planningSheetName || "planning"].map(
        (n) => n.toLowerCase()
      )
    );
    return sync.availableTabs.filter((tab) => !reserved.has(tab.toLowerCase()));
  }, [sheetConfig, sync.availableTabs]);

  if (!isOpen) return null;

  const isBgSyncing = sync.syncBusy === "background";
  const trimmedLogInput = logTabInput.trim();
  const statusMatchesInput =
    Boolean(sync.logSheetStatus) &&
    sync.logSheetStatus!.name.toLowerCase() === trimmedLogInput.toLowerCase();
  const activeStatus = statusMatchesInput ? sync.logSheetStatus : null;
  const logInitializedForInput =
    Boolean(sheetConfig?.logLastSyncedAt) &&
    Boolean(sheetConfig?.logSheetName) &&
    sheetConfig!.logSheetName!.toLowerCase() === trimmedLogInput.toLowerCase();

  const handleCopySheetLink = async () => {
    if (!sheetConfig) return;
    try {
      await navigator.clipboard.writeText(sheetConfig.spreadsheetUrl);
      onNotify("Lien de la feuille copié");
    } catch {
      onNotify("Impossible de copier automatiquement le lien");
    }
  };

  const handleLinkSubmit = async () => {
    await sync.linkSheetByUrlOrId(sheetUrlInput);
    setSheetUrlInput("");
  };

  const handleConfirmPush = async () => {
    setConfirmPushOpen(false);
    await sync.manualPush(shoppingItems);
  };

  const handleInspectTab = async (nameOverride?: string) => {
    const target = (nameOverride ?? logTabInput).trim();
    if (!target) return;
    setLogTabInput(target);
    const status = await sync.inspectAndSelectLogSheet(target);
    if (status) {
      setLogTabInput(status.name);
    }
  };

  const handleRequestLoad = async () => {
    if (activeStatus && activeStatus.exists && activeStatus.totalRows > 0) {
      setConfirmLoadStatus(activeStatus);
      return;
    }
    const status = await sync.inspectAndSelectLogSheet(logTabInput);
    if (status && status.exists && status.totalRows > 0) {
      setLogTabInput(status.name);
      setConfirmLoadStatus(status);
    }
  };

  const handleConfirmLoad = async () => {
    const target = confirmLoadStatus?.name || logTabInput;
    setConfirmLoadStatus(null);
    await sync.loadBackupNow(target);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/40 backdrop-blur-[2px]"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[90dvh] flex flex-col overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-line flex items-center justify-between gap-4 shrink-0">
            <div>
              <h2 className="text-base font-bold text-ink">
                Synchronisation Google Sheets
              </h2>
              <p className="text-xs text-ink-subtle mt-0.5">
                {sync.accessToken
                  ? sync.googleUser?.email || "Compte Google connecté"
                  : sync.googleUser?.email
                  ? `Compte mémorisé : ${sync.googleUser.email}`
                  : "Partagez vos courses et votre planning sur vos deux téléphones"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          <div className="overflow-y-auto p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-5">
            {sync.authError && (
              <p className="text-xs text-sugar bg-sugar/5 border border-sugar/20 rounded-xl px-3.5 py-2.5">
                {sync.authError}
              </p>
            )}

            {sync.syncError && (
              <p className="text-xs text-sugar bg-sugar/5 border border-sugar/20 rounded-xl px-3.5 py-2.5">
                {sync.syncError}
              </p>
            )}

            {sync.isCheckingAuth ? (
              <div className="flex items-center gap-2 text-xs text-ink-subtle py-4">
                <Loader2 className="w-4 h-4 animate-spin" />
                Vérification de la session Google…
              </div>
            ) : !sync.accessToken ? (
              <div className="space-y-4">
                <p className="text-sm text-ink-muted leading-relaxed">
                  {sync.needsTokenRefresh ? (
                    <>
                      Votre compte{" "}
                      <strong>{sync.googleUser?.email || "Google"}</strong> est
                      toujours reconnu. Par sécurité, Google expire l’accès à la
                      feuille après 1 h ou à la fermeture de l’onglet : un clic
                      suffit pour reprendre la synchronisation.
                    </>
                  ) : (
                    <>
                      Connectez votre compte Google pour créer ou relier une
                      feuille partagée (onglets <strong>Courses</strong> et{" "}
                      <strong>planning</strong>). Une fois reliée, chaque
                      modification se synchronise automatiquement en
                      arrière-plan.
                    </>
                  )}
                </p>
                <GoogleSignInButton
                  onClick={sync.connectGoogle}
                  disabled={sync.isSigningIn}
                  label={
                    sync.isSigningIn
                      ? "Connexion…"
                      : sync.needsTokenRefresh
                      ? "Reprendre la synchronisation"
                      : "Se connecter avec Google"
                  }
                  className="w-full justify-center"
                />
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={sync.connectGoogleWithRedirect}
                    disabled={sync.isSigningIn}
                    className="w-full py-2 px-3 rounded-xl text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Fenêtre bloquée (Firefox / mobile) ? Se connecter par redirection
                  </button>
                  {sync.needsTokenRefresh && (
                    <button
                      type="button"
                      onClick={sync.disconnectGoogle}
                      disabled={sync.isSigningIn}
                      className="w-full py-1.5 px-3 rounded-xl text-xs font-medium text-ink-subtle hover:text-ink transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      Utiliser un autre compte Google
                    </button>
                  )}
                </div>
              </div>
            ) : !sheetConfig ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={sync.createSheet}
                  disabled={sync.syncBusy !== null}
                  className="w-full px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {sync.syncBusy === "create" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Créer une feuille « Liste de courses Nutri-Ours »
                </button>

                <div className="space-y-2 pt-3 border-t border-line">
                  <label className="block text-xs font-medium text-ink">
                    Ou coller le lien d’une feuille partagée
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={sheetUrlInput}
                      onChange={(e) => setSheetUrlInput(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/…"
                      className="flex-1 min-w-0 px-3.5 py-2 bg-canvas border border-line rounded-xl text-xs outline-none focus:border-accent"
                    />
                    <button
                      type="button"
                      onClick={handleLinkSubmit}
                      disabled={sync.syncBusy !== null || !sheetUrlInput.trim()}
                      className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line text-ink text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {sync.syncBusy === "link" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5" />
                      )}
                      Lier
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-line">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-ink-subtle">
                      Feuilles accessibles sur votre Drive
                    </p>
                    <button
                      type="button"
                      onClick={() => sync.loadDriveFiles()}
                      disabled={sync.isLoadingDriveFiles}
                      className="text-xs text-accent hover:underline cursor-pointer"
                    >
                      Actualiser
                    </button>
                  </div>
                  {sync.isLoadingDriveFiles ? (
                    <div className="space-y-2">
                      <div className="h-10 rounded-xl bg-surface-subtle animate-pulse" />
                      <div className="h-10 rounded-xl bg-surface-subtle animate-pulse" />
                    </div>
                  ) : sync.driveFiles.length === 0 ? (
                    <p className="text-xs text-ink-subtle py-1">
                      Aucune feuille existante liée à l’application.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {sync.driveFiles.map((file) => (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => sync.linkSheetByUrlOrId(file.id)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-line hover:border-accent bg-canvas text-left transition-colors cursor-pointer"
                        >
                          <span className="text-xs font-medium text-ink truncate">
                            {file.name}
                          </span>
                          <span className="text-[11px] text-accent shrink-0">
                            Utiliser
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-line flex justify-end">
                  <button
                    type="button"
                    onClick={sync.disconnectGoogle}
                    className="text-xs font-medium text-ink-subtle hover:text-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Déconnexion Google
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="bg-canvas border border-line rounded-xl p-4 space-y-2">
                  <p className="text-sm font-semibold text-ink truncate">
                    {sheetConfig.title}
                  </p>
                  <p className="text-xs text-ink-subtle tabular-nums">
                    Onglets : {sheetConfig.sheetName},{" "}
                    {sheetConfig.planningSheetName || "planning"}
                    {sheetConfig.logSheetName
                      ? ` & ${sheetConfig.logSheetName}`
                      : ""}
                    {sheetConfig.lastSyncedAt
                      ? ` · Dernière synchro ${format(
                          sheetConfig.lastSyncedAt,
                          "dd MMM à HH:mm",
                          { locale: fr }
                        )}`
                      : " · En attente de première synchro"}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={handleCopySheetLink}
                      className="text-ink-muted hover:text-ink inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copier le lien
                    </button>
                    <a
                      href={sheetConfig.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent hover:underline inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Ouvrir & partager
                    </a>
                    <button
                      type="button"
                      onClick={() => onUpdateSheetConfig(null)}
                      className="text-ink-subtle hover:text-ink cursor-pointer"
                    >
                      Changer de feuille
                    </button>
                  </div>
                </div>

                {/* Interrupteur synchro auto */}
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Synchronisation automatique
                    </p>
                    <p className="text-xs text-ink-subtle mt-0.5">
                      Envoie et fusionne chaque action (Courses et planning) en
                      arrière-plan sans interruption.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={sync.autoSyncEnabled}
                    onClick={() =>
                      sync.setAutoSyncEnabled(!sync.autoSyncEnabled)
                    }
                    className={cn(
                      "w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer",
                      sync.autoSyncEnabled ? "bg-accent" : "bg-line-strong"
                    )}
                  >
                    <span
                      className={cn(
                        "block w-5 h-5 rounded-full bg-white shadow-xs transition-transform",
                        sync.autoSyncEnabled ? "translate-x-5" : "translate-x-0"
                      )}
                    />
                  </button>
                </div>

                {/* Sauvegarde complète (feuille de log) */}
                <div className="pt-4 border-t border-line space-y-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0 mt-0.5">
                      <Database className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        Sauvegarde complète (feuille de log)
                      </p>
                      <p className="text-xs text-ink-subtle mt-0.5 leading-relaxed">
                        Conservez vos repas, pesées, activités, eau, aliments
                        personnalisés et objectifs dans un onglet nommé de cette
                        même feuille.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="log-sheet-name-input"
                      className="block text-xs font-medium text-ink-muted"
                    >
                      Nom de l’onglet de log
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="log-sheet-name-input"
                        type="text"
                        value={logTabInput}
                        onChange={(e) => setLogTabInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && trimmedLogInput) {
                            e.preventDefault();
                            void handleInspectTab();
                          }
                        }}
                        placeholder="ex. : logs, suivi_alvin…"
                        className="flex-1 min-w-0 px-3.5 py-2 bg-canvas border border-line rounded-xl text-base sm:text-xs outline-none focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={() => void handleInspectTab()}
                        disabled={sync.syncBusy !== null || !trimmedLogInput}
                        className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line text-ink text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {sync.syncBusy === "log-inspect" ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Search className="w-3.5 h-3.5" />
                        )}
                        Vérifier
                      </button>
                    </div>

                    {otherTabs.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] text-ink-subtle mr-0.5">
                          Onglets existants :
                        </span>
                        {otherTabs.map((tab) => {
                          const isSelected =
                            tab.toLowerCase() === trimmedLogInput.toLowerCase();
                          return (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => void handleInspectTab(tab)}
                              disabled={sync.syncBusy !== null}
                              className={cn(
                                "px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-50",
                                isSelected
                                  ? "bg-accent-soft border-accent/40 text-accent"
                                  : "bg-canvas border-line text-ink-muted hover:text-ink hover:border-line-strong"
                              )}
                            >
                              {tab}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {activeStatus && activeStatus.exists && activeStatus.totalRows > 0 && (
                    <div className="rounded-xl bg-accent-soft/60 border border-accent/25 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink">
                          Données trouvées dans « {activeStatus.name} »
                        </p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {formatBackupSummary(activeStatus.counts)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setConfirmLoadStatus(activeStatus)}
                        disabled={sync.syncBusy !== null}
                        className="px-3.5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Charger ces données
                      </button>
                    </div>
                  )}

                  {activeStatus && activeStatus.exists && activeStatus.totalRows === 0 && (
                    <p className="text-xs text-ink-subtle bg-canvas border border-line rounded-xl px-3.5 py-2.5">
                      L’onglet « {activeStatus.name} » existe mais ne contient
                      encore aucune sauvegarde.
                    </p>
                  )}

                  {activeStatus && !activeStatus.exists && (
                    <p className="text-xs text-ink-subtle bg-canvas border border-line rounded-xl px-3.5 py-2.5">
                      L’onglet « {activeStatus.name} » sera créé lors de la
                      première sauvegarde.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void sync.saveBackupNow(logTabInput)}
                      disabled={sync.syncBusy !== null || !trimmedLogInput}
                      className="px-3.5 py-2 rounded-xl bg-ink hover:opacity-90 text-canvas text-xs font-medium inline-flex items-center gap-1.5 transition-opacity disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {sync.syncBusy === "log-save" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      Sauvegarder tout
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRequestLoad()}
                      disabled={sync.syncBusy !== null || !trimmedLogInput}
                      className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line text-ink text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {sync.syncBusy === "log-load" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      Charger
                    </button>
                  </div>

                  <p className="text-[11px] text-ink-subtle tabular-nums">
                    {logInitializedForInput && sheetConfig.logLastSyncedAt
                      ? `Dernière sauvegarde ${format(
                          sheetConfig.logLastSyncedAt,
                          "dd MMM à HH:mm",
                          { locale: fr }
                        )} · sauvegarde automatique active.`
                      : "La sauvegarde automatique s’active après une première sauvegarde ou un chargement sur cet onglet."}
                  </p>
                </div>

                {/* Actions manuelles */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
                  <button
                    type="button"
                    onClick={sync.manualSyncNow}
                    disabled={sync.syncBusy !== null}
                    className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {sync.syncBusy === "sync" || isBgSyncing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    Synchroniser maintenant
                  </button>
                  <button
                    type="button"
                    onClick={sync.manualPull}
                    disabled={sync.syncBusy !== null}
                    className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line text-ink text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {sync.syncBusy === "pull" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    Récupérer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPushOpen(true)}
                    disabled={sync.syncBusy !== null}
                    className="px-3.5 py-2 rounded-xl bg-surface-subtle hover:bg-line text-ink text-xs font-medium inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {sync.syncBusy === "push" ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    Écraser Sheets
                  </button>
                </div>

                <div className="pt-3 border-t border-line flex justify-end">
                  <button
                    type="button"
                    onClick={sync.disconnectGoogle}
                    className="text-xs font-medium text-ink-subtle hover:text-ink inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Déconnexion Google
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation avant écrasement manuel des deux onglets */}
      {confirmPushOpen && sheetConfig && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
          onClick={() => setConfirmPushOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface rounded-2xl border border-line shadow-xl p-6 space-y-5"
          >
            <div className="space-y-2">
              <h2 className="text-base font-bold text-ink">
                Remplacer la feuille Google Sheets ?
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Les onglets « {sheetConfig.sheetName} » et «{" "}
                {sheetConfig.planningSheetName || "planning"} » dans «{" "}
                {sheetConfig.title} » seront remplacés par vos{" "}
                {shoppingItems.length} article(s) et {plannedMealsCount} repas
                locaux.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmPushOpen(false)}
                className="px-4 py-2 rounded-xl bg-surface-subtle hover:bg-line text-sm font-medium text-ink transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleConfirmPush}
                className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirmation avant chargement d'une sauvegarde complète */}
      {confirmLoadStatus && sheetConfig && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[2px]"
          onClick={() => setConfirmLoadStatus(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface rounded-2xl border border-line shadow-xl p-6 space-y-5"
          >
            <div className="space-y-2">
              <h2 className="text-base font-bold text-ink">
                Charger les données de « {confirmLoadStatus.name} » ?
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                Les données actuelles de l’application seront remplacées par le
                contenu de l’onglet « {confirmLoadStatus.name} » :{" "}
                <strong>{formatBackupSummary(confirmLoadStatus.counts)}</strong>.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmLoadStatus(null)}
                className="px-4 py-2 rounded-xl bg-surface-subtle hover:bg-line text-sm font-medium text-ink transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmLoad()}
                className="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Charger
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
