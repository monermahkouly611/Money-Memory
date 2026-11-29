import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_CODES_PER_HOUR = 5;
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SIGNUP_TOKEN_TTL_MS = 15 * 60 * 1000;
export const DEV_CODE = "123456";

/** 6 digits, uniformly random. */
export function generateCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Codes are stored hashed (keyed with the server secret, bound to the email). */
export function hashCode(secret: string, email: string, code: string): string {
  return createHmac("sha256", secret).update(`code:${email}:${code}`).digest("hex");
}

export function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  return bufA.length === bufB.length && bufA.length > 0 && timingSafeEqual(bufA, bufB);
}

export function newSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Session tokens are stored hashed. They are random, so a plain SHA-256 is enough. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Short-lived proof that an email address was verified, used to finish signup. Stateless. */
export function signSignupToken(secret: string, email: string, now: number = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ e: email, x: now + SIGNUP_TOKEN_TTL_MS })).toString("base64url");
  const sig = createHmac("sha256", secret).update(`signup:${payload}`).digest("base64url");
  return `${payload}.${sig}`;
}

/** Returns the verified email, or null when the token is forged, malformed or expired. */
export function verifySignupToken(secret: string, token: string, now: number = Date.now()): string | null {
  const [payload, sig, ...rest] = token.split(".");
  if (!payload || !sig || rest.length > 0) return null;
  const expected = createHmac("sha256", secret).update(`signup:${payload}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof data !== "object" || data === null) return null;
    const { e, x } = data as { e?: unknown; x?: unknown };
    if (typeof e !== "string" || typeof x !== "number" || x < now) return null;
    return e;
  } catch {
    return null;
  }
}
