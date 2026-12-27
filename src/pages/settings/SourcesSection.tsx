import { useTranslation } from "react-i18next";
import { openLink } from "@/lib";

const SOURCES = [
  { id: "openLibrary", name: "Open Library", url: "https://openlibrary.org" },
  { id: "brasilApi", name: "BrasilAPI", url: "https://brasilapi.com.br" },
  { id: "inventaire", name: "Inventaire", url: "https://inventaire.io" },
  { id: "germany", name: "Deutsche Nationalbibliothek", url: "https://www.dnb.de" },
  { id: "france", name: "Bibliothèque nationale de France (Licence Ouverte)", url: "https://catalogue.bnf.fr" },
  { id: "italy", name: "OPAC SBN (CC BY 3.0)", url: "https://opac.sbn.it" },
  { id: "norway", name: "BIBSYS, Sikt (NLOD 2.0)", url: "https://sikt.no" },
  { id: "poland", name: "Biblioteka Narodowa", url: "https://data.bn.org.pl" },
  { id: "portugal", name: "PORBASE, Biblioteca Nacional de Portugal", url: "https://porbase.bnportugal.gov.pt" },
  { id: "spain", name: "Biblioteca Nacional de España", url: "https://www.bne.es" },
  { id: "sweden", name: "Libris, Kungliga biblioteket", url: "https://libris.kb.se" },
  { id: "switzerland", name: "swisscovery", url: "https://swisscovery.slsp.ch" },
  { id: "comicsOrg", name: "Grand Comics Database (CC BY-SA 4.0)", url: "https://www.comics.org" },
] as const;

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
            <button type="button" onClick={() => void openLink(s.url)} className="font-medium text-brass underline-offset-4 outline-none hover:underline focus-visible:underline">
              {s.name}
            </button>
            <span className="block text-xs text-muted-foreground">{t(`sources.${s.id}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
