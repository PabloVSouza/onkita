import type { BookInfo, Item } from "@/lib/types";

export const BLANK: Item = {
  id: "", title: "", series: "", number: "", authors: "", publisher: "", year: null, isbn: "", format: "manga", paper: "", pages: null, heightMm: null,
  widthMm: null, thicknessMm: null, weightG: null, spineColor: "", source: "", sourceUrl: "", notes: "", hasCover: false, shelfId: null, position: 0,
};

/** A new book from what a database says. */
export function itemFrom({ coverUrl: _, ...info }: BookInfo, shelfId: string | null): Item {
  return { ...BLANK, ...info, shelfId };
}
