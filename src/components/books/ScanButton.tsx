import { ScanBarcode } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { errorText, scanBarcode } from "@/lib";

export function ScanButton({ onCode }: { onCode: (code: string) => void }) {
  const { t } = useTranslation();
  return (
    <Button size="lg" className="w-full" onClick={() => scanBarcode().then(onCode, (e) => toast.error(errorText(e)))}>
      <ScanBarcode /> {t("add.scan")}
    </Button>
  );
}
