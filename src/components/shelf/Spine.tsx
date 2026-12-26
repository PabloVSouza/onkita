import { memo } from "react";
import type { PointerEvent } from "react";
import { justDragged } from "@/hooks";
import { bodyOf, cn, spineLook, spineText } from "@/lib";
import type { Item } from "@/lib";
import { useDrag, useFilters, useHover, useUi } from "@/stores";

interface Props {
  item: Item;
  /** pixels per millimetre */
  scale: number;
  /** the tallest it can be drawn, in mm (the shelf's opening) */
  maxMm?: number;
  /** leaning on its neighbour, by these degrees */
  lean?: number;
  onPick: (e: PointerEvent, item: Item) => void;
}

/** A book standing on a shelf, drawn to scale. */
export const Spine = memo(function Spine({ item, scale, maxMm = Infinity, lean = 0, onPick }: Props) {
  const found = useUi((s) => s.foundId === item.id);
  const dragged = useDrag((s) => s.item?.id === item.id);
  const faded = useFilters((s) => s.marked !== null && !s.marked.has(item.id)) && !found;
  const open = useUi((s) => s.open);
  const body = bodyOf(item);
  const look = spineLook(item);
  const width = body.thicknessMm * scale;
  const height = Math.min(body.heightMm, maxMm) * scale;
  const letters = Math.min(width * 0.62, 17, height / 8);
  const text = spineText(item);
  return (
    <button
      type="button"
      data-item={item.id}
      aria-label={text}
      ref={found ? (el) => el?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" }) : undefined}
      onPointerDown={(e) => onPick(e, item)}
      onClick={() => !justDragged() && open({ kind: "book", id: item.id })}
      onContextMenu={(e) => e.preventDefault()}
      onPointerEnter={(e) => e.pointerType === "mouse" && !useDrag.getState().item && useHover.setState({ item, rect: e.currentTarget.getBoundingClientRect() })}
      onPointerLeave={() => useHover.setState({ item: null, rect: null })}
      className={cn(
        "spine-shade relative min-w-px shrink cursor-grab touch-pan-x touch-pan-y overflow-hidden rounded-t-[2px] outline-none",
        "transition-[transform,opacity] duration-150 hover:z-10 hover:-translate-y-[4%] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring",
        faded && "opacity-20 saturate-50",
        dragged && "opacity-25",
        found && "found",
      )}
      style={{
        flexBasis: width,
        height,
        backgroundColor: look.color,
        color: look.ink,
        ...(lean && { rotate: `${-lean}deg`, transformOrigin: "bottom left", marginLeft: height * Math.sin((lean * Math.PI) / 180) }),
      }}
    >
      {width > 4 && look.style === 1 && (
        <>
          <span className="absolute inset-x-0 top-[7%] h-[2.5%] bg-current opacity-55" />
          <span className="absolute inset-x-0 bottom-[7%] h-[2.5%] bg-current opacity-55" />
        </>
      )}
      {width > 4 && look.style === 2 && <span className="absolute inset-x-0 bottom-0 h-[14%] bg-current opacity-30" />}
      {width > 4 && look.style === 3 && <span className="absolute inset-x-0 top-0 h-[9%] bg-current opacity-30" />}
      {letters >= 6 && (
        <span
          className="absolute top-[12%] bottom-[16%] left-1/2 -translate-x-1/2 overflow-hidden text-center leading-none text-ellipsis whitespace-nowrap [writing-mode:vertical-rl]"
          style={{ fontFamily: look.font, fontSize: letters }}
        >
          {text}
        </span>
      )}
    </button>
  );
});
