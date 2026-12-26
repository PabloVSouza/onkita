import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ItemCover } from "@/components/common";
import { Button } from "@/components/ui";
import { usePlaceText, type Place } from "@/hooks";
import { bodyOf, spineText, weightText } from "@/lib";
import type { Item } from "@/lib";
import { useUi } from "@/stores";

/** A book in the list: what it is, where it is and what it weighs. */
export function BookLine({ item, place }: { item: Item; place: Place | undefined }) {
  const { t } = useTranslation();
  const { open, find } = useUi();
  const { placeText } = usePlaceText();
  const body = bodyOf(item);
  return (
    <li className="flex items-center gap-2 border-b border-white/[0.06] [contain-intrinsic-size:auto_72px] [content-visibility:auto]">
      <button type="button" onClick={() => open({ kind: "book", id: item.id })} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left outline-none hover:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-ring">
        <ItemCover item={item} className="w-9 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 text-sm font-medium">{spineText(item)}</span>
          <span className="line-clamp-1 text-xs text-muted-foreground">{item.authors || item.publisher}</span>
          <span className="line-clamp-1 text-xs text-teal">{placeText(place)}</span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{weightText(body.weightG, body.weightKnown)}</span>
      </button>
      {place && (
        <Button variant="ghost" size="icon" aria-label={t("book.show")} title={t("book.show")} onClick={() => find(item.id, place.room.id, place.furniture.id)}>
          <MapPin />
        </Button>
      )}
    </li>
  );
}
