import { FEATURES, type Feature } from "@money-memory/shared";
import type { BillingProvider } from "./provider.js";

/** Why sales cannot be open. Empty when sales are closed or nothing stands in the way. */
export function salesBlockers({
  salesOpen,
  providers,
  features = FEATURES,
}: {
  salesOpen: boolean;
  providers: readonly BillingProvider[];
  features?: readonly Feature[];
}): string[] {
  if (!salesOpen) return [];
  const reasons: string[] = [];
  if (providers.length === 0) reasons.push("no payment provider is connected");
  const undecided = features.filter((feature) => feature.undecided === true).map((feature) => feature.key);
  if (undecided.length > 0) reasons.push(`these features are undecided: ${undecided.join(", ")}`);
  return reasons;
}

/** A second provider under the same id would get the other one's notices and stop calls. */
export function assertUniqueProviders(providers: readonly BillingProvider[]): void {
  if (new Set(providers.map((provider) => provider.id)).size !== providers.length) {
    throw new Error("two payment providers have the same id");
  }
}
