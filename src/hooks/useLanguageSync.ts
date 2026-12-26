import { useEffect } from "react";
import { i18n, resolveLanguage } from "@/i18n";
import { usePrefs } from "@/stores";

/** Applies the language chosen in Settings. */
export function useLanguageSync() {
  const wanted = usePrefs((s) => s.language);
  useEffect(() => {
    const language = resolveLanguage(wanted);
    i18n.changeLanguage(language);
    document.documentElement.lang = language;
  }, [wanted]);
}
