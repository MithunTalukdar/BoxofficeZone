export type LocaleInfo = {
  code: string;
  /** English name of the language, used for a11y and fallbacks. */
  label: string;
  /** Name of the language written in itself, shown in the picker. */
  native: string;
  dir?: "rtl";
};

export const locales: LocaleInfo[] = [
  { code: "en", label: "English", native: "English (Default)" },
  { code: "de", label: "German", native: "Deutsch" },
  { code: "fr", label: "French", native: "Français" },
  { code: "zh", label: "Mandarin Chinese", native: "中文（普通话）" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "ar", label: "Arabic", native: "العربية", dir: "rtl" },
  { code: "pt-BR", label: "Portuguese (Brazilian)", native: "Português (Brasil)" },
  { code: "ja", label: "Japanese", native: "日本語" },
  { code: "tr", label: "Turkish", native: "Türkçe" },
  { code: "ko", label: "Korean", native: "한국어" },
  { code: "ru", label: "Russian", native: "Русский" },
  { code: "ms", label: "Malay", native: "Bahasa Melayu" },
];

export const DEFAULT_LOCALE = "en";
export const LOCALE_COOKIE = "boz_locale";

export function isSupportedLocale(code: string | undefined | null): boolean {
  if (!code) return false;
  return locales.some((l) => l.code === code);
}
