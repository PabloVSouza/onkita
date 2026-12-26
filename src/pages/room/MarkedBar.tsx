import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { useFilters } from "@/stores";

/** While books are lit on the shelves: how many, and the way back to seeing them all. */
export function MarkedBar({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="z-20 flex shrink-0 items-center justify-center gap-3 bg-brass px-4 py-1 text-sm font-medium text-[#2b231a]">
      {t("filter.marked", { count })}
      <Button size="sm" variant="ghost" className="hover:bg-black/15 hover:text-[#2b231a]" onClick={() => useFilters.setState({ marked: null })}>
        <X /> {t("filter.showAll")}
      </Button>
    </div>
  );
}
