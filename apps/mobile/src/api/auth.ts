import type { Locale, VerifyCodeResponse } from "@money-memory/shared";
import { readSetting, writeSetting } from "../lib/storage";
import { apiRequest, setSessionToken } from "./client";

/** Shown as a hint on the sign-in screen while the development server accepts a fixed code. */
export const DEV_CODE = "123456";
export const CODE_VALID_SECONDS = 10 * 60;

/** Uses the token now and keeps it for the next time the app opens. */
async function startSession(token: string): Promise<void> {
  setSessionToken(token);
  await writeSetting("mm.session", token);
}

/** Brings back the saved session. The first request finds out if the server still accepts it. */
export async function restoreSession(): Promise<boolean> {
  const token = await readSetting("mm.session");
  if (!token) return false;
  setSessionToken(token);
  return true;
}

let pendingSignupToken: string | null = null;

export async function requestCode(email: string): Promise<void> {
  await apiRequest<void>("POST", "/auth/request-code", { email });
}

export async function verifyCode(email: string, code: string): Promise<{ isNewUser: boolean }> {
  const result = await apiRequest<VerifyCodeResponse>("POST", "/auth/verify", { email, code });
  if (result.status === "signed_in") {
    await startSession(result.token);
    return { isNewUser: false };
  }
  pendingSignupToken = result.signupToken;
  return { isNewUser: true };
}

/** Finishes signup after all three consent boxes were ticked. Starts the session. */
export async function recordConsent(locale: Locale): Promise<void> {
  if (!pendingSignupToken) throw new Error("no_signup_in_progress");
  const result = await apiRequest<{ token: string }>("POST", "/auth/signup", {
    signupToken: pendingSignupToken,
    ageConfirmed: true,
    acceptedTerms: true,
    acceptedFinancial: true,
    locale,
  });
  pendingSignupToken = null;
  await startSession(result.token);
}

/**
 * Signs out here and on the server, so a copied token stops working too. The phone forgets the session at once,
 * even without a connection.
 */
export function signOut(): void {
  // The request reads the token before the lines below clear it.
  apiRequest<void>("POST", "/auth/logout").catch(() => undefined);
  forgetSession();
}

/** Only forgets the session on this phone: the server already ended it (expired, or the account was deleted). */
export function forgetSession(): void {
  setSessionToken(null);
  void writeSetting("mm.session", null);
}
