import assert from "node:assert/strict";
import { test } from "node:test";
import { COLOR_NAMES, colorName, countValues, authorsOf, filterItems, NO_FILTERS } from "../src/lib/filter.ts";
import type { Item } from "../src/lib/types.ts";

const book = (over: Partial<Item>): Item => ({ title: "", series: "", number: "", authors: "", publisher: "", isbn: "", notes: "", year: null, format: "trade", spineColor: "#c8372d", ...over }) as Item;
const books = [
  book({ id: "a", title: "Persépolis", authors: "Marjane Satrapi", spineColor: "#b01c22" }),
  book({ id: "b", title: "Good Omens", authors: "Terry Pratchett, Neil Gaiman", publisher: "Gollancz", isbn: "978-0-575-04800-3", format: "paperback", spineColor: "#101010" }),
  book({ id: "c", title: "Sandman", series: "Sandman", authors: "NEIL GAIMAN", publisher: "Vertigo", spineColor: "#22407a", shelfId: "s" }),
];
const find = (part: object) => filterItems(books, { ...NO_FILTERS, ...part }, (i) => (i.shelfId ? "room" : undefined)).map((i) => i.id).join("");

test("filters alone and together", () => {
  assert.equal(find({}), "abc");
  assert.equal(find({ text: "persepolis satrapi" }), "a");
  assert.equal(find({ text: "9780575048003" }), "b");
  assert.equal(find({ author: "Neil Gaiman" }), "bc");
  assert.equal(find({ author: "Neil Gaiman", format: "paperback" }), "b");
  assert.deepEqual([find({ color: "red" }), find({ color: "black" }), find({ color: "blue" })], ["a", "b", "c"]);
  assert.deepEqual([find({ where: "room" }), find({ where: "none" })], ["c", "ab"]);
  assert.equal(find({ series: "sandman", publisher: "vertigo" }), "c");
});

test("colors get the name a person would use", () => {
  for (const [name, hex] of Object.entries(COLOR_NAMES)) assert.equal(colorName(hex), name, hex);
  assert.deepEqual(["#ffffff", "#000000", "#d8ccb0", "#ffd400", "#5c3a1e", "#0b2a5b", "#2f6f86"].map(colorName), ["white", "black", "white", "yellow", "brown", "blue", "blue"]);
});

test("counts authors one by one, whatever their capitals", () => {
  assert.deepEqual(countValues(books, authorsOf).map((v) => [v.value, v.count]), [["Marjane Satrapi", 1], ["Neil Gaiman", 2], ["Terry Pratchett", 1]]);
});
