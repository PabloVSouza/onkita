import assert from "node:assert/strict";
import { test } from "node:test";
import { rankHits, readCover, splitNumber } from "../src/lib/coverText.ts";

const line = (text: string, height: number, top: number) => ({ text, height, top });

test("the largest text is the title, the next the author", () => {
  const cover = readCover([line("NEIL GAIMAN", 0.05, 0.8), line("GODS:", 0.12, 0.35), line("AMERICAN", 0.13, 0.2), line("The bestseller", 0.02, 0.05)]);
  assert.deepEqual([cover.title, cover.queries[1]], ["AMERICAN GODS", "AMERICAN GODS NEIL GAIMAN"]);
  assert.deepEqual([cover.isbn, cover.number], ["", ""]);
});

test("the hit that matches the cover comes first, even with a letter misread", () => {
  const lines = [line("William Gibson", 0.06, 0.1), line("NEUROMANCFR", 0.07, 0.5)];
  const hits = [["All Tomorrow's Parties", "William Gibson"], ["Neuromancer", "William Gibson · Ace"], ["Neuromancer study guide", "Someone Else"]];
  const ranked = rankHits(hits.map(([title, detail]) => ({ source: "", key: title, title, detail, year: null, coverUrl: "" })), lines, readCover(lines).title);
  assert.equal(ranked[0].title, "Neuromancer");
});

test("finds a valid ISBN and ignores a misread one", () => {
  const isbn = (text: string) => readCover([line(text, 0.02, 0.9)]).isbn;
  assert.equal(isbn("ISBN 978-85-457-0287-0"), "9788545702870");
  assert.equal(isbn("ISBN: 0-930289-23-4"), "0930289234");
  assert.deepEqual([isbn("978-85-457-0287-1"), isbn("0930289234")], ["", ""]);
});

test("a barcode's digits are an ISBN, never words or a number", () => {
  const cover = readCover([line("9780930289232", 0, 0), line("WATCHMEN", 0.1, 0.2)]);
  assert.deepEqual([cover.isbn, cover.number, cover.title], ["9780930289232", "", "WATCHMEN"]);
  assert.equal(readCover([line("7891234567895", 0, 0)]).isbn, "");
});

test("finds an issue's number, not a year or a price", () => {
  const number = (...texts: string[]) => readCover(texts.map((t, i) => line(t, 0.1, i / 10))).number;
  assert.equal(number("BATMAN", "#497"), "497");
  assert.equal(number("Turma da Mônica", "Nº 012"), "12");
  assert.equal(number("NARUTO", "7"), "7");
  assert.deepEqual([number("1984", "George Orwell"), number("X-MEN", "$1.25")], ["", ""]);
});

test("nothing to search for in a photo without words", () => assert.deepEqual(readCover([line("||", 0.1, 0)]).queries, []));

test("words and a number to search for", () => {
  assert.deepEqual(splitNumber("Batman: Knightfall #497"), { name: "Batman Knightfall", number: "497" });
  assert.deepEqual(splitNumber("1984"), { name: "1984", number: "" });
});
