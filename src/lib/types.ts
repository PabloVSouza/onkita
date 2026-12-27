// What the back end sends and takes (src-tauri/src/model.rs mirrors it).
export type Format = "issue" | "manga" | "trade" | "comicHardcover" | "paperback" | "hardcover";
export type Paper = "pulp" | "uncoated" | "coated";
export type Finish = "oak" | "walnut" | "birch" | "white" | "black";

export interface Room {
  id: string;
  name: string;
}

export interface Shelf {
  id: string;
  /** from the top, from 0 */
  row: number;
  /** from the left, from 0 */
  col: number;
  heightMm: number;
  /** what the maker says it holds; null when unknown */
  maxLoadG: number | null;
}

export interface Furniture {
  id: string;
  roomId: string;
  name: string;
  kind: "shelf" | "cabinet" | "closet";
  finish: Finish;
  /** free width of one column */
  columnWidthMm: number;
  depthMm: number;
  /** what the whole piece holds; null when unknown */
  maxLoadG: number | null;
  shelves: Shelf[];
}

/** What is known of a book's body; estimate.ts fills in the rest. */
export interface Physical {
  format: Format;
  /** "" for the format's usual paper */
  paper: Paper | "";
  pages: number | null;
  heightMm: number | null;
  widthMm: number | null;
  thicknessMm: number | null;
  weightG: number | null;
}

export interface Item extends Physical {
  id: string;
  title: string;
  series: string;
  number: string;
  authors: string;
  publisher: string;
  year: number | null;
  isbn: string;
  /** "#rrggbb", or "" for one picked from the title */
  spineColor: string;
  source: string;
  sourceUrl: string;
  notes: string;
  hasCover: boolean;
  shelfId: string | null;
  position: number;
}

export interface AppState {
  version: string;
  rooms: Room[];
  furniture: Furniture[];
  items: Item[];
}

export interface BookInfo extends Omit<Physical, "paper"> {
  title: string;
  series: string;
  number: string;
  authors: string;
  publisher: string;
  year: number | null;
  isbn: string;
  coverUrl: string;
  source: string;
  sourceUrl: string;
}

export interface BookHit {
  source: string;
  key: string;
  title: string;
  detail: string;
  year: number | null;
  coverUrl: string;
}

/** A line of text read in a photo; its place and height are fractions of the photo's height. */
export interface TextLine {
  text: string;
  top: number;
  height: number;
}

/** A release newer than the installed version (src-tauri/src/updates.rs). */
export interface Update {
  version: string;
  tag: string;
  notes: string;
  /** it has an installer for this system */
  installer: boolean;
}
