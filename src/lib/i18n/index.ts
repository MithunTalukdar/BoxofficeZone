import en, { type Dictionary } from "./dictionaries/en";
import { DEFAULT_LOCALE } from "./locales";
import de from "./dictionaries/de";
import fr from "./dictionaries/fr";
import zh from "./dictionaries/zh";
import es from "./dictionaries/es";
import ar from "./dictionaries/ar";
import ptBR from "./dictionaries/pt-BR";
import ja from "./dictionaries/ja";
import tr from "./dictionaries/tr";
import ko from "./dictionaries/ko";
import ru from "./dictionaries/ru";
import ms from "./dictionaries/ms";

export type { Dictionary };
export { DEFAULT_LOCALE, LOCALE_COOKIE, locales, isSupportedLocale } from "./locales";
export type { LocaleInfo } from "./locales";

export const dictionaries: Record<string, Dictionary> = {
  en,
  de,
  fr,
  zh,
  es,
  ar,
  "pt-BR": ptBR,
  ja,
  tr,
  ko,
  ru,
  ms,
};

export function getDictionary(locale: string): Dictionary {
  return dictionaries[locale] ?? en;
}

/**
 * Resolve a page-scoped dictionary map (`{ [locale]: T }`) for a given
 * locale, used by server components that read the locale cookie directly
 * (see `src/lib/i18n/pages/*`).
 */
export function pickPageDict<T>(pageDictionaries: Record<string, T>, locale: string): T {
  return pageDictionaries[locale] ?? pageDictionaries[DEFAULT_LOCALE];
}

