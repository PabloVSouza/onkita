import { create } from "zustand";

export type Dialog =
  | { kind: "book"; id: string }
  | { kind: "add"; shelfId: string | null }
  | { kind: "furniture"; id: string | null; roomId: string }
  | { kind: "room"; id: string | null };

/** What is on screen. Each step is an entry of the browser's history, so Android's back button
 *  goes back one step instead of leaving the app. */
export interface View {
  page: "room" | "collection" | "settings";
  /** null: the first room */
  roomId: string | null;
  /** the piece of furniture looked at up close */
  furnitureId: string | null;
  dialog: Dialog | null;
}

interface Ui extends View {
  /** the book just looked for, shown with a hop */
  foundId: string | null;
  go: (to: Partial<View>) => void;
  open: (dialog: Dialog) => void;
  close: () => void;
  /** goes to a book on its shelf */
  find: (itemId: string, roomId: string, furnitureId: string) => void;
}

const [page] = location.hash.slice(1).split(":");
const START: View = { page: page === "collection" || page === "settings" ? page : "room", roomId: null, furnitureId: null, dialog: null };
history.replaceState(START, "");

export const useUi = create<Ui>((set, get) => {
  const show = (to: Partial<View>) => {
    const { page, roomId, furnitureId, dialog } = get();
    const view: View = { page, roomId, furnitureId, dialog: null, ...to };
    // a dialog that leads somewhere else is not a step to come back to
    if (dialog) history.replaceState(view, "");
    else history.pushState(view, "");
    set({ ...view, foundId: null });
  };
  return {
    ...START,
    foundId: null,
    go: show,
    open: (dialog) => show({ dialog }),
    close: () => get().dialog && history.back(),
    find: (foundId, roomId, furnitureId) => {
      show({ page: "room", roomId, furnitureId });
      set({ foundId });
    },
  };
});

addEventListener("popstate", (e) => useUi.setState({ ...START, ...(e.state as View | null) }));
