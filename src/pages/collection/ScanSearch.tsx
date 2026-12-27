import { ScanBarcode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Scanner } from "@/components/common";
import { Button } from "@/components/ui";
import { useScanner } from "@/hooks";
import { NO_FILTERS } from "@/lib";
import { setFilters } from "@/stores";

/** Finds a book of the collection by its barcode, with the camera (Android). */
export function ScanSearch() {
  const { t } = useTranslation();
  const { open, scan } = useScanner((text) => setFilters({ ...NO_FILTERS, text }));
  const label = t("collection.scan");
  return (
    <>
      <Button size="icon" variant="secondary" aria-label={label} title={label} onClick={() => void scan()}>
        <ScanBarcode />
      </Button>
      <Scanner open={open} />
    </>
  );
}
