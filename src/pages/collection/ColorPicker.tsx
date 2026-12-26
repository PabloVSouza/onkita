import { useTranslation } from "react-i18next";
import { cn, COLOR_NAMES, type ColorName } from "@/lib";

interface Props {
  value: ColorName | "";
  /** how many books have each color; the others aren't offered */
  counts: Map<string, number>;
  onChange: (color: ColorName | "") => void;
}

/** The colors of the covers, to pick one. */
export function ColorPicker({ value, counts, onChange }: Props) {
  const { t } = useTranslation();
  const names = (Object.keys(COLOR_NAMES) as ColorName[]).filter((name) => counts.has(name) || name === value);
  return (
    <div role="group" aria-label={t("filter.color")} className="flex flex-wrap gap-1.5">
      {names.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={value === name}
          aria-label={t(`color.${name}`)}
          title={`${t(`color.${name}`)} (${counts.get(name) ?? 0})`}
          onClick={() => onChange(value === name ? "" : name)}
          className={cn(
            "size-7 rounded-full shadow ring-1 ring-white/20 outline-none hover:ring-white/60 focus-visible:ring-3 focus-visible:ring-ring pointer-coarse:size-10",
            value === name && "ring-3 ring-brass hover:ring-brass",
          )}
          style={{ backgroundColor: COLOR_NAMES[name] }}
        />
      ))}
    </div>
  );
}
