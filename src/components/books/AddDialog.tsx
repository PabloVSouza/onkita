import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BookFields } from "@/components/books/BookFields";
import { CodeSearch } from "@/components/books/CodeSearch";
import { NameSearch } from "@/components/books/NameSearch";
import { PhotoSearch } from "@/components/books/PhotoSearch";
import { Cover } from "@/components/common";
import { Button, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import { useAddItems } from "@/hooks";
import { BLANK, canReadPhotos, itemFrom } from "@/lib";
import type { BookInfo, Item } from "@/lib";
import { usePrefs, useUi } from "@/stores";

type Way = "code" | "photo" | "books" | "issues" | "hand";

/** Adding books: found by code, photo or name, or written by hand, then checked and put on a shelf. */
export function AddDialog({ shelfId }: { shelfId: string | null }) {
  const { t } = useTranslation();
  const close = useUi((s) => s.close);
  const lastShelfId = usePrefs((s) => s.lastShelfId);
  const place = shelfId ?? lastShelfId;
  const [way, setWay] = useState<Way>("code");
  const [draft, setDraft] = useState<Item | null>(null);
  const [coverUrl, setCoverUrl] = useState("");
  const add = useAddItems();
  const found = (book: BookInfo) => {
    setDraft(itemFrom(book, draft?.shelfId ?? place));
    setCoverUrl(book.coverUrl);
  };
  const choose = (next: Way) => {
    setWay(next);
    setCoverUrl("");
    setDraft(next === "hand" ? { ...BLANK, shelfId: place } : null);
  };
  const save = (then: () => void) => draft && add.mutate({ item: draft, coverUrl }, { onSuccess: then });
  return (
    <DialogContent className="max-h-[92dvh] grid-rows-[auto_1fr_auto] overflow-hidden sm:max-w-lg">
      <DialogHeader>
        <DialogTitle className="text-xl font-semibold">{t("add.title")}</DialogTitle>
        <DialogDescription>{t("add.text")}</DialogDescription>
      </DialogHeader>
      <Tabs value={way} onValueChange={(v) => choose(v as Way)} className="-mx-4 min-h-0 gap-4 overflow-y-auto px-4 pb-1">
        <TabsList className="w-full shrink-0">
          <TabsTrigger value="code">{t("add.code")}</TabsTrigger>
          {canReadPhotos && <TabsTrigger value="photo">{t("photo.title")}</TabsTrigger>}
          <TabsTrigger value="books">{t("add.books")}</TabsTrigger>
          <TabsTrigger value="issues">{t("add.issues")}</TabsTrigger>
          <TabsTrigger value="hand">{t("add.hand")}</TabsTrigger>
        </TabsList>
        {!draft && (
          <>
            <TabsContent value="code">
              <CodeSearch onFound={found} />
            </TabsContent>
            <TabsContent value="photo">
              <PhotoSearch onFound={found} />
            </TabsContent>
            <TabsContent value="books">
              <NameSearch of="books" onFound={found} />
            </TabsContent>
            <TabsContent value="issues">
              <NameSearch of="issues" onFound={found} />
            </TabsContent>
          </>
        )}
        {draft && (
          <div className="space-y-4">
            {way !== "hand" && (
              <div className="flex items-center gap-3">
                <Cover item={draft} src={coverUrl || null} className="w-14" />
                <p className="text-xs text-muted-foreground">{t("add.check", { source: draft.source })}</p>
              </div>
            )}
            <BookFields item={draft} onChange={setDraft} />
          </div>
        )}
      </Tabs>
      {draft && (
        <DialogFooter className="flex-row justify-end">
          <Button variant="secondary" disabled={!draft.title.trim() || add.isPending} onClick={() => save(() => setDraft(way === "hand" ? { ...BLANK, format: draft.format, shelfId: draft.shelfId } : null))}>
            {t("add.next")}
          </Button>
          <Button disabled={!draft.title.trim() || add.isPending} onClick={() => save(close)}>
            {t("add.save")}
          </Button>
        </DialogFooter>
      )}
    </DialogContent>
  );
}
