import assert from "node:assert/strict";
import { test } from "node:test";
import { bodyOf, loadOf } from "../src/lib/estimate.ts";
import type { Item, Physical } from "../src/lib/types.ts";

const book = (over: Partial<Physical>): Physical => ({ format: "trade", paper: "", pages: null, heightMm: null, widthMm: null, thicknessMm: null, weightG: null, ...over });
const near = (got: number, want: number, share: number) => assert.ok(Math.abs(got - want) <= want * share, `${got} is not within ${share * 100}% of ${want}`);

test("what is known is kept", () => {
  const b = bodyOf(book({ heightMm: 300, thicknessMm: 31, weightG: 635 }));
  assert.deepEqual([b.heightMm, b.thicknessMm, b.weightG, b.weightKnown], [300, 31, 635, true]);
});

test("Watchmen, from its size and pages, weighs about what the scale says (635 g, 20 mm)", () => {
  const b = bodyOf(book({ pages: 334, heightMm: 257, widthMm: 168 }));
  near(b.weightG, 635, 0.15);
  near(b.thicknessMm, 20, 0.1);
  assert.equal(b.weightKnown, false);
});

test("hard covers weigh more and pages follow a measured thickness", () => {
  assert.ok(bodyOf(book({ format: "comicHardcover", pages: 200 })).weightG > bodyOf(book({ pages: 200 })).weightG + 100);
  assert.ok(bodyOf(book({ thicknessMm: 40 })).weightG > bodyOf(book({ thicknessMm: 20 })).weightG * 1.7);
});

test("a shelf adds up its books and finds those that don't fit", () => {
  const item = (over: Partial<Item>) => ({ ...book({}), ...over }) as Item;
  const load = loadOf([item({ weightG: 500, thicknessMm: 20 }), item({ weightG: 700, thicknessMm: 30, heightMm: 320 })], { id: "s", row: 0, col: 0, heightMm: 300, maxLoadG: null });
  assert.deepEqual([load.count, load.weightG, load.usedMm, load.tooBig.length], [2, 1200, 50, 1]);
});
