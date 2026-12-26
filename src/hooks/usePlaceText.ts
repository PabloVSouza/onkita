import { useTranslation } from "react-i18next";
import type { Place } from "@/hooks/useCollection";
import { columnsOf } from "@/lib";

/** A shelf in words: "Shelf 2" or "Shelf 2, column 3", and with its furniture and room. */
export function usePlaceText() {
  const { t } = useTranslation();
  const shelfText = ({ furniture, shelf }: Pick<Place, "furniture" | "shelf">) =>
    columnsOf(furniture) > 1 ? t("place.cell", { row: shelf.row + 1, col: shelf.col + 1 }) : t("place.shelf", { row: shelf.row + 1 });
  const placeText = (place: Place | undefined) => (place ? [place.room.name, place.furniture.name, shelfText(place)].join(" › ") : t("place.none"));
  return { shelfText, placeText };
}
