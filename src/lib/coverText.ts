// What to search for, from the text read on a cover.
import { plain } from "@/lib/filter";
import type { BookHit, TextLine } from "@/lib/types";

export interface CoverText {
  /** a valid ISBN printed on it, or "" */
  isbn: string;
  /** an issue's number, or "" */
  number: string;
  /** the largest text */
  title: string;
  /** searches to try */
  queries: string[];
}

function validIsbn(digits: string): boolean {
  const n = [...digits].map((c) => (/x/i.test(c) ? 10 : Number(c)));
  if (n.length === 13) return n.reduce((sum, d, i) => sum + d * (i % 2 ? 3 : 1), 0) % 10 === 0;
  return n.length === 10 && n.reduce((sum, d, i) => sum + d * (10 - i), 0) % 11 === 0;
}

function findIsbn(text: string): string {
  const long = text.match(/97[89](?:[\s-]*\d){10}/g) ?? [];
  // ten digits could be anything, unless it says ISBN before them
  const short = [...text.matchAll(/ISBN\D{0,6}((?:\d[\s-]*){9}[\dXx])/gi)].map((m) => m[1]);
  return [...long, ...short].map((code) => code.replace(/[\s-]/g, "")).find(validIsbn) ?? "";
}

/** "#497", "Nº 12", "Vol. 3"; or a number alone on its line, when it isn't a year. */
function findNumber(lines: string[]): string {
  for (const line of lines) {
    const marked = line.match(/(?:#|\bn[º°.]\s?|\bno\.\s?|\bvol(?:ume)?\.?\s|\bissue\s)\s*(\d{1,4})\b/i);
    if (marked) return String(Number(marked[1]));
  }
  const alone = lines.find((line) => /^\d{1,3}$/.test(line.trim()));
  return alone ? String(Number(alone)) : "";
}

/** Only words: signs mean something to the search engines. */
const words = (text: string) =>
  text
    .replace(/[^\p{L}\p{M}\p{N}'’]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const TITLE_SHARE = 0.55;

export function readCover(lines: TextLine[]): CoverText {
  const isbn = findIsbn(lines.map((l) => l.text).join("\n"));
  const number = findNumber(lines.map((l) => l.text));
  const worded = lines.map((l) => ({ ...l, text: words(l.text) })).filter((l) => /\p{L}{3}/u.test(l.text));
  const bySize = [...worded].sort((a, b) => b.height - a.height);
  const tallest = bySize[0]?.height ?? 0;
  const text = (some: TextLine[]) =>
    [...some]
      .sort((a, b) => a.top - b.top)
      .map((l) => l.text)
      .join(" ");
  // the title is the largest text, often on more than one line; the author's name comes next
  const title = bySize.filter((l) => l.height >= tallest * TITLE_SHARE).slice(0, 4);
  const rest = bySize.slice(title.length, title.length + 3);
  const tries = [title, ...rest.slice(0, 2).map((l) => [...title, l]), ...bySize.slice(0, 3).map((l) => [l])];
  return { isbn, number, title: text(title), queries: [...new Set(tries.map(text))].filter(Boolean).slice(0, 5) };
}

const tokens = (text: string) => words(plain(text)).split(" ").filter((w) => w.length > 1);

/** The same word, or a long one with a letter misread. */
function alike(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  return Math.max(a.length, b.length) - start - end <= 1;
}

const share = (some: string[], all: string[]) => (some.length ? some.filter((w) => all.some((o) => alike(w, o))).length / some.length : 0);

/** The hits, best match first: their title and authors are on the cover, and the cover's
 *  largest words are in them. */
export function rankHits(hits: BookHit[], lines: TextLine[], title: string): BookHit[] {
  const cover = lines.flatMap((l) => tokens(l.text));
  const large = tokens(title);
  const score = (hit: BookHit) => {
    const name = tokens(hit.title);
    const about = tokens(hit.detail);
    return share(name, cover) + share(about, cover) + 2 * share(large, [...name, ...about]);
  };
  return hits
    .map((hit) => ({ hit, points: score(hit) }))
    .sort((a, b) => b.points - a.points)
    .map(({ hit }) => hit);
}

/** "Batman #497" as a name and a number. */
export function splitNumber(text: string): { name: string; number: string } {
  const found = text.match(/^(.*?)\s*#\s*(\d+)\s*$/);
  return found ? { name: words(found[1]), number: found[2] } : { name: words(text), number: "" };
}
