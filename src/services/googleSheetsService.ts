import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";
import {
  AppBackupData,
  GoogleSheetConfig,
  MealType,
  PlannedMeal,
  ShoppingCategory,
  ShoppingItem,
} from "../types";
import { SHOPPING_CATEGORIES, guessShoppingCategory } from "../lib/shopping";
import {
  BackupCounts,
  LOG_SHEET_HEADER,
  backupToRows,
  rowsToBackup,
} from "../lib/backup";

export const PLANNING_SHEET_DEFAULT_TITLE = "planning";

export const WORKSPACE_SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/drive.file",
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

function createGoogleProvider(loginHint?: string): GoogleAuthProvider {
  const p = new GoogleAuthProvider();
  for (const scope of WORKSPACE_SCOPES) {
    p.addScope(scope);
  }
  if (loginHint) {
    p.setCustomParameters({ login_hint: loginHint });
  }
  return p;
}

let isSigningIn = false;
let isCheckingRedirect = false;
let cachedAccessToken: string | null = null;

export class GoogleAuthExpiredError extends Error {
  constructor(message = "Session Google expirée. Merci de vous reconnecter.") {
    super(message);
    this.name = "GoogleAuthExpiredError";
  }
}

function getAuthErrorCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    return String((err as { code?: unknown }).code || "");
  }
  return "";
}

export function describeGoogleAuthError(err: unknown): string {
  const code = getAuthErrorCode(err);
  const host =
    typeof window !== "undefined" ? window.location.hostname : "ce domaine";

  switch (code) {
    case "auth/unauthorized-domain":
      return `Le domaine « ${host} » n’est pas autorisé dans Firebase Authentication (Authentication → Settings → Authorized domains).`;
    case "auth/popup-blocked":
      return "La fenêtre Google a été bloquée par le navigateur. Utilisez « Connexion par redirection » ci-dessous.";
    case "auth/popup-closed-by-user":
      return "La fenêtre Google a été fermée avant la fin de la connexion. Si vous êtes sur Firefox, essayez « Connexion par redirection ».";
    case "auth/cancelled-popup-request":
      return "Une autre demande de connexion a interrompu la fenêtre Google. Réessayez.";
    case "auth/operation-not-supported-in-this-environment":
      return "Les fenêtres pop-up ne sont pas supportées ici. Essayez « Connexion par redirection ».";
    case "auth/network-request-failed":
      return "Erreur réseau pendant la connexion Google. Vérifiez votre connexion internet et vos bloqueurs de suivi.";
    default:
      if (code) {
        return `Connexion Google impossible (${code}). Si vous êtes sur Firefox, essayez « Connexion par redirection ».`;
      }
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return "Connexion annulée ou bloquée. Autorisez les fenêtres pop-up ou essayez la connexion par redirection.";
  }
}

export function initGoogleAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void,
  onAuthError?: (message: string) => void,
  onAuthNeedsToken?: (user: User) => void
) {
  let active = true;

  isCheckingRedirect = true;
  void getRedirectResult(auth)
    .then((result) => {
      if (!active || !result) return;
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
        onAuthSuccess?.(result.user, cachedAccessToken);
      } else {
        onAuthError?.(
          "Connexion par redirection réussie mais impossible de récupérer le jeton d’accès Google."
        );
      }
    })
    .catch((err) => {
      if (!active) return;
      onAuthError?.(describeGoogleAuthError(err));
    })
    .finally(() => {
      isCheckingRedirect = false;
      if (!active || cachedAccessToken) return;
      if (auth.currentUser && onAuthNeedsToken) {
        onAuthNeedsToken(auth.currentUser);
      } else {
        onAuthFailure?.();
      }
    });

  return (() => {
    const unsubscribe = onAuthStateChanged(auth, (user: User | null) => {
      if (!active) return;
      if (user) {
        if (cachedAccessToken) {
          onAuthSuccess?.(user, cachedAccessToken);
        } else if (!isSigningIn && !isCheckingRedirect) {
          cachedAccessToken = null;
          if (onAuthNeedsToken) {
            onAuthNeedsToken(user);
          } else {
            onAuthFailure?.();
          }
        }
      } else if (!isCheckingRedirect) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  })();
}

export async function googleSignInWithRedirect(loginHint?: string): Promise<never> {
  isSigningIn = true;
  try {
    await signInWithRedirect(auth, createGoogleProvider(loginHint));
    throw new Error("Redirection vers Google en cours…");
  } finally {
    isSigningIn = false;
  }
}

export async function googleSignIn(loginHint?: string): Promise<{
  user: User;
  accessToken: string;
  redirecting?: boolean;
}> {
  const provider = createGoogleProvider(loginHint);
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Impossible de récupérer le jeton d'accès Google.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (err) {
    const code = getAuthErrorCode(err);
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      await signInWithRedirect(auth, provider);
      return { user: null as unknown as User, accessToken: "", redirecting: true };
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedAccessToken() {
  cachedAccessToken = null;
}

export async function googleSignOut() {
  await auth.signOut();
  cachedAccessToken = null;
}

async function googleFetch(
  url: string,
  token: string,
  options: RequestInit = {}
): Promise<Response> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new GoogleAuthExpiredError();
  }

  return res;
}

function quoteSheetName(name: string): string {
  return `'${name.replace(/'/g, "''")}'`;
}

export interface DriveSpreadsheetSummary {
  id: string;
  name: string;
  modifiedTime?: string;
}

export async function listAppSpreadsheets(
  token: string
): Promise<DriveSpreadsheetSummary[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent("files(id,name,modifiedTime)");
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime desc&pageSize=20`;
  const res = await googleFetch(url, token);
  if (!res.ok) {
    throw new Error("Impossible de lister vos feuilles Google Drive.");
  }
  const data = (await res.json()) as { files?: DriveSpreadsheetSummary[] };
  return data.files || [];
}

export async function getSpreadsheetMeta(
  token: string,
  spreadsheetId: string
): Promise<GoogleSheetConfig> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`;
  const res = await googleFetch(url, token);
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        "Accès refusé à cette feuille. Vérifiez qu'elle est bien partagée avec ce compte Google."
      );
    }
    if (res.status === 404) {
      throw new Error("Feuille introuvable. Vérifiez le lien ou l'identifiant.");
    }
    throw new Error("Impossible d'ouvrir cette feuille Google Sheets.");
  }
  const data = (await res.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    properties?: { title?: string };
    sheets?: { properties?: { title?: string } }[];
  };

  const shoppingTab =
    data.sheets?.find(
      (s) => s.properties?.title?.toLowerCase() !== PLANNING_SHEET_DEFAULT_TITLE
    )?.properties?.title || data.sheets?.[0]?.properties?.title;
  if (!shoppingTab) {
    throw new Error("Cette feuille ne contient aucun onglet exploitable.");
  }

  const planningTab = data.sheets?.find(
    (s) => s.properties?.title?.toLowerCase() === PLANNING_SHEET_DEFAULT_TITLE
  )?.properties?.title;

  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    title: data.properties?.title || "Liste de courses Nutri-Ours",
    sheetName: shoppingTab,
    planningSheetName: planningTab,
    lastSyncedAt: null,
  };
}

export async function createShoppingSpreadsheet(
  token: string,
  title = "Liste de courses Nutri-Ours"
): Promise<GoogleSheetConfig> {
  const tabTitle = "Courses";
  const planningTitle = PLANNING_SHEET_DEFAULT_TITLE;
  const createRes = await googleFetch(
    "https://sheets.googleapis.com/v4/spreadsheets",
    token,
    {
      method: "POST",
      body: JSON.stringify({
        properties: { title },
        sheets: [
          {
            properties: {
              title: tabTitle,
              gridProperties: {
                frozenRowCount: 1,
                rowCount: 200,
                columnCount: 8,
              },
            },
          },
          {
            properties: {
              title: planningTitle,
              gridProperties: {
                frozenRowCount: 1,
                rowCount: 300,
                columnCount: 12,
              },
            },
          },
        ],
      }),
    }
  );

  if (!createRes.ok) {
    throw new Error("Impossible de créer la feuille Google Sheets.");
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl?: string;
    sheets?: { properties?: { sheetId?: number; title?: string } }[];
  };

  const sheetId = created.sheets?.[0]?.properties?.sheetId ?? 0;
  const planningSheetId = created.sheets?.[1]?.properties?.sheetId;
  const actualTabName = created.sheets?.[0]?.properties?.title || tabTitle;
  const actualPlanningName =
    created.sheets?.[1]?.properties?.title || planningTitle;

  const config: GoogleSheetConfig = {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
    title,
    sheetName: actualTabName,
    planningSheetName: actualPlanningName,
    lastSyncedAt: Date.now(),
  };

  // Write headers for both Courses and planning tabs
  await writeShoppingItems(token, config, []);
  await writePlannedMeals(token, config.spreadsheetId, actualPlanningName, []);

  try {
    const requests: Record<string, unknown>[] = [
      {
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 0,
            endRowIndex: 1,
            startColumnIndex: 0,
            endColumnIndex: 8,
          },
          cell: {
            userEnteredFormat: {
              textFormat: { bold: true },
              backgroundColor: { red: 0.95, green: 0.91, blue: 0.84 },
            },
          },
          fields: "userEnteredFormat(textFormat,backgroundColor)",
        },
      },
      {
        autoResizeDimensions: {
          dimensions: {
            sheetId,
            dimension: "COLUMNS",
            startIndex: 0,
            endIndex: 6,
          },
        },
      },
    ];

    if (typeof planningSheetId === "number") {
      requests.push(
        {
          repeatCell: {
            range: {
              sheetId: planningSheetId,
              startRowIndex: 0,
              endRowIndex: 1,
              startColumnIndex: 0,
              endColumnIndex: 12,
            },
            cell: {
              userEnteredFormat: {
                textFormat: { bold: true },
                backgroundColor: { red: 0.95, green: 0.91, blue: 0.84 },
              },
            },
            fields: "userEnteredFormat(textFormat,backgroundColor)",
          },
        },
        {
          autoResizeDimensions: {
            dimensions: {
              sheetId: planningSheetId,
              dimension: "COLUMNS",
              startIndex: 0,
              endIndex: 9,
            },
          },
        }
      );
    }

    await googleFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        config.spreadsheetId
      )}:batchUpdate`,
      token,
      {
        method: "POST",
        body: JSON.stringify({ requests }),
      }
    );
  } catch {
    // Styling is optional; sheet creation already succeeded
  }

  return config;
}

const SHEET_HEADER = [
  "Article",
  "Quantité",
  "Unité",
  "Rayon",
  "Acheté",
  "Origine",
  "ID",
  "Maj",
];

function isValidCategory(val: string): val is ShoppingCategory {
  return (SHOPPING_CATEGORIES as string[]).includes(val);
}

function parseCheckedCell(raw: string | undefined): boolean {
  if (!raw) return false;
  const v = raw.trim().toLowerCase();
  return v === "oui" || v === "true" || v === "x" || v === "1" || v === "vrai";
}

export async function readShoppingItems(
  token: string,
  config: GoogleSheetConfig
): Promise<ShoppingItem[]> {
  const range = `${quoteSheetName(config.sheetName)}!A1:H500`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    config.spreadsheetId
  )}/values/${encodeURIComponent(range)}`;
  const res = await googleFetch(url, token);
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        "Accès refusé à cette feuille. Vérifiez le partage sur Google Drive."
      );
    }
    throw new Error("Impossible de lire la liste depuis Google Sheets.");
  }

  const data = (await res.json()) as { values?: string[][] };
  const rows = data.values || [];
  if (rows.length === 0) return [];

  const firstCell = (rows[0]?.[0] || "").trim().toLowerCase();
  const hasHeader =
    firstCell === "article" ||
    firstCell === "aliment" ||
    firstCell === "nom" ||
    firstCell === "item";
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const items: ShoppingItem[] = [];
  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    const name = (row[0] || "").trim();
    if (!name) continue;

    const rawQty = (row[1] || "").toString().replace(",", ".").trim();
    const parsedQty = Number.parseFloat(rawQty);
    const quantityGrams = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;

    const unitLabel = (row[2] || "").trim() || (Number.isFinite(parsedQty) ? "g" : "pièce(s)");
    const rawCat = (row[3] || "").trim();
    const category: ShoppingCategory = isValidCategory(rawCat)
      ? rawCat
      : guessShoppingCategory(name);
    const checked = parseCheckedCell(row[4]);
    const source = (row[5] || "").trim() || "Google Sheets";
    const id = (row[6] || "").trim() || `sheet-row-${i + 1}-${name.toLowerCase().replace(/\W+/g, "-")}`;
    const rawUpdated = Number(row[7]);
    const updatedAt = Number.isFinite(rawUpdated) && rawUpdated > 0 ? rawUpdated : Date.now();

    items.push({
      id,
      name,
      quantityGrams,
      unitLabel,
      category,
      checked,
      source,
      updatedAt,
    });
  }

  return items;
}

export async function writeShoppingItems(
  token: string,
  config: GoogleSheetConfig,
  items: ShoppingItem[]
): Promise<void> {
  const clearRange = `${quoteSheetName(config.sheetName)}!A1:H500`;
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    config.spreadsheetId
  )}/values/${encodeURIComponent(clearRange)}:clear`;
  const clearRes = await googleFetch(clearUrl, token, {
    method: "POST",
    body: JSON.stringify({}),
  });
  if (!clearRes.ok) {
    throw new Error("Impossible de mettre à jour la feuille Google Sheets.");
  }

  const values: (string | number)[][] = [
    SHEET_HEADER,
    ...items.map((item) => [
      item.name,
      item.quantityGrams,
      item.unitLabel || "g",
      item.category,
      item.checked ? "OUI" : "NON",
      item.source || "Manuel",
      item.id,
      item.updatedAt,
    ]),
  ];

  const writeRange = `${quoteSheetName(config.sheetName)}!A1:H${values.length}`;
  const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    config.spreadsheetId
  )}/values/${encodeURIComponent(writeRange)}?valueInputOption=RAW`;
  const writeRes = await googleFetch(writeUrl, token, {
    method: "PUT",
    body: JSON.stringify({ values }),
  });

  if (!writeRes.ok) {
    throw new Error("Impossible d'enregistrer les articles dans Google Sheets.");
  }
}

const PLANNING_HEADER = [
  "Date",
  "Repas",
  "Titre",
  "Calories",
  "Protéines (g)",
  "Lipides (g)",
  "Sucres (g)",
  "Glucides (g)",
  "Portions",
  "Recette ID",
  "ID",
  "Maj",
  "Statut",
];

const MEAL_TYPE_TO_LABEL: Record<MealType, string> = {
  breakfast: "Petit-déjeuner",
  lunch: "Déjeuner",
  dinner: "Dîner",
  snacks: "Collations",
};

function parseMealTypeCell(raw: string | undefined): MealType {
  const v = (raw || "").trim().toLowerCase();
  if (v === "breakfast" || v.startsWith("petit")) return "breakfast";
  if (v === "lunch" || v.startsWith("déj") || v.startsWith("dej")) return "lunch";
  if (v === "dinner" || v.startsWith("dîn") || v.startsWith("din")) return "dinner";
  return "snacks";
}

function parseNumberCell(raw: string | undefined, fallback = 0): number {
  const n = Number.parseFloat((raw || "").toString().replace(",", ".").trim());
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Ensures a tab named "planning" (case-insensitive) exists inside the spreadsheet.
 * Returns the exact tab title.
 */
export async function ensurePlanningSheet(
  token: string,
  spreadsheetId: string
): Promise<string> {
  const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=sheets.properties.title`;
  const metaRes = await googleFetch(metaUrl, token);
  if (!metaRes.ok) {
    throw new Error("Impossible de vérifier les onglets de la feuille Google Sheets.");
  }
  const meta = (await metaRes.json()) as {
    sheets?: { properties?: { title?: string } }[];
  };
  const existing = meta.sheets?.find(
    (s) => s.properties?.title?.toLowerCase() === PLANNING_SHEET_DEFAULT_TITLE
  )?.properties?.title;
  if (existing) {
    return existing;
  }

  const addRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    token,
    {
      method: "POST",
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: PLANNING_SHEET_DEFAULT_TITLE,
                gridProperties: {
                  frozenRowCount: 1,
                  rowCount: 300,
                  columnCount: 12,
                },
              },
            },
          },
        ],
      }),
    }
  );
  if (!addRes.ok) {
    throw new Error("Impossible de créer l'onglet « planning » dans la feuille Google Sheets.");
  }

  const added = (await addRes.json()) as {
    replies?: { addSheet?: { properties?: { sheetId?: number; title?: string } } }[];
  };
  const createdSheetId = added.replies?.[0]?.addSheet?.properties?.sheetId;
  const createdTitle =
    added.replies?.[0]?.addSheet?.properties?.title || PLANNING_SHEET_DEFAULT_TITLE;

  await writePlannedMeals(token, spreadsheetId, createdTitle, []);

  if (typeof createdSheetId === "number") {
    try {
      await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
          spreadsheetId
        )}:batchUpdate`,
        token,
        {
          method: "POST",
          body: JSON.stringify({
            requests: [
              {
                repeatCell: {
                  range: {
                    sheetId: createdSheetId,
                    startRowIndex: 0,
                    endRowIndex: 1,
                    startColumnIndex: 0,
                    endColumnIndex: 13,
                  },
                  cell: {
                    userEnteredFormat: {
                      textFormat: { bold: true },
                      backgroundColor: { red: 0.95, green: 0.91, blue: 0.84 },
                    },
                  },
                  fields: "userEnteredFormat(textFormat,backgroundColor)",
                },
              },
            ],
          }),
        }
      );
    } catch {
      // Optional styling
    }
  }

  return createdTitle;
}

export async function readPlannedMeals(
  token: string,
  spreadsheetId: string,
  sheetName: string
): Promise<PlannedMeal[]> {
  const range = `${quoteSheetName(sheetName)}!A1:M500`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}`;
  const res = await googleFetch(url, token);
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        "Accès refusé à l'onglet « planning ». Vérifiez le partage sur Google Drive."
      );
    }
    throw new Error("Impossible de lire le planning depuis Google Sheets.");
  }

  const data = (await res.json()) as { values?: string[][] };
  const rows = data.values || [];
  if (rows.length === 0) return [];

  const firstCell = (rows[0]?.[0] || "").trim().toLowerCase();
  const hasHeader = firstCell === "date" || firstCell === "jour";
  const dataRows = hasHeader ? rows.slice(1) : rows;

  const meals: PlannedMeal[] = [];
  for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    const dateKey = (row[0] || "").trim();
    const title = (row[2] || "").trim();
    if (!dateKey || !title) continue;

    const mealType = parseMealTypeCell(row[1]);
    const calories = Math.round(parseNumberCell(row[3], 0));
    const protein = Math.round(parseNumberCell(row[4], 0) * 10) / 10;
    const fat = Math.round(parseNumberCell(row[5], 0) * 10) / 10;
    const sugar = Math.round(parseNumberCell(row[6], 0) * 10) / 10;
    const carbs = Math.round(parseNumberCell(row[7], 0) * 10) / 10;
    const servings = Math.max(1, Math.round(parseNumberCell(row[8], 1)));
    const recipeId = (row[9] || "").trim() || undefined;
    const id =
      (row[10] || "").trim() ||
      `plan-row-${i + 1}-${dateKey}-${mealType}-${title.toLowerCase().replace(/\W+/g, "-")}`;
    const rawUpdated = Number(row[11]);
    const updatedAt =
      Number.isFinite(rawUpdated) && rawUpdated > 0 ? rawUpdated : Date.now();
    const rawStatus = (row[12] || "").trim().toLowerCase();
    const disabled =
      rawStatus === "désactivé" ||
      rawStatus === "desactive" ||
      rawStatus === "disabled" ||
      id.startsWith("disabled-");

    meals.push({
      id,
      dateKey,
      mealType,
      title,
      calories,
      protein,
      fat,
      sugar,
      carbs,
      servings,
      recipeId,
      disabled: disabled ? true : undefined,
      updatedAt,
    });
  }

  return meals;
}

export async function writePlannedMeals(
  token: string,
  spreadsheetId: string,
  sheetName: string,
  meals: PlannedMeal[]
): Promise<void> {
  const clearRange = `${quoteSheetName(sheetName)}!A1:M500`;
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(clearRange)}:clear`;
  const clearRes = await googleFetch(clearUrl, token, {
    method: "POST",
    body: JSON.stringify({}),
  });
  if (!clearRes.ok) {
    throw new Error("Impossible de mettre à jour l'onglet « planning ».");
  }

  const sorted = [...meals].sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    const mealOrder: Record<MealType, number> = {
      breakfast: 0,
      lunch: 1,
      dinner: 2,
      snacks: 3,
    };
    return mealOrder[a.mealType] - mealOrder[b.mealType];
  });

  const values: (string | number)[][] = [
    PLANNING_HEADER,
    ...sorted.map((m) => [
      m.dateKey,
      MEAL_TYPE_TO_LABEL[m.mealType],
      m.title,
      m.calories,
      m.protein,
      m.fat,
      m.sugar,
      m.carbs,
      m.servings || 1,
      m.recipeId || "",
      m.id,
      m.updatedAt || Date.now(),
      m.disabled ? "Désactivé" : "",
    ]),
  ];

  const writeRange = `${quoteSheetName(sheetName)}!A1:M${values.length}`;
  const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(writeRange)}?valueInputOption=RAW`;
  const writeRes = await googleFetch(writeUrl, token, {
    method: "PUT",
    body: JSON.stringify({ values }),
  });

  if (!writeRes.ok) {
    throw new Error("Impossible d'enregistrer le planning dans Google Sheets.");
  }
}

export async function listSpreadsheetTabs(
  token: string,
  spreadsheetId: string
): Promise<string[]> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=sheets.properties.title`;
  const res = await googleFetch(url, token);
  if (!res.ok) {
    throw new Error("Impossible de lister les onglets de la feuille Google Sheets.");
  }
  const data = (await res.json()) as {
    sheets?: { properties?: { title?: string } }[];
  };
  return (data.sheets || [])
    .map((s) => s.properties?.title || "")
    .filter(Boolean);
}

/**
 * Ensures a user-named log tab exists (case-insensitive match) inside the spreadsheet.
 * Returns its exact tab title.
 */
export async function ensureLogSheet(
  token: string,
  spreadsheetId: string,
  requestedTitle: string
): Promise<string> {
  const tabs = await listSpreadsheetTabs(token, spreadsheetId);
  const existing = tabs.find(
    (t) => t.toLowerCase() === requestedTitle.toLowerCase()
  );
  if (existing) {
    return existing;
  }

  const addRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}:batchUpdate`,
    token,
    {
      method: "POST",
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                title: requestedTitle,
                gridProperties: {
                  frozenRowCount: 1,
                  rowCount: 1000,
                  columnCount: 6,
                },
              },
            },
          },
        ],
      }),
    }
  );
  if (!addRes.ok) {
    throw new Error(
      `Impossible de créer l'onglet « ${requestedTitle} » dans la feuille Google Sheets.`
    );
  }

  const added = (await addRes.json()) as {
    replies?: { addSheet?: { properties?: { sheetId?: number; title?: string } } }[];
  };
  const createdSheetId = added.replies?.[0]?.addSheet?.properties?.sheetId;
  const createdTitle =
    added.replies?.[0]?.addSheet?.properties?.title || requestedTitle;

  const writeRange = `${quoteSheetName(createdTitle)}!A1:F1`;
  await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(writeRange)}?valueInputOption=RAW`,
    token,
    {
      method: "PUT",
      body: JSON.stringify({ values: [LOG_SHEET_HEADER] }),
    }
  );

  if (typeof createdSheetId === "number") {
    try {
      await googleFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
          spreadsheetId
        )}:batchUpdate`,
        token,
        {
          method: "POST",
          body: JSON.stringify({
            requests: [
              {
                repeatCell: {
                  range: {
                    sheetId: createdSheetId,
                    startRowIndex: 0,
                    endRowIndex: 1,
                    startColumnIndex: 0,
                    endColumnIndex: 6,
                  },
                  cell: {
                    userEnteredFormat: {
                      textFormat: { bold: true },
                      backgroundColor: { red: 0.95, green: 0.91, blue: 0.84 },
                    },
                  },
                  fields: "userEnteredFormat(textFormat,backgroundColor)",
                },
              },
            ],
          }),
        }
      );
    } catch {
      // Optional styling
    }
  }

  return createdTitle;
}

export interface LogSheetInspection {
  exists: boolean;
  exactTitle: string | null;
  counts: BackupCounts;
  totalRows: number;
}

export async function inspectLogSheet(
  token: string,
  spreadsheetId: string,
  requestedTitle: string
): Promise<LogSheetInspection> {
  const tabs = await listSpreadsheetTabs(token, spreadsheetId);
  const existing = tabs.find(
    (t) => t.toLowerCase() === requestedTitle.toLowerCase()
  );
  if (!existing) {
    return {
      exists: false,
      exactTitle: null,
      counts: {
        meals: 0,
        weights: 0,
        activities: 0,
        waterDays: 0,
        foods: 0,
        customRecipes: 0,
        customWorkouts: 0,
        settings: 0,
        totalRows: 0,
      },
      totalRows: 0,
    };
  }

  const range = `${quoteSheetName(existing)}!A1:F5000`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}`;
  const res = await googleFetch(url, token);
  if (!res.ok) {
    throw new Error(`Impossible de lire l'onglet « ${existing} ».`);
  }
  const json = (await res.json()) as { values?: string[][] };
  const parsed = rowsToBackup(json.values || []);
  return {
    exists: true,
    exactTitle: existing,
    counts: parsed.counts,
    totalRows: parsed.totalRows,
  };
}

export async function readBackupFromLogSheet(
  token: string,
  spreadsheetId: string,
  requestedTitle: string
): Promise<{
  data: Partial<AppBackupData>;
  counts: BackupCounts;
  totalRows: number;
  exactTitle: string;
}> {
  const tabs = await listSpreadsheetTabs(token, spreadsheetId);
  const existing = tabs.find(
    (t) => t.toLowerCase() === requestedTitle.toLowerCase()
  );
  if (!existing) {
    throw new Error(`L'onglet « ${requestedTitle} » n'existe pas encore dans cette feuille.`);
  }

  const range = `${quoteSheetName(existing)}!A1:F5000`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}`;
  const res = await googleFetch(url, token);
  if (!res.ok) {
    if (res.status === 403) {
      throw new Error(
        `Accès refusé à l'onglet « ${existing} ». Vérifiez le partage sur Google Drive.`
      );
    }
    throw new Error(`Impossible de lire les données depuis « ${existing} ».`);
  }

  const json = (await res.json()) as { values?: string[][] };
  const parsed = rowsToBackup(json.values || []);
  return { ...parsed, exactTitle: existing };
}

export async function writeBackupToLogSheet(
  token: string,
  spreadsheetId: string,
  requestedTitle: string,
  backup: AppBackupData
): Promise<string> {
  const exactTitle = await ensureLogSheet(token, spreadsheetId, requestedTitle);

  const clearRange = `${quoteSheetName(exactTitle)}!A1:F5000`;
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(clearRange)}:clear`;
  const clearRes = await googleFetch(clearUrl, token, {
    method: "POST",
    body: JSON.stringify({}),
  });
  if (!clearRes.ok) {
    throw new Error(`Impossible de mettre à jour l'onglet « ${exactTitle} ».`);
  }

  const dataRows = backupToRows(backup);
  const values: (string | number)[][] = [LOG_SHEET_HEADER, ...dataRows];

  const writeRange = `${quoteSheetName(exactTitle)}!A1:F${values.length}`;
  const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(writeRange)}?valueInputOption=RAW`;
  const writeRes = await googleFetch(writeUrl, token, {
    method: "PUT",
    body: JSON.stringify({ values }),
  });

  if (!writeRes.ok) {
    throw new Error(`Impossible d'enregistrer les logs dans « ${exactTitle} ».`);
  }

  return exactTitle;
}


