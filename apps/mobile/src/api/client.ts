import type { ObligationDto, ObligationInput, TransactionDto, TransactionInput } from "@money-memory/shared";

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

/** Session token lives in memory only for now, so the user signs in again after closing the app. */
let sessionToken: string | null = null;

export function setSessionToken(token: string | null): void {
  sessionToken = token;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
  ) {
    super(code);
  }
}

export async function apiRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (!BASE_URL) throw new ApiError(0, "api_url_missing");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
  let response: Response;
  // Render's free tier sleeps and a cold start can take a couple of minutes, so wait up to 150 seconds.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 150_000);
  try {
    response = await fetch(`${BASE_URL}${path}`, {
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
    const code = typeof data === "object" && data !== null && "error" in data ? String((data as { error: unknown }).error) : "error";
    throw new ApiError(response.status, code);
  }
  return data as T;
}

export const entriesApi = {
  listObligations: () => apiRequest<ObligationDto[]>("GET", "/obligations"),
  createObligation: (input: ObligationInput) => apiRequest<ObligationDto>("POST", "/obligations", input),
  updateObligation: (id: string, input: ObligationInput) =>
    apiRequest<ObligationDto>("PUT", `/obligations/${id}`, input),
  deleteObligation: (id: string) => apiRequest<void>("DELETE", `/obligations/${id}`),
  markDone: (id: string) =>
    apiRequest<{ done: ObligationDto; next: ObligationDto | null }>("POST", `/obligations/${id}/done`),
  listTransactions: () => apiRequest<TransactionDto[]>("GET", "/transactions"),
  createTransaction: (input: TransactionInput) => apiRequest<TransactionDto>("POST", "/transactions", input),
  updateTransaction: (id: string, input: TransactionInput) =>
    apiRequest<TransactionDto>("PUT", `/transactions/${id}`, input),
  deleteTransaction: (id: string) => apiRequest<void>("DELETE", `/transactions/${id}`),
};
