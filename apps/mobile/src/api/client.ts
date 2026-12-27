import type {
  BudgetDto,
  BudgetInput,
  GoalDeposit,
  GoalDto,
  GoalInput,
  ObligationDto,
  ObligationInput,
  Page,
  TransactionDto,
  TransactionInput,
} from "@money-memory/shared";

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

/** Address of a public legal page served by the API, in the person's language. Null when the server address is not set. */
export function legalPageUrl(doc: "privacy" | "terms" | "accessibility", locale: string): string | null {
  if (!BASE_URL) return null;
  return `${BASE_URL}/${doc}?lang=${locale === "en" ? "en" : "he"}`;
}

/** Copy of the session token used for requests. auth.ts keeps the saved one in the phone's secure storage. */
let sessionToken: string | null = null;

export function setSessionToken(token: string | null): void {
  sessionToken = token;
}

/** Called when the server no longer accepts the saved session, so the app can go back to sign-in. */
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
  }
}

/** Reads the code from the API's { error: { code, message } } answer. */
function errorCodeOf(data: unknown): string {
  if (typeof data === "object" && data !== null && "error" in data) {
    const inner = (data as { error: unknown }).error;
    if (typeof inner === "object" && inner !== null && "code" in inner) return String((inner as { code: unknown }).code);
  }
  return "error";
}

/** Every route lives under /v1. */
const V1 = "/v1";

export async function apiRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (!BASE_URL) throw new ApiError(0, "api_url_missing");
  const tokenUsed = sessionToken;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
  let response: Response;
  // Render's free tier sleeps and a cold start can take a couple of minutes, so wait up to 150 seconds.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 150_000);
  try {
    response = await fetch(`${BASE_URL}${V1}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "network");
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return undefined as T;
  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    // Only the session that was refused may be ended, not one that started meanwhile.
    if (response.status === 401 && tokenUsed !== null && tokenUsed === sessionToken) onSessionExpired?.();
    throw new ApiError(response.status, errorCodeOf(data));
  }
  return data as T;
}

/** The app shows everything it has, so it reads list pages until the last one. */
async function fetchAllPages<T>(path: string): Promise<T[]> {
  const limit = 100;
  const all: T[] = [];
  for (let page = 1; page <= 1000; page += 1) {
    const result = await apiRequest<Page<T>>("GET", `${path}?page=${page}&limit=${limit}`);
    all.push(...result.items);
    if (all.length >= result.total || result.items.length === 0) break;
  }
  return all;
}

export const entriesApi = {
  listObligations: () => fetchAllPages<ObligationDto>("/obligations"),
  createObligation: (input: ObligationInput) => apiRequest<ObligationDto>("POST", "/obligations", input),
  updateObligation: (id: string, input: ObligationInput) =>
    apiRequest<ObligationDto>("PUT", `/obligations/${id}`, input),
  deleteObligation: (id: string) => apiRequest<void>("DELETE", `/obligations/${id}`),
  cancelSubscription: (id: string) => apiRequest<ObligationDto>("POST", `/obligations/${id}/cancel`),
  restoreSubscription: (id: string) => apiRequest<ObligationDto>("POST", `/obligations/${id}/restore`),
  markDone: (id: string) =>
    apiRequest<{ done: ObligationDto; next: ObligationDto | null }>("POST", `/obligations/${id}/done`),
  undoDone: (id: string) =>
    apiRequest<{ item: ObligationDto; removedId: string | null }>("POST", `/obligations/${id}/undo-done`),
  listTransactions: () => fetchAllPages<TransactionDto>("/transactions"),
  createTransaction: (input: TransactionInput) => apiRequest<TransactionDto>("POST", "/transactions", input),
  updateTransaction: (id: string, input: TransactionInput) =>
    apiRequest<TransactionDto>("PUT", `/transactions/${id}`, input),
  deleteTransaction: (id: string) => apiRequest<void>("DELETE", `/transactions/${id}`),
};

export const planApi = {
  listBudgets: () => fetchAllPages<BudgetDto>("/budgets"),
  setBudget: (category: string, input: BudgetInput) => apiRequest<BudgetDto>("PUT", `/budgets/${category}`, input),
  deleteBudget: (category: string) => apiRequest<void>("DELETE", `/budgets/${category}`),
  listGoals: () => fetchAllPages<GoalDto>("/goals"),
  createGoal: (input: GoalInput) => apiRequest<GoalDto>("POST", "/goals", input),
  updateGoal: (id: string, input: GoalInput) => apiRequest<GoalDto>("PUT", `/goals/${id}`, input),
  deleteGoal: (id: string) => apiRequest<void>("DELETE", `/goals/${id}`),
  deposit: (id: string, input: GoalDeposit) => apiRequest<GoalDto>("POST", `/goals/${id}/deposit`, input),
};

export const accountApi = {
  me: () => apiRequest<{ id: string; email: string; locale: string }>("GET", "/me"),
  deleteAccount: () => apiRequest<void>("DELETE", "/me"),
  signOutAll: () => apiRequest<void>("POST", "/auth/logout-all"),
};

export const contactApi = {
  /** Sends a message to the app's owner; the reply goes to the account's email. */
  send: (message: string) => apiRequest<void>("POST", "/contact", { message }),
};
