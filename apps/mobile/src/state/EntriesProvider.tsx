import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { addDays, nextDueDate, parseISODate, todayISO } from "../lib/dates";
import {
  isObligationKind,
  type EditTarget,
  type EntryDraft,
  type Obligation,
  type Transaction,
} from "../lib/types";

interface EntriesApi {
  obligations: Obligation[];
  transactions: Transaction[];
  save: (draft: EntryDraft, editing?: EditTarget) => void;
  remove: (target: EditTarget) => void;
  /** Marks a bill as paid or a debt as received. A repeating bill then creates its next bill. */
  markDone: (id: string) => void;
}

const EntriesContext = createContext<EntriesApi | null>(null);

let counter = 0;
function newId(): string {
  counter += 1;
  return `local-${Date.now().toString(36)}-${counter}`;
}

// Sample data so the screens have something to show. Task 4 replaces this with the API.
function seedObligations(today: string): Obligation[] {
  return [
    { id: "seed-o1", kind: "bill", name: "Electricity", amountAgorot: 45000, dueDate: addDays(today, 2), repeat: "monthly", paidAt: null, previousId: null },
    { id: "seed-o2", kind: "bill", name: "Internet", amountAgorot: 12900, dueDate: addDays(today, -3), repeat: "monthly", paidAt: null, previousId: null },
    { id: "seed-o3", kind: "owed_to_me", name: "Dinner split", amountAgorot: 15000, dueDate: addDays(today, 7), repeat: "none", paidAt: null, previousId: null },
    { id: "seed-o4", kind: "i_owe", name: "Loan from a friend", amountAgorot: 200000, dueDate: addDays(today, 20), repeat: "none", paidAt: null, previousId: null },
  ];
}

function seedTransactions(today: string): Transaction[] {
  return [
    { id: "seed-t1", type: "expense", name: "Groceries", amountAgorot: 31050, date: today, category: "groceries" },
    { id: "seed-t2", type: "expense", name: "Bus pass", amountAgorot: 22500, date: today, category: "transport" },
    { id: "seed-t3", type: "expense", name: "Pharmacy", amountAgorot: 8900, date: today, category: "health" },
    { id: "seed-t4", type: "income", name: "Salary", amountAgorot: 1000000, date: today, category: "other" },
  ];
}

/** Day of month of the first bill in a repeating series (keeps the 31st stable across short months). */
function anchorDayOf(obligation: Obligation, all: readonly Obligation[]): number {
  let first = obligation;
  const seen = new Set<string>();
  while (first.previousId && !seen.has(first.id)) {
    seen.add(first.id);
    const prev = all.find((o) => o.id === first.previousId);
    if (!prev) break;
    first = prev;
  }
  return parseISODate(first.dueDate)?.d ?? 1;
}

export function EntriesProvider({ children }: { children: ReactNode }) {
  const [obligations, setObligations] = useState<Obligation[]>(() => seedObligations(todayISO()));
  const [transactions, setTransactions] = useState<Transaction[]>(() => seedTransactions(todayISO()));

  const remove = useCallback((target: EditTarget) => {
    if (target.source === "obligation") {
      setObligations((prev) =>
        prev
          .filter((o) => o.id !== target.id)
          .map((o) => (o.previousId === target.id ? { ...o, previousId: null } : o)),
      );
    } else {
      setTransactions((prev) => prev.filter((t) => t.id !== target.id));
    }
  }, []);

  const save = useCallback(
    (draft: EntryDraft, editing?: EditTarget) => {
      const wantsObligation = isObligationKind(draft.kind);
      const sameSource =
        editing !== undefined && (editing.source === "obligation") === wantsObligation;
      if (editing && !sameSource) remove(editing);
      const id = editing && sameSource ? editing.id : newId();

      if (isObligationKind(draft.kind)) {
        const kind = draft.kind;
        const repeat = kind === "bill" ? draft.repeat : "none";
        setObligations((prev) => {
          const existing = prev.find((o) => o.id === id);
          const next: Obligation = {
            id,
            kind,
            name: draft.name,
            amountAgorot: draft.amountAgorot,
            dueDate: draft.date,
            repeat,
            paidAt: existing?.paidAt ?? null,
            previousId: existing?.previousId ?? null,
          };
          return existing ? prev.map((o) => (o.id === id ? next : o)) : [...prev, next];
        });
      } else {
        const type = draft.kind;
        setTransactions((prev) => {
          const next: Transaction = {
            id,
            type,
            name: draft.name,
            amountAgorot: draft.amountAgorot,
            date: draft.date,
            category: type === "expense" ? draft.category : "other",
          };
          return prev.some((t) => t.id === id) ? prev.map((t) => (t.id === id ? next : t)) : [...prev, next];
        });
      }
    },
    [remove],
  );

  const markDone = useCallback((id: string) => {
    setObligations((prev) => {
      const target = prev.find((o) => o.id === id);
      if (!target || target.paidAt !== null) return prev;
      const updated = prev.map((o) => (o.id === id ? { ...o, paidAt: new Date().toISOString() } : o));
      const alreadyHasNext = prev.some((o) => o.previousId === id);
      if (target.kind === "bill" && target.repeat !== "none" && !alreadyHasNext) {
        const next: Obligation = {
          id: newId(),
          kind: "bill",
          name: target.name,
          amountAgorot: target.amountAgorot,
          dueDate: nextDueDate(anchorDayOf(target, prev), target.dueDate, target.repeat),
          repeat: target.repeat,
          paidAt: null,
          previousId: target.id,
        };
        return [...updated, next];
      }
      return updated;
    });
  }, []);

  const value = useMemo<EntriesApi>(
    () => ({ obligations, transactions, save, remove, markDone }),
    [obligations, transactions, save, remove, markDone],
  );
  return <EntriesContext.Provider value={value}>{children}</EntriesContext.Provider>;
}

export function useEntries(): EntriesApi {
  const value = useContext(EntriesContext);
  if (!value) throw new Error("useEntries must be used inside EntriesProvider");
  return value;
}
