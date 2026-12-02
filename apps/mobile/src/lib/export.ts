import type { Budget, Goal, Obligation, Transaction } from "./types";

/** All of the person's data as readable JSON text, for "Export my data". Built on the phone from what the app holds. */
export function buildExport(input: {
  email: string;
  obligations: readonly Obligation[];
  transactions: readonly Transaction[];
  budgets: readonly Budget[];
  goals: readonly Goal[];
  now: Date;
}): string {
  return JSON.stringify(
    {
      app: "Money Memory",
      exportedAt: input.now.toISOString(),
      email: input.email,
      note: "Amounts are in agorot (100 agorot = 1 shekel). Dates are YYYY-MM-DD.",
      obligations: input.obligations,
      transactions: input.transactions,
      budgets: input.budgets,
      goals: input.goals,
    },
    null,
    2,
  );
}
