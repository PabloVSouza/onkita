import assert from "node:assert/strict";
import { test } from "node:test";
import { strainOf } from "../src/lib/strain.ts";
import type { Furniture, Item } from "../src/lib/types.ts";

const shelf = (id: string, maxLoadG: number | null) => ({ id, row: 0, col: 0, heightMm: 300, maxLoadG });
const piece = (maxLoadG: number | null, a: number | null, b: number | null) => ({ maxLoadG, shelves: [shelf("a", a), shelf("b", b)] }) as Furniture;
const books = (a: number, b: number) => new Map([["a", [{ weightG: a } as Item]], ["b", [{ weightG: b } as Item]]]);

test("a shelf over its limit", () => {
  const s = strainOf(piece(null, 5000, 5000), books(5001, 100));
  assert.deepEqual([s.level, s.over.map((x) => x.id), s.whole], ["over", ["a"], null]);
});

test("each shelf holds, the whole piece doesn't", () => {
  const s = strainOf(piece(9000, 5000, 5000), books(4000, 5000 + 1 - 1));
  assert.deepEqual([s.level, s.over.length], ["near", 0]);
  assert.equal(strainOf(piece(8000, null, null), books(4000, 5000)).level, "over");
});

test("near the limit, and no limit at all", () => {
  assert.equal(strainOf(piece(null, 1000, null), books(900, 9e6)).level, "near");
  assert.equal(strainOf(piece(null, null, null), books(9e6, 9e6)).level, "ok");
});
