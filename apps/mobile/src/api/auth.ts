import type { Locale, VerifyCodeResponse } from "@money-memory/shared";
import { apiRequest, setSessionToken } from "./client";

/** Shown as a hint on the sign-in screen while the development server accepts a fixed code. */
export const DEV_CODE = "123456";
export const CODE_VALID_SECONDS = 10 * 60;

let pendingSignupToken: string | null = null;

export async function requestCode(email: string): Promise<void> {
  await apiRequest<void>("POST", "/auth/request-code", { email });
}

export async function verifyCode(email: string, code: string): Promise<{ isNewUser: boolean }> {
  const result = await apiRequest<VerifyCodeResponse>("POST", "/auth/verify", { email, code });
  if (result.status === "signed_in") {
    setSessionToken(result.token);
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
  setSessionToken(result.token);
}

export function signOut(): void {
  setSessionToken(null);
}
