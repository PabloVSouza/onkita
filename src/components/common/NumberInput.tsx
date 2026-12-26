import { useState } from "react";
import { Input } from "@/components/ui";
import { plainNumber } from "@/lib";

interface Props {
  value: number | null;
  onChange: (value: number | null) => void;
  /** how many stored units one shown unit is (10: mm shown as cm) */
  per?: number;
  placeholder?: string;
  "aria-label"?: string;
}

const show = (value: number | null, per: number) => (value === null ? "" : plainNumber(value / per, 2));

/** A positive number, or empty for "not known". Takes a comma or a point. */
export function NumberInput({ value, onChange, per = 1, ...rest }: Props) {
  const [text, setText] = useState(() => show(value, per));
  const read = (typed: string) => {
    const n = Number(typed.replace(",", "."));
    return typed.trim() && Number.isFinite(n) && n > 0 ? n * per : null;
  };
  // a value set from outside replaces the text; one typed here is left as typed
  const shown = show(read(text), per) === show(value, per) ? text : show(value, per);
  return (
    <Input
      {...rest}
      inputMode="decimal"
      value={shown}
      onChange={(e) => {
        setText(e.target.value);
        onChange(read(e.target.value));
      }}
    />
  );
}
