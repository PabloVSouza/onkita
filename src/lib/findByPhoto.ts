import { api } from "@/lib/api";
import { rankHits, readCover, splitNumber } from "@/lib/coverText";
import type { BookHit, BookInfo } from "@/lib/types";

export interface PhotoResult {
  /** found by the ISBN in the photo */
  book?: BookInfo;
  /** what was searched for, to correct it */
  text: string;
  hits: BookHit[];
}

const MAX_HITS = 20;

/** Books by words, and comic issues too when they end in a number ("Batman #497"). */
export async function searchWords(text: string): Promise<BookHit[]> {
  const { name, number } = splitNumber(text);
  if (!name) return [];
  const [issues, books] = await Promise.allSettled([
    number ? api.searchIssues(name, number) : Promise.resolve([]),
    // capitals would make "AND" and "OR" part of the search's grammar
    api.searchBooks(name.toLowerCase()),
  ]);
  const hits = [issues, books].flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (!hits.length && books.status === "rejected") throw books.reason;
  return hits;
}

/** The book in a photo (JPEG in base64): by its ISBN when it shows, or by the words on it. */
export async function findByPhoto(photo: string): Promise<PhotoResult> {
  const lines = await api.readText(photo);
  const { isbn, number, title, queries } = readCover(lines);
  if (isbn) {
    try {
      return { book: await api.lookupCode(isbn), text: isbn, hits: [] };
    } catch (e) {
      // not in the databases: the words may still find another edition
      if (String(e instanceof Error ? e.message : e) !== "notFound") throw e;
    }
  }
  if (!queries.length) throw new Error("noText");
  // only the title goes to the comics database; the other tries are for books
  const text = number ? `${title} #${number}` : title;
  const replies = await Promise.allSettled([text, ...queries.filter((q) => q !== title)].map(searchWords));
  const hits = replies.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const failed = replies.find((r) => r.status === "rejected");
  if (!hits.length && failed) throw failed.reason;
  const different = [...new Map(hits.map((hit) => [hit.source + hit.key, hit])).values()];
  return { text, hits: rankHits(different, lines, title).slice(0, MAX_HITS) };
}
