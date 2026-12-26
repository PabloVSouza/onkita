import type { ReactNode } from "react";

/** A page with nothing on it yet: what to do first. */
export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="m-auto flex max-w-sm flex-col items-center gap-3 p-8 text-center">
      <h2 className="font-display text-2xl font-semibold text-balance">{title}</h2>
      <p className="text-sm text-pretty text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}
