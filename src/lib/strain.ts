// How close shelves and furniture are to the weight they hold. A limit that isn't known never
// warns.
import { loadOf } from "@/lib/estimate";
import type { Furniture, Item, Shelf } from "@/lib/types";

/** From here on it is "near the limit": weights are estimates, so there has to be a margin. */
export const NEAR = 0.85;

export type Level = "ok" | "near" | "over";
export const levelOf = (strain: number | null): Level => (strain === null || strain < NEAR ? "ok" : strain > 1 ? "over" : "near");

export interface Strain {
  /** share of the whole piece's limit; null when it has none */
  whole: number | null;
  /** the shelves over their own limit */
  over: Shelf[];
  /** the worst of the piece and its shelves */
  level: Level;
}

export function strainOf(furniture: Furniture, byShelf: Map<string | null, Item[]>): Strain {
  let total = 0;
  const over: Shelf[] = [];
  const levels: Level[] = [];
  for (const shelf of furniture.shelves) {
    const { weightG } = loadOf(byShelf.get(shelf.id) ?? []);
    total += weightG;
    const level = levelOf(shelf.maxLoadG ? weightG / shelf.maxLoadG : null);
    if (level === "over") over.push(shelf);
    levels.push(level);
  }
  const whole = furniture.maxLoadG ? total / furniture.maxLoadG : null;
  levels.push(levelOf(whole));
  return { whole, over, level: levels.includes("over") ? "over" : levels.includes("near") ? "near" : "ok" };
}
