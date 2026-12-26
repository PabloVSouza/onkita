import { useEffect } from "react";
import { bodyOf, spineLook, spineText } from "@/lib";
import { useDrag } from "@/stores";

/** The book in the hand while it is dragged. */
export function DragGhost() {
  const { item, x, y } = useDrag();
  useEffect(() => {
    // while a finger holds a book, moving it must not scroll the page: this listener has to be
    // there before the touch starts
    const keep = (e: TouchEvent) => useDrag.getState().item && e.preventDefault();
    document.addEventListener("touchmove", keep, { passive: false });
    return () => document.removeEventListener("touchmove", keep);
  }, []);
  if (!item) return null;
  const look = spineLook(item);
  const body = bodyOf(item);
  return (
    <div className="pointer-events-none fixed top-0 left-0 z-50 cursor-grabbing" style={{ transform: `translate(${x}px, ${y}px) translate(-50%, -60%) rotate(4deg)` }}>
      <div
        className="spine-shade flex items-center justify-center overflow-hidden rounded-[3px] py-2 text-sm leading-none whitespace-nowrap shadow-2xl ring-2 ring-brass [writing-mode:vertical-rl]"
        style={{ width: Math.max(24, body.thicknessMm), height: Math.min(220, body.heightMm * 0.8), backgroundColor: look.color, color: look.ink, fontFamily: look.font }}
      >
        {spineText(item)}
      </div>
    </div>
  );
}
