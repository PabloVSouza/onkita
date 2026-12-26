import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib";

interface Props {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}

export function NavItem({ icon: Icon, label, active, onClick }: Props) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "flex w-[4.5rem] flex-col items-center gap-1 rounded-lg py-2 text-[11px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        active && "bg-white/[0.07] text-brass hover:text-brass",
      )}
    >
      <Icon className="size-5" />
      {label}
    </button>
  );
}
