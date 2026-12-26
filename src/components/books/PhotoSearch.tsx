import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Camera, ImageIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { HitList } from "@/components/books/HitList";
import { PhotoButton } from "@/components/books/PhotoButton";
import { Button, Input } from "@/components/ui";
import { api, errorText, findByPhoto, isAndroid, preparePhoto, searchWords } from "@/lib";
import type { BookHit, BookInfo } from "@/lib";

/** A book by a photo of its cover, read on the device. What was read can be corrected. */
export function PhotoSearch({ onFound }: { onFound: (book: BookInfo) => void }) {
  const { t } = useTranslation();
  const [photo, setPhoto] = useState("");
  const [text, setText] = useState("");
  const [hits, setHits] = useState<BookHit[] | null>(null);
  const read = useMutation({
    networkMode: "always",
    mutationFn: async (file: File) => {
      setHits(null);
      setText("");
      const data = await preparePhoto(file);
      setPhoto(`data:image/jpeg;base64,${data}`);
      return findByPhoto(data);
    },
    onSuccess: (found) => {
      if (found.book) return onFound(found.book);
      setText(found.text);
      setHits(found.hits);
    },
  });
  const search = useMutation({ networkMode: "always", mutationFn: () => searchWords(text), onSuccess: setHits });
  const pick = useMutation({
    networkMode: "always",
    mutationFn: (hit: BookHit) => api.bookDetails(hit.source, hit.key),
    // the photo is the cover when the database has none
    onSuccess: (book) => onFound({ ...book, coverUrl: book.coverUrl || photo }),
  });
  const error = read.error ?? search.error ?? pick.error;
  const busy = read.isPending || search.isPending;
  const start = (file: File) => {
    search.reset();
    pick.reset();
    read.mutate(file);
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-3">
        {photo && <img src={photo} alt="" className="h-24 max-w-24 shrink-0 rounded-sm object-contain" />}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {isAndroid && <PhotoButton camera icon={Camera} label={t("photo.take")} disabled={busy} onPhoto={start} />}
          <PhotoButton icon={ImageIcon} label={t("photo.choose")} disabled={busy} onPhoto={start} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{t("photo.hint")}</p>
      {read.isPending && <p role="status">{t("photo.reading")}</p>}
      {hits && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            pick.reset();
            search.mutate();
          }}
        >
          <Input value={text} aria-label={t("photo.words")} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" disabled={!text.trim() || busy}>
            {t(search.isPending ? "add.looking" : "add.search")}
          </Button>
        </form>
      )}
      {error && <p className="text-destructive">{errorText(error)}</p>}
      {hits && !busy && <HitList hits={hits} busy={pick.isPending} onPick={(hit) => pick.mutate(hit)} />}
    </div>
  );
}
