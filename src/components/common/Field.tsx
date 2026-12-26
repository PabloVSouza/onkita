import type { ReactNode } from "react";
import { cn } from "@/lib";

interface Props {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

/** A form field: its name over the control. */
export function Field({ label, hint, className, children }: Props) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground/80">{hint}</span>}
    </label>
  );
}
