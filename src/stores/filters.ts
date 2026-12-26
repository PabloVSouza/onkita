import { create } from "zustand";
import { NO_FILTERS, type Filters } from "@/lib";

interface FilterState {
  filters: Filters;
  /** the panel with every filter is open */
  open: boolean;
  /** the books lit on the shelves while the others fade; null when none are */
  marked: ReadonlySet<string> | null;
}

/** What the collection is filtered by, kept while going to a shelf and back. */
export const useFilters = create<FilterState>(() => ({ filters: NO_FILTERS, open: false, marked: null }));

export const setFilters = (part: Partial<Filters>) => useFilters.setState((s) => ({ filters: { ...s.filters, ...part } }));
