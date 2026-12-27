import type { Obligation, Transaction } from "../src/lib/types";

let n = 0;
export function bill(over: Partial<Obligation> = {}): Obligation {
  n += 1;
  return {
    id: `o${n}`, kind: "bill", name: "Bill", amountAgorot: 10_000, dueDate: "2026-12-25", repeat: "none",
    paidAt: null, cancelledAt: null, installmentNumber: null, installmentTotal: null, previousId: null, ...over,
  };
}
export function tx(over: Partial<Transaction> = {}): Transaction {
  n += 1;
  return { id: `t${n}`, type: "expense", name: "Tx", amountAgorot: 5_000, date: "2026-12-10", category: "groceries", ...over };
}
