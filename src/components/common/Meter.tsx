import { cn } from "@/lib";

/** How full something is, from 0 to 1; over 1 it turns red. */
export function Meter({ share, className }: { share: number; className?: string }) {
  const color = share > 1 ? "bg-destructive" : share > 0.85 ? "bg-brass" : "bg-teal";
  return (
    <div className={cn("h-1.5 overflow-hidden rounded-full bg-black/35", className)}>
      <div className={cn("h-full rounded-full transition-[width] duration-500", color)} style={{ width: `${Math.min(1, share) * 100}%` }} />
    </div>
  );
}
