import { BookOpen, LibraryBig, Plus, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavItem } from "@/components/nav/NavItem";
import { cn, isMacApp } from "@/lib";
import { useUi } from "@/stores";

/** The app's pages: a rail at the left, a bar at the bottom on phones. */
export function Nav() {
  const { t } = useTranslation();
  const { page, go, open } = useUi();
  return (
    <nav
      data-tauri-drag-region
      className={cn(
        "flex w-20 shrink-0 flex-col items-center gap-1 border-r border-white/10 bg-[#0c1412] py-4",
        "max-md:order-last max-md:w-full max-md:flex-row max-md:justify-around max-md:border-t max-md:border-r-0 max-md:py-1.5 max-md:pb-[max(0.375rem,env(safe-area-inset-bottom))]",
        isMacApp && "md:pt-11",
      )}
    >
      <NavItem icon={LibraryBig} label={t("nav.shelves")} active={page === "room"} onClick={() => go({ page: "room", furnitureId: null })} />
      <NavItem icon={BookOpen} label={t("nav.collection")} active={page === "collection"} onClick={() => go({ page: "collection" })} />
      <button
        type="button"
        onClick={() => open({ kind: "add", shelfId: null })}
        aria-label={t("add.title")}
        title={t("add.title")}
        className="my-2 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-ring max-md:my-0"
      >
        <Plus className="size-6" />
      </button>
      <span className="flex-1 max-md:hidden" />
      <NavItem icon={Settings} label={t("nav.settings")} active={page === "settings"} onClick={() => go({ page: "settings" })} />
    </nav>
  );
}
