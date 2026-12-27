import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { entriesApi } from "../api/client";
import {
  isObligationKind,
  type EditTarget,
  type EntryDraft,
  type Obligation,
  type Transaction,
} from "../lib/types";
import { useFailAlert } from "./useFailAlert";

interface EntriesApi {
  obligations: Obligation[];
  transactions: Transaction[];
  loading: boolean;
  /** True when the first load failed; the screens show a retry button. */
  loadError: boolean;
  retry: () => void;
  /** Each action resolves to true when the server accepted it; failures already showed an alert. */
  save: (draft: EntryDraft, editing?: EditTarget) => Promise<boolean>;
  remove: (target: EditTarget) => Promise<boolean>;
  /** Marks a subscription cancelled, or brings it back (Undo). */
  cancelSubscription: (id: string) => Promise<boolean>;
  restoreSubscription: (id: string) => Promise<boolean>;
  /**
   * Marks a bill as paid or a debt as received. The server creates the next bill of a repeating bill, returned as
   * `next`. Resolves to null when it failed.
   */
  markDone: (id: string) => Promise<{ next: Obligation | null } | null>;
  /** Puts a bill back to unpaid and removes the next bill it created. */
  undoDone: (id: string) => Promise<boolean>;
}

const EntriesContext = createContext<EntriesApi | null>(null);

function byDueDate(a: Obligation, b: Obligation): number {
  return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0;
}

export function EntriesProvider({ children }: { children: ReactNode }) {
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const fail = useFailAlert();

  const reload = useCallback(async () => {
    const [o, tx] = await Promise.all([entriesApi.listObligations(), entriesApi.listTransactions()]);
    setObligations(o);
    setTransactions(tx);
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    reload()
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, [reload]);

  // Load once after sign-in; the screens offer a retry if it fails.
  useEffect(() => {
    load();
  }, [load]);

  const remove = useCallback(
    async (target: EditTarget) => {
      try {
        if (target.source === "obligation") {
          await entriesApi.deleteObligation(target.id);
          setObligations((prev) =>
            prev
              .filter((o) => o.id !== target.id)
              .map((o) => (o.previousId === target.id ? { ...o, previousId: null } : o)),
          );
        } else {
          await entriesApi.deleteTransaction(target.id);
          setTransactions((prev) => prev.filter((x) => x.id !== target.id));
        }
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail],
  );

  const save = useCallback(
    async (draft: EntryDraft, editing?: EditTarget) => {
      try {
        const wantsObligation = isObligationKind(draft.kind);
        const sameSource = editing !== undefined && (editing.source === "obligation") === wantsObligation;
        // Changing between a bill/debt and income/spending means a new entry. It is created first and the old one is
        // deleted after, so a lost connection in between can never lose the entry.
        const existingId = editing && sameSource ? editing.id : undefined;

        if (isObligationKind(draft.kind)) {
          const isDebt = draft.kind === "i_owe" || draft.kind === "owed_to_me";
          const hasPlan = isDebt && draft.installmentTotal !== null && draft.installmentNumber !== null;
          const repeatsOnItsOwn = draft.kind === "bill" || draft.kind === "subscription";
          const input = {
            kind: draft.kind,
            name: draft.name,
            amountAgorot: draft.amountAgorot,
            dueDate: draft.date,
            repeat: hasPlan ? ("monthly" as const) : repeatsOnItsOwn ? draft.repeat : ("none" as const),
            installmentNumber: hasPlan ? draft.installmentNumber : null,
            installmentTotal: hasPlan ? draft.installmentTotal : null,
          };
          const saved = existingId
            ? await entriesApi.updateObligation(existingId, input)
            : await entriesApi.createObligation(input);
          setObligations((prev) =>
            (prev.some((o) => o.id === saved.id) ? prev.map((o) => (o.id === saved.id ? saved : o)) : [...prev, saved]).sort(byDueDate),
          );
        } else {
          const input = {
            type: draft.kind,
            name: draft.name,
            amountAgorot: draft.amountAgorot,
            date: draft.date,
            category: draft.kind === "expense" ? draft.category : ("other" as const),
          };
          const saved = existingId
            ? await entriesApi.updateTransaction(existingId, input)
            : await entriesApi.createTransaction(input);
          setTransactions((prev) =>
            prev.some((x) => x.id === saved.id) ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev],
          );
        }
        if (editing && !sameSource) return await remove(editing);
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail, remove],
  );

  const replaceObligation = useCallback((saved: Obligation) => {
    setObligations((prev) => prev.map((o) => (o.id === saved.id ? saved : o)));
  }, []);

  const cancelSubscription = useCallback(
    async (id: string) => {
      try {
        replaceObligation(await entriesApi.cancelSubscription(id));
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail, replaceObligation],
  );

  const restoreSubscription = useCallback(
    async (id: string) => {
      try {
        replaceObligation(await entriesApi.restoreSubscription(id));
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail, replaceObligation],
  );

  const markDone = useCallback(
    async (id: string) => {
      try {
        const { done, next } = await entriesApi.markDone(id);
        setObligations((prev) => {
          const updated = prev.map((o) => (o.id === done.id ? done : o));
          return next && !updated.some((o) => o.id === next.id) ? [...updated, next].sort(byDueDate) : updated;
        });
        return { next };
      } catch (error) {
        fail(error);
        return null;
      }
    },
    [fail],
  );

  const undoDone = useCallback(
    async (id: string) => {
      try {
        const { item, removedId } = await entriesApi.undoDone(id);
        setObligations((prev) => prev.filter((o) => o.id !== removedId).map((o) => (o.id === item.id ? item : o)));
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail],
  );

  const value = useMemo<EntriesApi>(
    () => ({
      obligations,
      transactions,
      loading,
      loadError,
      retry: load,
      save,
      remove,
      markDone,
      undoDone,
      cancelSubscription,
      restoreSubscription,
    }),
    [obligations, transactions, loading, loadError, load, save, remove, markDone, undoDone, cancelSubscription, restoreSubscription],
  );
  return <EntriesContext.Provider value={value}>{children}</EntriesContext.Provider>;
}

export function useEntries(): EntriesApi {
  const value = useContext(EntriesContext);
  if (!value) throw new Error("useEntries must be used inside EntriesProvider");
  return value;
}
