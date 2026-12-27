import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { BackHandler } from "react-native";
import type { EditTarget, EntryDraft } from "../lib/types";

export type Tab = "home" | "history" | "plan" | "assistant";
export type DebtsTab = "bills" | "debts" | "owed";

/** Screens that open on top of the tabs. */
export type Route =
  | { name: "form"; editing?: EditTarget; prefill?: Partial<EntryDraft> }
  | { name: "billsDebts"; tab?: DebtsTab }
  | { name: "subscriptions" }
  | { name: "forecast" }
  | { name: "account" }
  | { name: "contact" }
  | { name: "sms" }
  | { name: "goal"; editing?: string };

/** Translation key of a short confirmation, for example "form.saved". */
export type NoticeKey =
  | "form.saved"
  | "form.deleted"
  | "notice.goalSaved"
  | "notice.goalDeleted"
  | "notice.paid"
  | "notice.received"
  | "notice.paidNext"
  | "notice.receivedNext";

type NoticeParams = Record<string, string>;

interface NavState {
  tab: Tab;
  /** The screen on top, or null when a tab is showing. */
  route: Route | null;
  notice: NoticeKey | null;
  /** Values for the placeholders in the notice text. */
  noticeParams: NoticeParams | undefined;
  /** What the notice's Undo button does, or null when there is nothing to undo. */
  undo: (() => void) | null;
  setTab: (tab: Tab) => void;
  push: (route: Route) => void;
  /** Close the top screen. */
  pop: () => void;
  /** Show a short confirmation at the bottom. It disappears by itself. */
  flash: (notice: NoticeKey, undo?: () => void, params?: NoticeParams) => void;
}

const NavContext = createContext<NavState | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<Tab>("home");
  const [stack, setStack] = useState<Route[]>([]);
  const [shown, setShown] = useState<{ notice: NoticeKey; undo: (() => void) | null; params?: NoticeParams } | null>(
    null,
  );

  const setTab = useCallback((next: Tab) => {
    setTabState(next);
    setStack([]);
  }, []);
  const push = useCallback((route: Route) => setStack((prev) => [...prev, route]), []);
  const pop = useCallback(() => setStack((prev) => prev.slice(0, -1)), []);
  const flash = useCallback((notice: NoticeKey, undo?: () => void, params?: NoticeParams) => {
    const close = undo
      ? () => {
          setShown(null);
          undo();
        }
      : null;
    setShown({ notice, undo: close, params });
  }, []);

  useEffect(() => {
    if (!shown) return;
    // Long enough to read and reach the Undo button.
    const timer = setTimeout(() => setShown(null), shown.undo ? 7000 : 2500);
    return () => clearTimeout(timer);
  }, [shown]);

  // Android back button: close the top screen, then go back to Home, then leave the app.
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (stack.length > 0) {
        setStack((prev) => prev.slice(0, -1));
        return true;
      }
      if (tab !== "home") {
        setTabState("home");
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [stack.length, tab]);

  const value = useMemo<NavState>(
    () => ({ tab, route: stack[stack.length - 1] ?? null, notice: shown?.notice ?? null, noticeParams: shown?.params, undo: shown?.undo ?? null, setTab, push, pop, flash }),
    [tab, stack, shown, setTab, push, pop, flash],
  );
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): NavState {
  const value = useContext(NavContext);
  if (!value) throw new Error("useNav must be used inside NavProvider");
  return value;
}
