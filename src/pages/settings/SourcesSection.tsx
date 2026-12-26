import { useTranslation } from "react-i18next";
import { inTauri } from "@/lib";

const SOURCES = [
  { id: "openLibrary", name: "Open Library", url: "https://openlibrary.org" },
  { id: "brasilApi", name: "BrasilAPI", url: "https://brasilapi.com.br" },
  { id: "comicsOrg", name: "Grand Comics Database (CC BY-SA 4.0)", url: "https://www.comics.org" },
] as const;

async function visit(url: string) {
  if (inTauri) await (await import("@tauri-apps/plugin-opener")).openUrl(url);
  else window.open(url, "_blank", "noreferrer");
}

/** The public databases the book data comes from. */
export function SourcesSection() {
  const { t } = useTranslation();
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold">{t("sources.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("sources.text")}</p>
      <ul className="space-y-2 text-sm">
        {SOURCES.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => visit(s.url)} className="font-medium text-brass underline-offset-4 outline-none hover:underline focus-visible:underline">
              {s.name}
            </button>
            <span className="block text-xs text-muted-foreground">{t(`sources.${s.id}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
