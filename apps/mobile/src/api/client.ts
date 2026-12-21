import {
  requestCodeBodySchema,
  verifyCodeBodySchema,
  type ApiErrorCode,
  type Locale,
  type MeResponse,
  type VerifyCodeResponse,
} from "@money-memory/shared";
import { API_URL } from "../config";

export type ClientError = ApiErrorCode | "network" | "invalid_email" | "invalid_code";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ClientError };

export interface SignupInput {
  ageConfirmed: true;
  acceptTerms: true;
  locale?: Locale;
}

const TIMEOUT_MS = 10_000;

const API_ERROR_CODES: readonly ApiErrorCode[] = [
  "invalid_request",
  "code_invalid",
  "code_expired",
  "code_blocked",
  "signup_required",
  "unauthorized",
  "internal_error",
];

function toApiErrorCode(value: unknown): ApiErrorCode {
  return API_ERROR_CODES.find((code) => code === value) ?? "internal_error";
}

function errorFromBody(body: unknown): ApiErrorCode {
  if (typeof body === "object" && body !== null && "error" in body) {
    return toApiErrorCode(body.error);
  }
  return "internal_error";
}

interface RawResponse {
  status: number;
  body: unknown;
}

/** Sends one request. Returns null on a network failure or timeout. */
async function send(
  method: "GET" | "POST",
  path: string,
  options: { token?: string; json?: unknown },
): Promise<RawResponse | null> {
  if (API_URL === "") return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (options.token !== undefined) headers.Authorization = `Bearer ${options.token}`;
    if (options.json !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: options.json === undefined ? undefined : JSON.stringify(options.json),
      signal: controller.signal,
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null; // empty or non-JSON body (for example 204)
    }
    return { status: response.status, body };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function failure(raw: RawResponse | null): { ok: false; error: ClientError } {
  if (raw === null) return { ok: false, error: "network" };
  return { ok: false, error: errorFromBody(raw.body) };
}

function isOk(raw: RawResponse): boolean {
  return raw.status >= 200 && raw.status < 300;
}

export async function requestCode(email: string): Promise<ApiResult<Record<string, never>>> {
  const parsed = requestCodeBodySchema.safeParse({ email });
  if (!parsed.success) return { ok: false, error: "invalid_email" };
  const raw = await send("POST", "/auth/request-code", { json: parsed.data });
  if (raw === null || !isOk(raw)) return failure(raw);
  return { ok: true, data: {} };
}

export async function verifyCode(
  email: string,
  code: string,
  signup?: SignupInput,
): Promise<ApiResult<VerifyCodeResponse>> {
  const emailCheck = requestCodeBodySchema.safeParse({ email });
  if (!emailCheck.success) return { ok: false, error: "invalid_email" };
  const parsed = verifyCodeBodySchema.safeParse({ email, code, signup });
  if (!parsed.success) return { ok: false, error: "invalid_code" };
  const raw = await send("POST", "/auth/verify-code", { json: parsed.data });
  if (raw === null || !isOk(raw)) return failure(raw);
  if (typeof raw.body === "object" && raw.body !== null && "token" in raw.body) {
    const token = raw.body.token;
    if (typeof token === "string" && token !== "") return { ok: true, data: { token } };
  }
  return { ok: false, error: "internal_error" };
}

export async function getMe(token: string): Promise<ApiResult<MeResponse>> {
  const raw = await send("GET", "/me", { token });
  if (raw === null || !isOk(raw)) return failure(raw);
  const body = raw.body;
  if (typeof body === "object" && body !== null && "email" in body && "locale" in body) {
    const { email, locale } = body;
    if (typeof email === "string" && (locale === "he" || locale === "ar" || locale === "en")) {
      return { ok: true, data: { email, locale } };
    }
  }
  return { ok: false, error: "internal_error" };
}

export async function signOut(token: string): Promise<ApiResult<Record<string, never>>> {
  const raw = await send("POST", "/auth/sign-out", { token });
  if (raw === null || !isOk(raw)) return failure(raw);
  return { ok: true, data: {} };
}
