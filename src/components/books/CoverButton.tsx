import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Cover } from "@/components/common";
import { useAction, useCover } from "@/hooks";
import { api } from "@/lib";
import type { Item } from "@/lib";

async function base64(file: File): Promise<string> {
  const reader = new FileReader();
  return new Promise((done, fail) => {
    reader.onload = () => done(String(reader.result).split(",")[1]);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(file);
  });
}

/** The cover; a click changes it for a picture (on Android, also from the camera). */
export function CoverButton({ item }: { item: Item }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const src = useCover(item);
  const save = useAction(async (file: File) => {
    await api.setCover(item.id, await base64(file));
    await qc.invalidateQueries({ queryKey: ["cover", item.id] });
  });
  return (
    <label className="group relative w-24 shrink-0 cursor-pointer self-start" title={t("book.changeCover")}>
      <Cover item={item} src={src} className="w-full" />
      <span className="absolute right-1 bottom-1 rounded-full bg-black/65 p-1.5 text-foreground group-hover:bg-primary group-hover:text-primary-foreground">
        <ImagePlus className="size-3.5" />
      </span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={t("book.changeCover")}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) save.mutate(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}
