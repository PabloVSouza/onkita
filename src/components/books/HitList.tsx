import { useTranslation } from "react-i18next";
import type { BookHit } from "@/lib";

interface Props {
  hits: BookHit[];
  busy: boolean;
  onPick: (hit: BookHit) => void;
}

/** What a search found. */
export function HitList({ hits, busy, onPick }: Props) {
  const { t } = useTranslation();
  if (!hits.length) return <p className="py-6 text-center text-muted-foreground">{t("add.nothing")}</p>;
  return (
    <ul className="space-y-1">
      {hits.map((hit) => (
        <li key={hit.key + hit.title}>
          <button type="button" disabled={busy} onClick={() => onPick(hit)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left outline-none hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50">
            {hit.coverUrl && <img src={hit.coverUrl} alt="" loading="lazy" className="h-14 w-10 shrink-0 rounded-[2px] bg-black/20 object-cover" />}
            <span className="min-w-0">
              <span className="line-clamp-2 font-medium">{hit.title}</span>
              <span className="line-clamp-1 text-xs text-muted-foreground">{[hit.detail, hit.year && !hit.detail.includes(String(hit.year)) ? hit.year : ""].filter(Boolean).join(" · ")}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
