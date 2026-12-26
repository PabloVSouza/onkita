import { useTranslation } from "react-i18next";
import { Choice } from "@/components/common";
import { useCollection, usePlaceText } from "@/hooks";

interface Props {
  value: string | null;
  onChange: (shelfId: string | null) => void;
}

/** A shelf of any room, or none. */
export function PlacePicker({ value, onChange }: Props) {
  const { t } = useTranslation();
  const { places } = useCollection();
  const { placeText } = usePlaceText();
  const options = [{ value: "", label: t("place.none") }, ...[...places].map(([id, place]) => ({ value: id, label: placeText(place) }))];
  return <Choice aria-label={t("book.place")} value={value && places.has(value) ? value : ""} options={options} onChange={(id) => onChange(id || null)} />;
}
