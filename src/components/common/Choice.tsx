import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { cn } from "@/lib";

interface Props<T extends string> {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
  "aria-label"?: string;
}

/** One of a few options. */
export function Choice<T extends string>({ value, options, onChange, className, ...rest }: Props<T>) {
  return (
    <Select items={options} value={value} onValueChange={(v) => onChange(v as T)}>
      <SelectTrigger className={cn("w-full", className)} {...rest}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
