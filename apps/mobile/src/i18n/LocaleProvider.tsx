import type { Locale } from "@money-memory/shared";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { readSetting, writeSetting } from "../lib/storage";
import { DEFAULT_LOCALE, LOCALES, isRtlLocale, translate } from "./index";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  rtl: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  useEffect(() => {
    void readSetting("mm.locale").then((saved) => {
      const known = LOCALES.find((code) => code === saved);
      if (known) setLocaleState(known);
    });
  }, []);
  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    void writeSetting("mm.locale", next);
  }, []);
  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale],
  );
  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, rtl: isRtlLocale(locale), t }),
    [locale, setLocale, t],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside LocaleProvider");
  return value;
}
