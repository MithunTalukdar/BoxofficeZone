"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getDictionary, locales, DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, type Dictionary } from "@/lib/i18n";
import { currencyForLocale, dispatchCurrencyChange, writeCurrencyCookie } from "@/lib/display-currency";

function getByPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

type LanguageContextValue = {
  locale: string;
  dict: Dictionary;
  setLocale: (code: string) => void;
  t: (path: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: string;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState(
    isSupportedLocale(initialLocale) ? initialLocale : DEFAULT_LOCALE,
  );

  const applyDocumentAttrs = useCallback((code: string) => {
    const info = locales.find((l) => l.code === code);
    document.documentElement.lang = code;
    document.documentElement.dir = info?.dir === "rtl" ? "rtl" : "ltr";
  }, []);

  useEffect(() => {
    applyDocumentAttrs(locale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = useCallback(
    (code: string) => {
      if (!isSupportedLocale(code)) return;
      setLocaleState(code);
      document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=31536000; SameSite=Lax`;
      applyDocumentAttrs(code);
      // Sync display currency with the selected language (unsupported languages fall back to USD).
      const nextCurrency = currencyForLocale(code);
      writeCurrencyCookie(nextCurrency);
      dispatchCurrencyChange(nextCurrency, "locale");
    },
    [applyDocumentAttrs],
  );

  const dict = useMemo(() => getDictionary(locale), [locale]);

  const t = useCallback(
    (path: string) => {
      const value = getByPath(dict, path);
      if (typeof value === "string") return value;
      const fallback = getByPath(getDictionary(DEFAULT_LOCALE), path);
      return typeof fallback === "string" ? fallback : path;
    },
    [dict],
  );

  const value = useMemo(() => ({ locale, dict, setLocale, t }), [locale, dict, setLocale, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within a LanguageProvider");
  return ctx;
}

/**
 * For page-scoped dictionaries (a plain `{ [locale]: T }` map living next to
 * the page that uses it, e.g. `src/lib/i18n/pages/festivals`). Keeps each
 * page's strings independent of the shared core dictionary so pages can be
 * translated without touching `src/lib/i18n/dictionaries`.
 */
export function usePageDict<T>(dictionaries: Record<string, T>): T {
  const { locale } = useLanguage();
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}
