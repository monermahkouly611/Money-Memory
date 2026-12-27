import { ApiError } from "./client";

/** Translation key for a failed API call. */
export function errorKey(error: unknown): "error.network" | "error.tooMany" | "error.nextPaid" | "error.generic" {
  if (error instanceof ApiError) {
    if (error.status === 0) return "error.network";
    if (error.code === "next_paid") return "error.nextPaid";
    if (error.status === 429) return "error.tooMany";
  }
  return "error.generic";
}

/**
 * Message for a failed "sign out on all devices". A 404 means the server is older than this button. Null for a
 * 401: the session has already ended and the app is going back to sign-in.
 */
export function signOutAllErrorKey(error: unknown): ReturnType<typeof errorKey> | "account.signOutAllOld" | null {
  if (error instanceof ApiError) {
    if (error.status === 401) return null;
    if (error.status === 404) return "account.signOutAllOld";
  }
  return errorKey(error);
}
