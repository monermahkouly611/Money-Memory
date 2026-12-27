import { FEATURES, GRACE_DAYS, PRO_PRICES } from "@money-memory/shared";
import { describe, expect, it } from "vitest";
import { PRICING } from "../../web/src/pricing.js";

describe("one price and plan list", () => {
  it("holds the Pro prices in whole agorot and the grace days", () => {
    expect(PRO_PRICES).toEqual({ monthly: 2490, yearly: 19900 });
    expect(GRACE_DAYS).toBe(7);
  });

  it("is the list that the website shows", () => {
    expect(PRICING.monthlyAgorot).toBe(PRO_PRICES.monthly);
    expect(PRICING.yearlyAgorot).toBe(PRO_PRICES.yearly);
    expect(PRICING.rows).toEqual(FEATURES);
  });

  it("names each feature once", () => {
    const keys = FEATURES.map((feature) => feature.key);
    expect(keys).toEqual(["track", "bills", "limits", "answers", "data", "debts", "goals", "forecast", "reports", "reminders", "ai", "team"]);
    expect(FEATURES.filter((feature) => feature.undecided).map((feature) => feature.key)).toEqual(["ai"]);
  });

  it("keeps free everything that was free on 28 Dec 2026 (D65)", () => {
    const free = ["track", "bills", "limits", "answers", "data", "debts", "goals", "forecast"] as const;
    for (const key of free) {
      expect(FEATURES.find((feature) => feature.key === key)).toEqual({ key, free: "yes", pro: "yes", business: "yes" });
    }
  });
});
