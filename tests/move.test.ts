import assert from "node:assert/strict";
import { test } from "node:test";
import { moveInState } from "../src/lib/move.ts";
import type { AppState, Item } from "../src/lib/types.ts";

const state = { version: "", rooms: [], furniture: [], items: ["a", "b", "c"].map((id, position) => ({ id, shelfId: "1", position }) as Item) } satisfies AppState;
const shelf = (s: AppState, id: string | null) =>
  s.items
    .filter((i) => i.shelfId === id)
    .sort((x, y) => x.position - y.position)
    .map((i) => i.id + i.position)
    .join(" ");

test("moves books as the back end does", () => {
  assert.equal(shelf(moveInState(state, ["a"], "1", 2), "1"), "b0 c1 a2");
  const moved = moveInState(state, ["c", "a"], "2", 0);
  assert.deepEqual([shelf(moved, "1"), shelf(moved, "2")], ["b0", "c0 a1"]);
  assert.equal(shelf(moveInState(moved, ["b"], null, 9), null), "b0");
});
