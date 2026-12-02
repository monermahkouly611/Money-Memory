import type { GoalInput } from "@money-memory/shared";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { planApi } from "../api/client";
import type { Budget, Category, Goal } from "../lib/types";
import { useFailAlert } from "./useFailAlert";

interface PlanState {
  budgets: Budget[];
  goals: Goal[];
  loading: boolean;
  loadError: boolean;
  retry: () => void;
  /** Sets the monthly limit of a category. */
  setLimit: (category: Category, limitAgorot: number) => Promise<boolean>;
  clearLimit: (category: Category) => Promise<boolean>;
  saveGoal: (input: GoalInput, id?: string) => Promise<boolean>;
  removeGoal: (id: string) => Promise<boolean>;
  /** Moves money into a goal (positive) or back out (negative). */
  moveMoney: (id: string, deltaAgorot: number) => Promise<boolean>;
}

const PlanContext = createContext<PlanState | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const fail = useFailAlert();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    Promise.all([planApi.listBudgets(), planApi.listGoals()])
      .then(([b, g]) => {
        setBudgets(b);
        setGoals(g);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setLimit = useCallback(
    async (category: Category, limitAgorot: number) => {
      try {
        const saved = await planApi.setBudget(category, { limitAgorot });
        setBudgets((prev) =>
          prev.some((b) => b.category === category)
            ? prev.map((b) => (b.category === category ? saved : b))
            : [...prev, saved],
        );
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail],
  );

  const clearLimit = useCallback(
    async (category: Category) => {
      try {
        await planApi.deleteBudget(category);
        setBudgets((prev) => prev.filter((b) => b.category !== category));
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail],
  );

  const saveGoal = useCallback(
    async (input: GoalInput, id?: string) => {
      try {
        const saved = id ? await planApi.updateGoal(id, input) : await planApi.createGoal(input);
        setGoals((prev) => (prev.some((g) => g.id === saved.id) ? prev.map((g) => (g.id === saved.id ? saved : g)) : [...prev, saved]));
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail],
  );

  const removeGoal = useCallback(
    async (id: string) => {
      try {
        await planApi.deleteGoal(id);
        setGoals((prev) => prev.filter((g) => g.id !== id));
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail],
  );

  const moveMoney = useCallback(
    async (id: string, deltaAgorot: number) => {
      try {
        const saved = await planApi.deposit(id, { amountAgorot: deltaAgorot });
        setGoals((prev) => prev.map((g) => (g.id === saved.id ? saved : g)));
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    [fail],
  );

  const value = useMemo<PlanState>(
    () => ({ budgets, goals, loading, loadError, retry: load, setLimit, clearLimit, saveGoal, removeGoal, moveMoney }),
    [budgets, goals, loading, loadError, load, setLimit, clearLimit, saveGoal, removeGoal, moveMoney],
  );
  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanState {
  const value = useContext(PlanContext);
  if (!value) throw new Error("usePlan must be used inside PlanProvider");
  return value;
}
