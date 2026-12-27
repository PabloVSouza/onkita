import { BLANK } from "@/lib/blank";
import { gridShelves, PRESETS, type PresetId } from "@/lib/furniture";
import { moveInState } from "@/lib/move";
import type { AppState, BookHit, BookInfo, Furniture, Item, Room } from "@/lib/types";

// Browser preview only: a collection in memory, answering as the back end does.
let count = 0;
const newId = () => `m${++count}`;

function furniture(roomId: string, name: string, preset: PresetId, maxLoadG: number | null): Furniture {
  const { rows, columns, ...rest } = PRESETS[preset];
  const shelves = gridShelves(rows.map((heightMm) => ({ heightMm, maxLoadG })), columns).map((s) => ({ ...s, id: newId() }));
  return { id: newId(), roomId, name, ...rest, maxLoadG: null, shelves };
}

const SERIES: [string, string, number, Partial<Item>][] = [
  ["Naruto", "Masashi Kishimoto", 40, { format: "manga", pages: 192 }],
  ["Vagabond", "Takehiko Inoue", 24, { format: "manga", pages: 240, heightMm: 200 }],
  ["Akira", "Katsuhiro Otomo", 6, { format: "manga", pages: 364, heightMm: 257, widthMm: 175 }],
  ["Saga", "Brian K. Vaughan, Fiona Staples", 11, { format: "trade", pages: 168 }],
  ["Sandman", "Neil Gaiman", 10, { format: "trade", pages: 240 }],
  ["Turma da Mônica", "Mauricio de Sousa", 38, { format: "issue", pages: 68, heightMm: 190, widthMm: 135 }],
  ["Batman", "", 45, { format: "issue", pages: 36 }],
  ["Hellboy Library", "Mike Mignola", 6, { format: "comicHardcover", pages: 280, heightMm: 318, widthMm: 235 }],
  ["Discworld", "Terry Pratchett", 28, { format: "paperback", pages: 380, heightMm: 178, widthMm: 110 }],
  ["Fundação", "Isaac Asimov", 7, { format: "paperback", pages: 320, heightMm: 230, widthMm: 155 }],
];
const SINGLES: [string, string, Partial<Item>][] = [
  ["Watchmen", "Alan Moore, Dave Gibbons", { format: "trade", pages: 334, weightG: 635, thicknessMm: 20 }],
  ["Maus", "Art Spiegelman", { format: "trade", pages: 296 }],
  ["Persépolis", "Marjane Satrapi", { format: "trade", pages: 352 }],
  ["1984", "George Orwell", { format: "paperback", pages: 416 }],
  ["Duna", "Frank Herbert", { format: "hardcover", pages: 680 }],
  ["Grande Sertão: Veredas", "João Guimarães Rosa", { format: "hardcover", pages: 560 }],
  ["Bone", "Jeff Smith", { format: "trade", pages: 1332 }],
  ["Dom Casmurro", "Machado de Assis", { format: "paperback", pages: 256 }],
];

function sample(): AppState {
  if (location.search.includes("empty")) return { version: "0.1.0", rooms: [], furniture: [], items: [] };
  const rooms: Room[] = [{ id: newId(), name: "Escritório" }, { id: newId(), name: "Sala" }];
  const pieces = [
    furniture(rooms[0].id, "Estante dos mangás", "bookcase", 20000),
    furniture(rooms[0].id, "Nichos", "cube", 4000),
    furniture(rooms[0].id, "Cristaleira", "cabinet", null),
    furniture(rooms[1].id, "Rack da sala", "low", null),
  ];
  const [a, b, c, d] = pieces.map((f) => f.shelves.map((s) => s.id));
  // the shelf of each series' first volumes, and how many go on it before the next shelf
  const places: [string[], number][] = [[[a[0], a[1]], 34], [[a[1], a[2]], 18], [[a[3]], 6], [[b[0]], 11], [[b[1]], 10], [[b[2]], 38], [[b[3], b[4]], 25], [[a[4]], 6], [[b[5], b[6]], 14], [[d[0]], 7]];
  const items: Item[] = SERIES.flatMap(([series, authors, volumes, rest], n) =>
    Array.from({ length: volumes }, (_, v) => {
      const [shelves, each] = places[n];
      return { ...BLANK, ...rest, id: newId(), title: series, series, authors, number: String(v + 1), shelfId: shelves[Math.min(Math.floor(v / each), shelves.length - 1)], position: v + n * 100 };
    }),
  );
  SINGLES.forEach(([title, authors, rest], n) => items.push({ ...BLANK, ...rest, id: newId(), title, authors, shelfId: n < 3 ? c[2] : n < 6 ? c[4] : null, position: n }));
  return moveInState({ version: "0.1.0", rooms, furniture: pieces, items }, [], null, 0);
}

let state = sample();
const covers = new Map<string, string>();

function put<T extends { id: string }>(list: T[], one: T): T[] {
  return list.some((x) => x.id === one.id) ? list.map((x) => (x.id === one.id ? one : x)) : [...list, one];
}

function saveItem(item: Item): string {
  const saved = { ...item, id: item.id || newId() };
  const before = state.items.find((i) => i.id === saved.id);
  state = { ...state, items: put(state.items, { ...saved, shelfId: before ? before.shelfId : saved.shelfId, position: before?.position ?? 1e6 }) };
  if (!before || before.shelfId !== saved.shelfId) state = moveInState(state, [saved.id], saved.shelfId, 1e6);
  return saved.id;
}

/** Books of shelves that are gone go off the shelves. */
function dropOrphans() {
  const shelves = new Set(state.furniture.flatMap((f) => f.shelves.map((s) => s.id)));
  const lost = state.items.filter((i) => i.shelfId && !shelves.has(i.shelfId)).map((i) => i.id);
  state = moveInState(state, lost, null, 1e6);
}

const WATCHMEN: BookInfo = {
  title: "Watchmen", series: "", number: "", authors: "Alan Moore, Dave Gibbons", publisher: "DC Comics", year: 1995, isbn: "9780930289232", format: "trade", pages: 334,
  heightMm: 256.5, widthMm: 167.6, thicknessMm: 20.3, weightG: 635, coverUrl: "", source: "Open Library", sourceUrl: "https://openlibrary.org/books/OL8359641M",
};
const hit = (source: string, title: string, detail: string, year: number): BookHit => ({ source, key: title, title, detail, year, coverUrl: "" });

const COMMANDS: Record<string, (a: never) => unknown> = {
  load_state: () => state,
  save_room: ({ room }: { room: Room }) => {
    const saved = { ...room, id: room.id || newId() };
    state = { ...state, rooms: put(state.rooms, saved) };
    return saved.id;
  },
  delete_room: ({ id }: { id: string }) => {
    state = { ...state, rooms: state.rooms.filter((r) => r.id !== id), furniture: state.furniture.filter((f) => f.roomId !== id) };
    dropOrphans();
  },
  save_furniture: ({ furniture: f }: { furniture: Furniture }) => {
    const saved = { ...f, id: f.id || newId(), shelves: f.shelves.map((s) => ({ ...s, id: s.id || newId() })) };
    state = { ...state, furniture: put(state.furniture, saved) };
    dropOrphans();
    return saved.id;
  },
  delete_furniture: ({ id }: { id: string }) => {
    state = { ...state, furniture: state.furniture.filter((f) => f.id !== id) };
    dropOrphans();
  },
  save_items: ({ items }: { items: Item[] }) => items.map(saveItem),
  delete_items: ({ ids }: { ids: string[] }) => {
    state = moveInState({ ...state, items: state.items.filter((i) => !ids.includes(i.id)) }, [], null, 0);
  },
  move_items: ({ ids, shelfId, index }: { ids: string[]; shelfId: string | null; index: number }) => {
    state = moveInState(state, ids, shelfId, index);
  },
  cover: ({ id }: { id: string }) => covers.get(id) ?? null,
  set_cover: ({ id, data }: { id: string; data: string }) => {
    covers.set(id, `data:image/*;base64,${data}`);
    state = { ...state, items: state.items.map((i) => (i.id === id ? { ...i, hasCover: true } : i)) };
  },
  fetch_cover: () => undefined,
  lookup_code: ({ code }: { code: string }) => {
    if (code.replace(/\D/g, "").length < 10) throw new Error("badIsbn");
    return { ...WATCHMEN, isbn: code };
  },
  search_books: ({ query }: { query: string }) => [hit("Open Library", "Watchmen", "Alan Moore · DC Comics", 1995), hit("Open Library", query, "Preview · Mock", 2020)],
  search_issues: ({ series, number }: { series: string; number: string }) => [hit("Grand Comics Database", `${series} #${number}`, "Late July 1993", 1993)],
  book_details: () => WATCHMEN,
  read_text: () => [
    { text: "WATCHMEN", top: 0.1, height: 0.12 },
    { text: "Alan Moore", top: 0.8, height: 0.05 },
  ],
  focus_camera: () => true,
  // `?update`: a newer version is out
  check_update: () => (location.search.includes("update") ? { version: "9.9.9", tag: "v9.9.9", notes: "- Something new\n- Something fixed", installer: true } : null),
  open_update: () => undefined,
  export_backup: () => JSON.stringify({ app: "onkita", format: 1, ...state, covers: [] }),
  import_backup: ({ json }: { json: string }) => {
    const { rooms, furniture: pieces, items } = JSON.parse(json);
    state = { ...state, rooms, furniture: pieces, items };
  },
};

export async function mockInvoke(cmd: string, args: Record<string, unknown>): Promise<unknown> {
  await new Promise((done) => setTimeout(done, 60));
  return COMMANDS[cmd](args as never);
}
