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
