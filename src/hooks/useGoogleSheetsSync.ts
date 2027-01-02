import { useCallback, useEffect, useRef, useState } from "react";
import { User } from "firebase/auth";
import {
  AppBackupData,
  GoogleSheetConfig,
  PlannedMeal,
  ShoppingItem,
} from "../types";
import {
  parseSpreadsheetId,
  reconcileShoppingLists,
} from "../lib/shopping";
import {
  isDisabledSlot,
  plannedMealsEqual,
  reconcilePlannedMeals,
} from "../lib/planning";
import {
  BackupCounts,
  formatBackupSummary,
  getCustomFoodsForBackup,
  sanitizeLogSheetName,
} from "../lib/backup";
import {
  DriveSpreadsheetSummary,
  GoogleAuthExpiredError,
  clearCachedAccessToken,
  createShoppingSpreadsheet,
  describeGoogleAuthError,
  ensurePlanningSheet,
  getSpreadsheetMeta,
  googleSignIn,
  googleSignInWithRedirect,
  googleSignOut,
  initGoogleAuth,
  inspectLogSheet,
  listAppSpreadsheets,
  listSpreadsheetTabs,
  readBackupFromLogSheet,
  readPlannedMeals,
  readShoppingItems,
  writeBackupToLogSheet,
  writePlannedMeals,
  writeShoppingItems,
} from "../services/googleSheetsService";

interface UseGoogleSheetsSyncOptions {
  sheetConfig: GoogleSheetConfig | null;
  onUpdateSheetConfig: (config: GoogleSheetConfig | null) => void;
  onReplaceItems: (items: ShoppingItem[]) => void;
  getCurrentItems: () => ShoppingItem[];
  onReplacePlannedMeals: (meals: PlannedMeal[]) => void;
  getCurrentPlannedMeals: () => PlannedMeal[];
  getCurrentBackup: () => AppBackupData;
  onApplyBackup: (data: Partial<AppBackupData>) => void;
  onNotify: (msg: string) => void;
}

export type SyncBusyState =
  | null
  | "create"
  | "link"
  | "pull"
  | "push"
  | "sync"
  | "background"
  | "log-inspect"
  | "log-save"
  | "log-load";

export interface LogSheetStatus {
  name: string;
  exists: boolean;
  counts: BackupCounts;
  totalRows: number;
}

function listsEqual(a: ShoppingItem[], b: ShoppingItem[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (
      x.id !== y.id ||
      x.name !== y.name ||
      x.quantityGrams !== y.quantityGrams ||
      (x.unitLabel || "g") !== (y.unitLabel || "g") ||
      x.category !== y.category ||
      x.checked !== y.checked ||
      (x.source || "") !== (y.source || "") ||
      x.updatedAt !== y.updatedAt
    ) {
      return false;
    }
  }
  return true;
}

export function useGoogleSheetsSync({
  sheetConfig,
  onUpdateSheetConfig,
  onReplaceItems,
  getCurrentItems,
  onReplacePlannedMeals,
  getCurrentPlannedMeals,
  getCurrentBackup,
  onApplyBackup,
  onNotify,
}: UseGoogleSheetsSyncOptions) {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetSummary[]>([]);
  const [isLoadingDriveFiles, setIsLoadingDriveFiles] = useState(false);
  const [availableTabs, setAvailableTabs] = useState<string[]>([]);
  const [logSheetStatus, setLogSheetStatus] = useState<LogSheetStatus | null>(null);
  const [syncBusy, setSyncBusy] = useState<SyncBusyState>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);

  const tokenRef = useRef<string | null>(null);
  const configRef = useRef<GoogleSheetConfig | null>(sheetConfig);
  const autoSyncRef = useRef(autoSyncEnabled);
  const getItemsRef = useRef(getCurrentItems);
  const onReplaceRef = useRef(onReplaceItems);
  const getMealsRef = useRef(getCurrentPlannedMeals);
  const onReplaceMealsRef = useRef(onReplacePlannedMeals);
  const getBackupRef = useRef(getCurrentBackup);
  const onApplyBackupRef = useRef(onApplyBackup);
  const onConfigRef = useRef(onUpdateSheetConfig);

  const timerRef = useRef<number | null>(null);
  const logTimerRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);
  const logInFlightRef = useRef(false);
  const logPendingRef = useRef(false);
  const pendingRunRef = useRef(false);
  const deletedIdsRef = useRef<Set<string>>(new Set());
  const deletedMealIdsRef = useRef<Set<string>>(new Set());

  tokenRef.current = accessToken;
  configRef.current = sheetConfig;
  autoSyncRef.current = autoSyncEnabled;
  getItemsRef.current = getCurrentItems;
  onReplaceRef.current = onReplaceItems;
  getMealsRef.current = getCurrentPlannedMeals;
  onReplaceMealsRef.current = onReplacePlannedMeals;
  getBackupRef.current = getCurrentBackup;
  onApplyBackupRef.current = onApplyBackup;
  onConfigRef.current = onUpdateSheetConfig;

  const handleGoogleError = useCallback((err: unknown, silent = false) => {
    if (err instanceof GoogleAuthExpiredError) {
      clearCachedAccessToken();
      tokenRef.current = null;
      setAccessToken(null);
      setAuthError("Session Google expirée. Appuyez sur « Reprendre la synchro » pour continuer.");
      return;
    }
    const msg =
      err instanceof Error
        ? err.message
        : "Une erreur est survenue lors de l'accès à Google Sheets.";
    setSyncError((prev) => (silent && prev ? prev : msg));
  }, []);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        tokenRef.current = token;
        setAuthError(null);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        tokenRef.current = null;
        setIsCheckingAuth(false);
      },
      (message) => {
        setAuthError(message);
        setIsCheckingAuth(false);
      },
      (rememberedUser) => {
        setGoogleUser(rememberedUser);
        setAccessToken(null);
        tokenRef.current = null;
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const loadDriveFiles = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || tokenRef.current;
      if (!token) return;
      setIsLoadingDriveFiles(true);
      setSyncError(null);
      try {
        const files = await listAppSpreadsheets(token);
        setDriveFiles(files);
      } catch (err) {
        handleGoogleError(err);
      } finally {
        setIsLoadingDriveFiles(false);
      }
    },
    [handleGoogleError]
  );

  const refreshAvailableTabs = useCallback(async () => {
    const token = tokenRef.current;
    const config = configRef.current;
    if (!token || !config) return;
    try {
      const tabs = await listSpreadsheetTabs(token, config.spreadsheetId);
      setAvailableTabs(tabs);
    } catch (err) {
      handleGoogleError(err, true);
    }
  }, [handleGoogleError]);

  useEffect(() => {
    if (accessToken && !sheetConfig) {
      void loadDriveFiles(accessToken);
    } else if (accessToken && sheetConfig) {
      void refreshAvailableTabs();
    }
  }, [accessToken, sheetConfig?.spreadsheetId, loadDriveFiles, refreshAvailableTabs]);

  const executeBackgroundSync = useCallback(
    async (mode: "merge-push" | "pull-only" = "merge-push") => {
      const token = tokenRef.current;
      const config = configRef.current;
      if (!token || !config || !autoSyncRef.current) return;

      if (inFlightRef.current) {
        if (mode === "merge-push") pendingRunRef.current = true;
        return;
      }

      inFlightRef.current = true;
      setSyncBusy("background");
      try {
        // 1. Shopping list tab
        const deletedShoppingSnapshot: Set<string> = new Set<string>(
          Array.from(deletedIdsRef.current)
        );
        const remoteItems = await readShoppingItems(token, config);
        const localItems = getItemsRef.current();
        const mergedItems = reconcileShoppingLists(
          localItems,
          remoteItems,
          deletedShoppingSnapshot
        );

        const localItemsChanged = !listsEqual(localItems, mergedItems);
        const remoteItemsChanged =
          mode === "merge-push" &&
          (!listsEqual(remoteItems, mergedItems) ||
            deletedShoppingSnapshot.size > 0);

        if (remoteItemsChanged) {
          await writeShoppingItems(token, config, mergedItems);
          for (const id of deletedShoppingSnapshot) {
            deletedIdsRef.current.delete(id);
          }
        }
        if (localItemsChanged) {
          onReplaceRef.current(mergedItems);
        }

        // 2. Planning tab ("planning") in the same Google Sheet
        const planningTabName =
          config.planningSheetName ||
          (await ensurePlanningSheet(token, config.spreadsheetId));

        const deletedMealsSnapshot: Set<string> = new Set<string>(
          Array.from(deletedMealIdsRef.current)
        );
        let remoteMeals: PlannedMeal[] = [];
        try {
          remoteMeals = await readPlannedMeals(
            token,
            config.spreadsheetId,
            planningTabName
          );
        } catch {
          const recreated = await ensurePlanningSheet(token, config.spreadsheetId);
          remoteMeals = await readPlannedMeals(
            token,
            config.spreadsheetId,
            recreated
          );
        }

        const localMeals = getMealsRef.current();
        const mergedMeals = reconcilePlannedMeals(
          localMeals,
          remoteMeals,
          deletedMealsSnapshot
        );

        const localMealsChanged = !plannedMealsEqual(localMeals, mergedMeals);
        const remoteMealsChanged =
          mode === "merge-push" &&
          (!plannedMealsEqual(remoteMeals, mergedMeals) ||
            deletedMealsSnapshot.size > 0);

        if (remoteMealsChanged) {
          await writePlannedMeals(
            token,
            config.spreadsheetId,
            planningTabName,
            mergedMeals
          );
          for (const id of deletedMealsSnapshot) {
            deletedMealIdsRef.current.delete(id);
          }
        }
        if (localMealsChanged) {
          onReplaceMealsRef.current(mergedMeals);
        }

        const latest = configRef.current || config;
        const nextConfig: GoogleSheetConfig = {
          ...latest,
          planningSheetName: planningTabName,
          lastSyncedAt: Date.now(),
        };
        configRef.current = nextConfig;
        onConfigRef.current(nextConfig);
        setSyncError(null);
      } catch (err) {
        handleGoogleError(err, true);
      } finally {
        inFlightRef.current = false;
        setSyncBusy(null);
        if (pendingRunRef.current) {
          pendingRunRef.current = false;
          void executeBackgroundSync("merge-push");
        }
      }
    },
    [handleGoogleError]
  );

  const executeBackgroundLogSave = useCallback(async () => {
    const token = tokenRef.current;
    const config = configRef.current;
    // Never silently overwrite an uninitialized log tab before user explicitly saves or loads it once
    if (
      !token ||
      !config ||
      !autoSyncRef.current ||
      !config.logSheetName ||
      !config.logLastSyncedAt
    ) {
      return;
    }

    if (logInFlightRef.current) {
      logPendingRef.current = true;
      return;
    }

    logInFlightRef.current = true;
    try {
      const exactTitle = await writeBackupToLogSheet(
        token,
        config.spreadsheetId,
        config.logSheetName,
        getBackupRef.current()
      );
      const latest = configRef.current || config;
      const nextConfig: GoogleSheetConfig = {
        ...latest,
        logSheetName: exactTitle,
        logLastSyncedAt: Date.now(),
      };
      configRef.current = nextConfig;
      onConfigRef.current(nextConfig);
    } catch (err) {
      handleGoogleError(err, true);
    } finally {
      logInFlightRef.current = false;
      if (logPendingRef.current) {
        logPendingRef.current = false;
        void executeBackgroundLogSave();
      }
    }
  }, [handleGoogleError]);

  const scheduleSyncTimer = useCallback(() => {
    if (!tokenRef.current || !configRef.current || !autoSyncRef.current) {
      return;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void executeBackgroundSync("merge-push");
    }, 650);
  }, [executeBackgroundSync]);

  const scheduleBackgroundSync = useCallback(
    (removedIds: string[] = []) => {
      for (const id of removedIds) {
        deletedIdsRef.current.add(id);
      }
      scheduleSyncTimer();
    },
    [scheduleSyncTimer]
  );

  const schedulePlanningSync = useCallback(
    (removedIds: string[] = []) => {
      for (const id of removedIds) {
        deletedMealIdsRef.current.add(id);
      }
      scheduleSyncTimer();
    },
    [scheduleSyncTimer]
  );

  const scheduleLogBackup = useCallback(() => {
    const config = configRef.current;
    if (
      !tokenRef.current ||
      !config ||
      !autoSyncRef.current ||
      !config.logSheetName ||
      !config.logLastSyncedAt
    ) {
      return;
    }
    if (logTimerRef.current !== null) {
      window.clearTimeout(logTimerRef.current);
    }
    logTimerRef.current = window.setTimeout(() => {
      logTimerRef.current = null;
      void executeBackgroundLogSave();
    }, 1500);
  }, [executeBackgroundLogSave]);

  const pullSilently = useCallback(() => {
    if (!tokenRef.current || !configRef.current || !autoSyncRef.current) return;
    void executeBackgroundSync("pull-only");
  }, [executeBackgroundSync]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (logTimerRef.current !== null) window.clearTimeout(logTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!accessToken || !sheetConfig || !autoSyncEnabled) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        pullSilently();
      }
    };
    window.addEventListener("focus", pullSilently);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("focus", pullSilently);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [accessToken, sheetConfig, autoSyncEnabled, pullSilently]);

  const connectGoogle = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setSyncError(null);
    try {
      const res = await googleSignIn(googleUser?.email || undefined);
      if (res.redirecting) {
        return;
      }
      setGoogleUser(res.user);
      setAccessToken(res.accessToken);
      tokenRef.current = res.accessToken;
      onNotify("Compte Google connecté");
      if (configRef.current && autoSyncRef.current) {
        void executeBackgroundSync("merge-push");
      }
    } catch (err) {
      setAuthError(describeGoogleAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  }, [executeBackgroundSync, googleUser?.email, onNotify]);

  const connectGoogleWithRedirect = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    setSyncError(null);
    try {
      await googleSignInWithRedirect(googleUser?.email || undefined);
    } catch (err) {
      setAuthError(describeGoogleAuthError(err));
      setIsSigningIn(false);
    }
  }, [googleUser?.email]);

  const disconnectGoogle = useCallback(async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (logTimerRef.current !== null) {
      window.clearTimeout(logTimerRef.current);
      logTimerRef.current = null;
    }
    await googleSignOut();
    tokenRef.current = null;
    setGoogleUser(null);
    setAccessToken(null);
    setDriveFiles([]);
    setAvailableTabs([]);
    setLogSheetStatus(null);
    setSyncError(null);
    onNotify("Déconnecté de Google Sheets");
  }, [onNotify]);

  const createSheet = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) return;
    setSyncBusy("create");
    setSyncError(null);
    try {
      const config = await createShoppingSpreadsheet(
        token,
        "Liste de courses Nutri-Ours"
      );
      const localItems = getItemsRef.current();
      if (localItems.length > 0) {
        await writeShoppingItems(token, config, localItems);
      }
      const localMeals = getMealsRef.current();
      if (localMeals.length > 0 && config.planningSheetName) {
        await writePlannedMeals(
          token,
          config.spreadsheetId,
          config.planningSheetName,
          localMeals
        );
      }
      const ready = { ...config, lastSyncedAt: Date.now() };
      configRef.current = ready;
      onConfigRef.current(ready);
      setAvailableTabs(
        [ready.sheetName, ready.planningSheetName].filter(Boolean) as string[]
      );
      setLogSheetStatus(null);
      onNotify("Feuille Google Sheets créée (onglets Courses & planning)");
    } catch (err) {
      handleGoogleError(err);
    } finally {
      setSyncBusy(null);
    }
  }, [handleGoogleError, onNotify]);

  const linkSheetByUrlOrId = useCallback(
    async (rawIdOrUrl: string) => {
      const token = tokenRef.current;
      if (!token) return;
      const spreadsheetId = parseSpreadsheetId(rawIdOrUrl);
      if (!spreadsheetId) {
        setSyncError("Collez un lien Google Sheets ou un identifiant valide.");
        return;
      }
      setSyncBusy("link");
      setSyncError(null);
      try {
        const config = await getSpreadsheetMeta(token, spreadsheetId);
        const planningSheetName =
          config.planningSheetName ||
          (await ensurePlanningSheet(token, config.spreadsheetId));
        const tabs = await listSpreadsheetTabs(token, config.spreadsheetId);
        setAvailableTabs(tabs);
        setLogSheetStatus(null);
        const nextConfig = {
          ...config,
          planningSheetName,
          logSheetName: undefined,
          logLastSyncedAt: null,
        };
        onConfigRef.current(nextConfig);
        configRef.current = nextConfig;
        onNotify(`Feuille « ${config.title} » reliée (Courses & planning)`);
        void executeBackgroundSync("merge-push");
      } catch (err) {
        handleGoogleError(err);
      } finally {
        setSyncBusy(null);
      }
    },
    [executeBackgroundSync, handleGoogleError, onNotify]
  );

  const inspectAndSelectLogSheet = useCallback(
    async (rawName: string): Promise<LogSheetStatus | null> => {
      const token = tokenRef.current;
      const config = configRef.current;
      if (!token || !config) return null;

      const reserved = [
        config.sheetName,
        config.planningSheetName || "planning",
      ];
      const cleaned = sanitizeLogSheetName(rawName, reserved);
      if (!cleaned) {
        setSyncError(
          `Choisissez un nom d’onglet valide (différent de « ${reserved.join(" » et « ")} »).`
        );
        return null;
      }

      setSyncBusy("log-inspect");
      setSyncError(null);
      try {
        const info = await inspectLogSheet(token, config.spreadsheetId, cleaned);
        const resolvedName = info.exactTitle || cleaned;
        const status: LogSheetStatus = {
          name: resolvedName,
          exists: info.exists,
          counts: info.counts,
          totalRows: info.totalRows,
        };
        setLogSheetStatus(status);

        const changedName =
          (config.logSheetName || "").toLowerCase() !== resolvedName.toLowerCase();
        const nextConfig: GoogleSheetConfig = {
          ...config,
          logSheetName: resolvedName,
          // Reset logLastSyncedAt when switching to another tab so auto-save never overwrites existing data
          logLastSyncedAt: changedName ? null : config.logLastSyncedAt ?? null,
        };
        configRef.current = nextConfig;
        onConfigRef.current(nextConfig);

        if (info.exists && info.totalRows > 0) {
          const summary = formatBackupSummary(info.counts);
          onNotify(`Données trouvées dans « ${resolvedName} » : ${summary}`);
        } else if (info.exists) {
          onNotify(`Onglet « ${resolvedName} » sélectionné (vide)`);
        } else {
          onNotify(`Nouvel onglet « ${resolvedName} » prêt à être créé`);
        }
        return status;
      } catch (err) {
        handleGoogleError(err);
        return null;
      } finally {
        setSyncBusy(null);
      }
    },
    [handleGoogleError, onNotify]
  );

  const saveBackupNow = useCallback(
    async (customTabName?: string) => {
      const token = tokenRef.current;
      const config = configRef.current;
      if (!token || !config) return;

      const targetRaw = customTabName ?? config.logSheetName ?? "";
      const reserved = [
        config.sheetName,
        config.planningSheetName || "planning",
      ];
      const cleaned = sanitizeLogSheetName(targetRaw, reserved);
      if (!cleaned) {
        setSyncError("Saisissez d’abord un nom d’onglet pour votre sauvegarde.");
        return;
      }

      setSyncBusy("log-save");
      setSyncError(null);
      try {
        const exactTitle = await writeBackupToLogSheet(
          token,
          config.spreadsheetId,
          cleaned,
          getBackupRef.current()
        );
        const now = Date.now();
        const latest = configRef.current || config;
        const nextConfig: GoogleSheetConfig = {
          ...latest,
          logSheetName: exactTitle,
          logLastSyncedAt: now,
        };
        configRef.current = nextConfig;
        onConfigRef.current(nextConfig);

        const backup = getBackupRef.current();
        const waterDays = Object.values(backup.waterLogs).filter(
          (v) => Number(v) > 0
        ).length;
        const customFoodsCount = getCustomFoodsForBackup(backup.foodItems).length;
        const customRecipesCount = backup.customRecipes?.length || 0;
        const customWorkoutsCount = backup.customWorkouts?.length || 0;
        const counts: BackupCounts = {
          meals: backup.logEntries.length,
          weights: backup.weightEntries.length,
          activities: backup.activities.length,
          waterDays,
          foods: customFoodsCount,
          customRecipes: customRecipesCount,
          customWorkouts: customWorkoutsCount,
          settings: 6,
          totalRows:
            backup.logEntries.length +
            backup.weightEntries.length +
            backup.activities.length +
            waterDays +
            customFoodsCount +
            customRecipesCount +
            customWorkoutsCount +
            6,
        };
        setLogSheetStatus({
          name: exactTitle,
          exists: true,
          counts,
          totalRows: counts.totalRows,
        });
        void refreshAvailableTabs();
        onNotify(`Toutes vos données ont été sauvegardées dans « ${exactTitle} »`);
      } catch (err) {
        handleGoogleError(err);
      } finally {
        setSyncBusy(null);
      }
    },
    [handleGoogleError, onNotify, refreshAvailableTabs]
  );

  const loadBackupNow = useCallback(
    async (customTabName?: string) => {
      const token = tokenRef.current;
      const config = configRef.current;
      if (!token || !config) return;

      const targetRaw = customTabName ?? config.logSheetName ?? "";
      const reserved = [
        config.sheetName,
        config.planningSheetName || "planning",
      ];
      const cleaned = sanitizeLogSheetName(targetRaw, reserved);
      if (!cleaned) {
        setSyncError("Saisissez le nom de l’onglet de log à charger.");
        return;
      }

      setSyncBusy("log-load");
      setSyncError(null);
      try {
        const parsed = await readBackupFromLogSheet(
          token,
          config.spreadsheetId,
          cleaned
        );
        if (parsed.totalRows === 0) {
          setSyncError(`L’onglet « ${parsed.exactTitle} » ne contient aucune donnée à charger.`);
          return;
        }
        onApplyBackupRef.current(parsed.data);
        const now = Date.now();
        const latest = configRef.current || config;
        const nextConfig: GoogleSheetConfig = {
          ...latest,
          logSheetName: parsed.exactTitle,
          logLastSyncedAt: now,
        };
        configRef.current = nextConfig;
        onConfigRef.current(nextConfig);
        setLogSheetStatus({
          name: parsed.exactTitle,
          exists: true,
          counts: parsed.counts,
          totalRows: parsed.totalRows,
        });
        const summary = formatBackupSummary(parsed.counts);
        onNotify(`Données chargées depuis « ${parsed.exactTitle} » (${summary})`);
      } catch (err) {
        handleGoogleError(err);
      } finally {
        setSyncBusy(null);
      }
    },
    [handleGoogleError, onNotify]
  );

  const manualPull = useCallback(async () => {
    const token = tokenRef.current;
    const config = configRef.current;
    if (!token || !config) return;
    setSyncBusy("pull");
    setSyncError(null);
    try {
      const remoteItems = await readShoppingItems(token, config);
      const planningTabName =
        config.planningSheetName ||
        (await ensurePlanningSheet(token, config.spreadsheetId));
      const remoteMeals = await readPlannedMeals(
        token,
        config.spreadsheetId,
        planningTabName
      );
      deletedIdsRef.current.clear();
      deletedMealIdsRef.current.clear();
      onReplaceRef.current(remoteItems);
      onReplaceMealsRef.current(remoteMeals);
      const latest = configRef.current || config;
      const nextConfig = {
        ...latest,
        planningSheetName: planningTabName,
        lastSyncedAt: Date.now(),
      };
      configRef.current = nextConfig;
      onConfigRef.current(nextConfig);
      const activeRemoteCount = remoteMeals.filter((m) => !isDisabledSlot(m)).length;
      onNotify(
        `Récupéré : ${remoteItems.length} article(s) et ${activeRemoteCount} repas`
      );
    } catch (err) {
      handleGoogleError(err);
    } finally {
      setSyncBusy(null);
    }
  }, [handleGoogleError, onNotify]);

  const manualPush = useCallback(
    async (itemsToWrite: ShoppingItem[]) => {
      const token = tokenRef.current;
      const config = configRef.current;
      if (!token || !config) return;
      setSyncBusy("push");
      setSyncError(null);
      try {
        const mealsToWrite = getMealsRef.current();
        const planningTabName =
          config.planningSheetName ||
          (await ensurePlanningSheet(token, config.spreadsheetId));
        await writeShoppingItems(token, config, itemsToWrite);
        await writePlannedMeals(
          token,
          config.spreadsheetId,
          planningTabName,
          mealsToWrite
        );
        deletedIdsRef.current.clear();
        deletedMealIdsRef.current.clear();
        const latest = configRef.current || config;
        const nextConfig = {
          ...latest,
          planningSheetName: planningTabName,
          lastSyncedAt: Date.now(),
        };
        configRef.current = nextConfig;
        onConfigRef.current(nextConfig);
        const activeMealsCount = mealsToWrite.filter((m) => !isDisabledSlot(m)).length;
        onNotify(
          `Sheets mis à jour (${itemsToWrite.length} article(s), ${activeMealsCount} repas)`
        );
      } catch (err) {
        handleGoogleError(err);
      } finally {
        setSyncBusy(null);
      }
    },
    [handleGoogleError, onNotify]
  );

  const manualSyncNow = useCallback(async () => {
    const token = tokenRef.current;
    const config = configRef.current;
    if (!token || !config) return;
    setSyncBusy("sync");
    setSyncError(null);
    try {
      const remoteItems = await readShoppingItems(token, config);
      const mergedItems = reconcileShoppingLists(
        getItemsRef.current(),
        remoteItems,
        deletedIdsRef.current
      );
      await writeShoppingItems(token, config, mergedItems);

      const planningTabName =
        config.planningSheetName ||
        (await ensurePlanningSheet(token, config.spreadsheetId));
      const remoteMeals = await readPlannedMeals(
        token,
        config.spreadsheetId,
        planningTabName
      );
      const mergedMeals = reconcilePlannedMeals(
        getMealsRef.current(),
        remoteMeals,
        deletedMealIdsRef.current
      );
      await writePlannedMeals(
        token,
        config.spreadsheetId,
        planningTabName,
        mergedMeals
      );

      let nextLogLastSyncedAt = config.logLastSyncedAt ?? null;
      let nextLogSheetName = config.logSheetName;
      if (config.logSheetName && config.logLastSyncedAt) {
        nextLogSheetName = await writeBackupToLogSheet(
          token,
          config.spreadsheetId,
          config.logSheetName,
          getBackupRef.current()
        );
        nextLogLastSyncedAt = Date.now();
      }

      deletedIdsRef.current.clear();
      deletedMealIdsRef.current.clear();
      onReplaceRef.current(mergedItems);
      onReplaceMealsRef.current(mergedMeals);
      const latest = configRef.current || config;
      const nextConfig = {
        ...latest,
        planningSheetName: planningTabName,
        logSheetName: nextLogSheetName,
        logLastSyncedAt: nextLogLastSyncedAt,
        lastSyncedAt: Date.now(),
      };
      configRef.current = nextConfig;
      onConfigRef.current(nextConfig);
      const activeMergedCount = mergedMeals.filter((m) => !isDisabledSlot(m)).length;
      onNotify(
        nextLogLastSyncedAt
          ? `Synchronisé (${mergedItems.length} article(s), ${activeMergedCount} repas + sauvegarde)`
          : `Synchronisé (${mergedItems.length} article(s), ${activeMergedCount} repas)`
      );
    } catch (err) {
      handleGoogleError(err);
    } finally {
      setSyncBusy(null);
    }
  }, [handleGoogleError, onNotify]);

  return {
    isCheckingAuth,
    googleUser,
    accessToken,
    needsTokenRefresh: Boolean(googleUser && !accessToken),
    isSigningIn,
    authError,
    driveFiles,
    isLoadingDriveFiles,
    availableTabs,
    logSheetStatus,
    syncBusy,
    syncError,
    autoSyncEnabled,
    setAutoSyncEnabled,
    loadDriveFiles,
    refreshAvailableTabs,
    connectGoogle,
    connectGoogleWithRedirect,
    disconnectGoogle,
    createSheet,
    linkSheetByUrlOrId,
    inspectAndSelectLogSheet,
    saveBackupNow,
    loadBackupNow,
    manualPull,
    manualPush,
    manualSyncNow,
    scheduleBackgroundSync,
    schedulePlanningSync,
    scheduleLogBackup,
    pullSilently,
  };
}
