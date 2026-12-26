import { useState } from "react";
import { MapPin, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BookFields } from "@/components/books/BookFields";
import { CoverButton } from "@/components/books/CoverButton";
import { ConfirmButton } from "@/components/common";
import { Button, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui";
import { useAction, useCollection, usePlaceText } from "@/hooks";
import { api, bodyOf, spineText, weightText } from "@/lib";
import type { Item } from "@/lib";
import { useUi } from "@/stores";

/** A book of the collection: where it is, what it weighs, and its data to change. */
export function BookDialog({ item }: { item: Item }) {
  const { t } = useTranslation();
  const { close, find } = useUi();
  const { places } = useCollection();
  const { placeText } = usePlaceText();
  const [draft, setDraft] = useState(item);
  const save = useAction((book: Item) => api.saveItems([book]));
  const remove = useAction(() => api.deleteItems([item.id]));
  const place = item.shelfId ? places.get(item.shelfId) : undefined;
  const body = bodyOf(item);
  return (
    <DialogContent className="max-h-[92dvh] grid-rows-[1fr_auto] overflow-hidden sm:max-w-lg">
      <div className="-mx-4 min-h-0 space-y-4 overflow-y-auto px-4">
        <div className="flex gap-4">
          <CoverButton item={item} />
          <DialogHeader className="min-w-0 flex-1 gap-1.5 pr-8">
            <DialogTitle className="text-xl leading-tight font-semibold">{spineText(item)}</DialogTitle>
            <DialogDescription>{item.authors}</DialogDescription>
            <p className="text-brass tabular-nums">{weightText(body.weightG, body.weightKnown)}</p>
            <p className="text-xs">{place ? `${placeText(place)} · ${t("place.nth", { n: item.position + 1 })}` : placeText(undefined)}</p>
            {place && (
              <Button size="sm" variant="secondary" className="mt-1 w-fit" onClick={() => find(item.id, place.room.id, place.furniture.id)}>
                <MapPin /> {t("book.show")}
              </Button>
            )}
          </DialogHeader>
        </div>
        <BookFields item={draft} onChange={setDraft} />
        {item.source && <p className="text-xs text-muted-foreground">{t("book.source", { source: item.source })}</p>}
      </div>
      <DialogFooter className="flex-row justify-between sm:justify-between">
        <ConfirmButton
          title={t("book.deleteTitle", { title: spineText(item) })}
          text={t("book.deleteText")}
          action={t("common.delete")}
          onConfirm={() => remove.mutate(undefined, { onSuccess: close })}
        >
          <Trash2 /> {t("common.delete")}
        </ConfirmButton>
        <Button
          disabled={!draft.title.trim() || save.isPending}
          onClick={() => save.mutate({ ...draft, hasCover: item.hasCover }, { onSuccess: close })}
        >
          {t("common.save")}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
