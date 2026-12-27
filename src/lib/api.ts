import { inTauri } from "@/lib/platform";
import type { AppState, BookHit, BookInfo, Furniture, Item, Room, TextLine, Update } from "@/lib/types";

/** In the app: the Rust commands (src-tauri/src/commands.rs). In a plain browser (npm run dev):
 *  the mock, so the pages can be worked on without the app. */
async function call<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  if (!inTauri) return (await import("@/lib/mockApi")).mockInvoke(cmd, args) as T;
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

export const api = {
  loadState: () => call<AppState>("load_state"),
  /** Saves return the id: new things have none yet. */
  saveRoom: (room: Room) => call<string>("save_room", { room }),
  deleteRoom: (id: string) => call<void>("delete_room", { id }),
  saveFurniture: (furniture: Furniture) => call<string>("save_furniture", { furniture }),
  deleteFurniture: (id: string) => call<void>("delete_furniture", { id }),
  saveItems: (items: Item[]) => call<string[]>("save_items", { items }),
  deleteItems: (ids: string[]) => call<void>("delete_items", { ids }),
  /** `index` counts the books that stay on that shelf; null takes them off the shelves. */
  moveItems: (ids: string[], shelfId: string | null, index: number) => call<void>("move_items", { ids, shelfId, index }),
  cover: (id: string) => call<string | null>("cover", { id }),
  setCover: (id: string, data: string) => call<void>("set_cover", { id, data }),
  fetchCover: (ids: string[], url: string) => call<void>("fetch_cover", { ids, url }),
  lookupCode: (code: string) => call<BookInfo>("lookup_code", { code }),
  searchBooks: (query: string) => call<BookHit[]>("search_books", { query }),
  searchIssues: (series: string, number: string) => call<BookHit[]>("search_issues", { series, number }),
  bookDetails: (source: string, key: string) => call<BookInfo>("book_details", { source, key }),
  /** The lines of text in a photo (JPEG in base64). */
  readText: (data: string) => call<TextLine[]>("read_text", { data }),
  /** Focuses the barcode scanner on a point of the page, from 0 to 1 (Android). */
  focusCamera: (x: number, y: number) => call<boolean>("focus_camera", { x, y }),
  exportBackup: () => call<string>("export_backup"),
  importBackup: (json: string) => call<void>("import_backup", { json }),
  /** A newer release, or null. `betas` null: as the installed version. */
  checkUpdate: (betas: boolean | null) => call<Update | null>("check_update", { betas }),
  /** Has the browser download this system's installer, or open the release's page. */
  openUpdate: (tag: string, page: boolean) => call<void>("open_update", { tag, page }),
};
