import { cn, spineLook } from "@/lib";
import type { Item } from "@/lib";

interface Props {
  item: Pick<Item, "title" | "series" | "number" | "spineColor" | "format">;
  /** the picture; without one, a cover is drawn from the title */
  src: string | null;
  className?: string;
}

export function Cover({ item, src, className }: Props) {
  const look = spineLook(item);
  const frame = "aspect-[2/3] shrink-0 overflow-hidden rounded-[3px] shadow-md";
  if (src) return <img src={src} alt="" className={cn(frame, "object-cover", className)} />;
  return (
    <div className={cn(frame, "@container flex flex-col justify-between p-1.5", className)} style={{ backgroundColor: look.color, color: look.ink, fontFamily: look.font }}>
      <span className="line-clamp-4 text-[15cqw] leading-[1.1] break-words">{item.series || item.title}</span>
      <span className="text-[26cqw] leading-none opacity-80">{item.number}</span>
    </div>
  );
}
