import { ScanBarcode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { errorText, NO_FILTERS, scanBarcode } from "@/lib";
import { setFilters } from "@/stores";

/** Finds a book of the collection by its barcode, with the camera (Android). */
export function ScanSearch() {
  const { t } = useTranslation();
  const label = t("collection.scan");
  return (
    <Button size="icon" variant="secondary" aria-label={label} title={label} onClick={() => scanBarcode().then((text) => setFilters({ ...NO_FILTERS, text }), (e) => toast.error(errorText(e)))}>
      <ScanBarcode />
    </Button>
  );
}
