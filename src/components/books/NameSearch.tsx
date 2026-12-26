import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { HitList } from "@/components/books/HitList";
import { Button, Input } from "@/components/ui";
import { api, errorText } from "@/lib";
import type { BookHit, BookInfo } from "@/lib";

interface Props {
  /** books by title and author, or comic issues by series and number */
  of: "books" | "issues";
  onFound: (book: BookInfo) => void;
}

/** A search by name in a public database. */
export function NameSearch({ of, onFound }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const issues = of === "issues";
  const search = useMutation({ mutationFn: () => (issues ? api.searchIssues(name, number) : api.searchBooks(name)), networkMode: "always" });
  const pick = useMutation({ mutationFn: (hit: BookHit) => api.bookDetails(hit.source, hit.key), networkMode: "always", onSuccess: onFound });
  const error = search.error ?? pick.error;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        pick.reset();
        search.mutate();
      }}
    >
      <div className="flex gap-2">
        <Input autoFocus value={name} placeholder={t(issues ? "add.seriesName" : "add.titleOrAuthor")} aria-label={t(issues ? "add.seriesName" : "add.titleOrAuthor")} onChange={(e) => setName(e.target.value)} />
        {issues && <Input className="w-20" value={number} placeholder={t("book.number")} aria-label={t("book.number")} onChange={(e) => setNumber(e.target.value)} />}
        <Button type="submit" disabled={!name.trim() || (issues && !number.trim()) || search.isPending}>
          {t(search.isPending ? "add.looking" : "add.search")}
        </Button>
      </div>
      {error && <p className="text-destructive">{errorText(error)}</p>}
      {search.data && <HitList hits={search.data} busy={pick.isPending} onPick={(hit) => pick.mutate(hit)} />}
    </form>
  );
}
