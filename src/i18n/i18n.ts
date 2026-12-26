// The app's texts (react-i18next). en.json is the reference: its keys are the typed keys
// (i18next.d.ts); every other file in locales/ follows it (scripts/check-locales.mjs), and a
// missing key falls back to English.
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const files = import.meta.glob<Record<string, unknown>>("/src/i18n/locales/*.json", { eager: true, import: "default" });
const resources = Object.fromEntries(Object.entries(files).map(([path, translation]) => [path.replace(/^.*\/(.+)\.json$/, "$1"), { translation }]));

/** The app's languages, by their own names (Settings). */
export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "es", name: "Español" },
  { code: "pt-BR", name: "Português (Brasil)" },
] as const;

/** A supported language for a code ("" = the system's), English otherwise. */
export function resolveLanguage(code: string): string {
  const base = (code || navigator.language || "en").toLowerCase().split(/[-_]/)[0];
  return LANGUAGES.find((l) => l.code.split("-")[0] === base)?.code ?? "en";
}

i18n.use(initReactI18next).init({ resources, lng: "en", fallbackLng: "en", interpolation: { escapeValue: false }, returnNull: false });

export { i18n };
