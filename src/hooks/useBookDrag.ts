import { useCallback } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { useMoveItems } from "@/hooks/useMoveItems";
import type { Item } from "@/lib";
import { useDrag, useHover, type DropTarget } from "@/stores";

const HOLD_MS = 300; // a finger held still picks a book up; one that moves scrolls
const SLOP = 7;
const EDGE = 60;

let endedAt = 0;
/** Whether a click is only the end of a drag. */
export const justDragged = () => performance.now() - endedAt < 80;

/** The place under a point: [data-shelf] compartments, between their [data-item] spines. */
function targetAt(x: number, y: number, dragged: string): DropTarget | null {
  const shelf = document.elementsFromPoint(x, y).find((el): el is HTMLElement => el instanceof HTMLElement && el.dataset.shelf !== undefined);
  if (!shelf) return null;
  const spines = [...shelf.querySelectorAll<HTMLElement>("[data-item]")].filter((el) => el.dataset.item !== dragged);
  const index = spines.filter((el) => {
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2 < x;
  }).length;
  return { shelfId: shelf.dataset.shelf || null, index };
}

/** Scrolls what is under the pointer when it is near an edge. */
function scrollNear(x: number, y: number) {
  for (const el of document.querySelectorAll<HTMLElement>("[data-scroller]")) {
    const r = el.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
    const push = (at: number, from: number, to: number) => (at < from + EDGE ? at - from - EDGE : at > to - EDGE ? at - to + EDGE : 0) / 4;
    el.scrollBy(push(x, r.left, r.right), push(y, r.top, r.bottom));
  }
}

/** Dragging books between shelves with a mouse, a finger or a pen: call it on pointerdown. */
export function useBookDrag() {
  const move = useMoveItems();
  return useCallback(
    (e: ReactPointerEvent, item: Item) => {
      if (e.button !== 0) return;
      const mouse = e.pointerType === "mouse";
      const from = { x: e.clientX, y: e.clientY };
      let at = from;
      let active = false;
      let frame = 0;

      const follow = () => useDrag.setState({ item, ...at, target: targetAt(at.x, at.y, item.id) });
      const tick = () => {
        scrollNear(at.x, at.y);
        follow();
        frame = requestAnimationFrame(tick);
      };
      const start = () => {
        active = true;
        useHover.setState({ item: null, rect: null });
        if (!mouse) navigator.vibrate?.(15);
        tick();
      };
      const hold = mouse ? 0 : window.setTimeout(start, HOLD_MS);
      const stop = () => {
        clearTimeout(hold);
        cancelAnimationFrame(frame);
        removeEventListener("pointermove", onMove);
        removeEventListener("pointerup", onUp);
        removeEventListener("pointercancel", stop);
        removeEventListener("keydown", onKey);
        if (active) endedAt = performance.now();
        useDrag.setState({ item: null, target: null });
      };
      const onMove = (ev: PointerEvent) => {
        at = { x: ev.clientX, y: ev.clientY };
        if (active || Math.hypot(at.x - from.x, at.y - from.y) < SLOP) return;
        if (mouse) start();
        else stop();
      };
      const onUp = () => {
        const { target } = useDrag.getState();
        const drop = active ? target : null;
        stop();
        if (drop && !(drop.shelfId === item.shelfId && drop.index === item.position)) move([item.id], drop);
      };
      const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && stop();
      addEventListener("pointermove", onMove);
      addEventListener("pointerup", onUp);
      addEventListener("pointercancel", stop);
      addEventListener("keydown", onKey);
    },
    [move],
  );
}
