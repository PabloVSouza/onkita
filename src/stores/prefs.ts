import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Prefs {
  /** "" = the system's */
  language: string;
  /** where the last book was added, offered for the next one */
  lastShelfId: string | null;
}

/** Settings of this device. */
export const usePrefs = create<Prefs>()(persist((): Prefs => ({ language: "", lastShelfId: null }), { name: "onkita.prefs" }));
