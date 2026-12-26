import { Cover } from "@/components/common";
import { useCover } from "@/hooks";
import { bodyOf, spineText, weightText } from "@/lib";
import type { Item } from "@/lib";
import { useHover } from "@/stores";

const WIDTH = 260;

function useCard(): { item: Item; rect: DOMRect } | null {
  const { item, rect } = useHover();
  return item && rect ? { item, rect } : null;
}

/** What the book under the mouse is. */
export function HoverCard() {
  const card = useCard();
  const src = useCover(card?.item ?? { id: "", hasCover: false });
  if (!card) return null;
  const { item, rect } = card;
  const body = bodyOf(item);
  const left = Math.min(Math.max(8, rect.left + rect.width / 2 - WIDTH / 2), innerWidth - WIDTH - 8);
  const above = rect.top > 150;
  return (
    <div
      className="pointer-events-none fixed z-40 flex animate-in gap-3 rounded-lg bg-popover/95 p-2.5 shadow-xl ring-1 ring-white/10 fade-in-0"
      style={{ width: WIDTH, left, ...(above ? { bottom: innerHeight - rect.top + 14 } : { top: rect.bottom + 14 }) }}
    >
      <Cover item={item} src={src} className="w-14" />
      <div className="min-w-0 text-xs">
        <div className="line-clamp-2 text-sm font-semibold">{spineText(item)}</div>
        {item.series && item.title !== item.series && <div className="line-clamp-1">{item.title}</div>}
        <div className="line-clamp-2 text-muted-foreground">{item.authors}</div>
        <div className="mt-1 text-brass tabular-nums">{weightText(body.weightG, body.weightKnown)}</div>
      </div>
    </div>
  );
}
