//! The collection, in SQLite. Every change is one transaction. On a shelf, `position` runs from 0
//! without gaps, left to right.
use crate::model::{AppState, Backup, BackupCover, Furniture, Item, Room, Shelf};
use base64::{engine::general_purpose::STANDARD, Engine};
use rusqlite::{params, Connection, OptionalExtension, Transaction};
use std::collections::HashSet;
use std::path::Path;

/// Only ever add steps: people's collections go through all of them.
const MIGRATIONS: &[&str] = &["
CREATE TABLE rooms (id TEXT PRIMARY KEY, name TEXT NOT NULL, position INTEGER NOT NULL);
CREATE TABLE furniture (
  id TEXT PRIMARY KEY, room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL, kind TEXT NOT NULL, finish TEXT NOT NULL,
  column_width_mm REAL NOT NULL, depth_mm REAL NOT NULL, max_load_g REAL, position INTEGER NOT NULL);
CREATE TABLE shelves (
  id TEXT PRIMARY KEY, furniture_id TEXT NOT NULL REFERENCES furniture(id) ON DELETE CASCADE,
  row INTEGER NOT NULL, col INTEGER NOT NULL, height_mm REAL NOT NULL, max_load_g REAL,
  UNIQUE (furniture_id, row, col));
CREATE TABLE items (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, series TEXT NOT NULL, number TEXT NOT NULL,
  authors TEXT NOT NULL, publisher TEXT NOT NULL, year INTEGER, isbn TEXT NOT NULL,
  format TEXT NOT NULL, paper TEXT NOT NULL, pages INTEGER,
  height_mm REAL, width_mm REAL, thickness_mm REAL, weight_g REAL,
  spine_color TEXT NOT NULL, source TEXT NOT NULL, source_url TEXT NOT NULL, notes TEXT NOT NULL,
  shelf_id TEXT REFERENCES shelves(id) ON DELETE SET NULL, position INTEGER NOT NULL);
CREATE INDEX items_shelf ON items (shelf_id, position);
CREATE TABLE covers (item_id TEXT PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE, jpeg BLOB NOT NULL);
"];

type Result<T> = std::result::Result<T, String>;

fn text(e: impl std::fmt::Display) -> String {
    e.to_string()
}

pub struct Store {
    db: Connection,
}

impl Store {
    pub fn open(path: &Path) -> Result<Self> {
        Self::prepare(Connection::open(path).map_err(text)?)
    }

    fn prepare(mut db: Connection) -> Result<Self> {
        db.pragma_update(None, "foreign_keys", true).map_err(text)?;
        let done: usize = db.query_row("PRAGMA user_version", [], |r| r.get::<_, i64>(0)).map_err(text)? as usize;
        if done > MIGRATIONS.len() {
            return Err("this collection was saved by a newer version of Onkita".into());
        }
        for (i, step) in MIGRATIONS.iter().enumerate().skip(done) {
            let tx = db.transaction().map_err(text)?;
            tx.execute_batch(step).map_err(text)?;
            tx.pragma_update(None, "user_version", i as i64 + 1).map_err(text)?;
            tx.commit().map_err(text)?;
        }
        Ok(Self { db })
    }

    fn change<T>(&mut self, f: impl FnOnce(&Transaction) -> Result<T>) -> Result<T> {
        let tx = self.db.transaction().map_err(text)?;
        let out = f(&tx)?;
        tx.commit().map_err(text)?;
        Ok(out)
    }

    pub fn load(&self) -> Result<AppState> {
        let rooms = rows(&self.db, "SELECT id, name FROM rooms ORDER BY position", |r| Ok(Room { id: r.get(0)?, name: r.get(1)? }))?;
        let mut furniture = rows(
            &self.db,
            "SELECT id, room_id, name, kind, finish, column_width_mm, depth_mm, max_load_g FROM furniture ORDER BY position",
            |r| {
                Ok(Furniture {
                    id: r.get(0)?,
                    room_id: r.get(1)?,
                    name: r.get(2)?,
                    kind: r.get(3)?,
                    finish: r.get(4)?,
                    column_width_mm: r.get(5)?,
                    depth_mm: r.get(6)?,
                    max_load_g: r.get(7)?,
                    shelves: vec![],
                })
            },
        )?;
        let shelves = rows(&self.db, "SELECT furniture_id, id, row, col, height_mm, max_load_g FROM shelves ORDER BY row, col", |r| {
            Ok((r.get::<_, String>(0)?, Shelf { id: r.get(1)?, row: r.get(2)?, col: r.get(3)?, height_mm: r.get(4)?, max_load_g: r.get(5)? }))
        })?;
        for (owner, shelf) in shelves {
            if let Some(f) = furniture.iter_mut().find(|f| f.id == owner) {
                f.shelves.push(shelf);
            }
        }
        let items = rows(
            &self.db,
            "SELECT id, title, series, number, authors, publisher, year, isbn, format, paper, pages, height_mm, width_mm,
               thickness_mm, weight_g, spine_color, source, source_url, notes,
               EXISTS (SELECT 1 FROM covers WHERE item_id = items.id), shelf_id, position
             FROM items ORDER BY shelf_id, position, title",
            |r| {
                Ok(Item {
                    id: r.get(0)?,
                    title: r.get(1)?,
                    series: r.get(2)?,
                    number: r.get(3)?,
                    authors: r.get(4)?,
                    publisher: r.get(5)?,
                    year: r.get(6)?,
                    isbn: r.get(7)?,
                    format: r.get(8)?,
                    paper: r.get(9)?,
                    pages: r.get(10)?,
                    height_mm: r.get(11)?,
                    width_mm: r.get(12)?,
                    thickness_mm: r.get(13)?,
                    weight_g: r.get(14)?,
                    spine_color: r.get(15)?,
                    source: r.get(16)?,
                    source_url: r.get(17)?,
                    notes: r.get(18)?,
                    has_cover: r.get(19)?,
                    shelf_id: r.get(20)?,
                    position: r.get(21)?,
                })
            },
        )?;
        Ok(AppState { version: crate::updates::installed().into(), rooms, furniture, items })
    }

    pub fn save_room(&mut self, room: Room) -> Result<String> {
        self.change(|tx| put_room(tx, room))
    }

    pub fn delete_room(&mut self, id: &str) -> Result<()> {
        self.change(|tx| {
            tx.execute("DELETE FROM rooms WHERE id = ?1", [id]).map_err(text)?;
            pack(tx, None)
        })
    }

    pub fn save_furniture(&mut self, f: Furniture) -> Result<String> {
        self.change(|tx| put_furniture(tx, f))
    }

    pub fn delete_furniture(&mut self, id: &str) -> Result<()> {
        self.change(|tx| {
            tx.execute("DELETE FROM furniture WHERE id = ?1", [id]).map_err(text)?;
            pack(tx, None)
        })
    }

    /// New items (no id) and changed ones. A new item, or one whose shelf changed, goes to the
    /// end of its shelf.
    pub fn save_items(&mut self, items: Vec<Item>) -> Result<Vec<String>> {
        self.change(|tx| items.into_iter().map(|item| put_item(tx, item)).collect())
    }

    pub fn delete_items(&mut self, ids: &[String]) -> Result<()> {
        self.change(|tx| {
            for id in ids {
                let shelf = shelf_of(tx, id)?;
                tx.execute("DELETE FROM items WHERE id = ?1", [id]).map_err(text)?;
                pack(tx, shelf.as_deref())?;
            }
            Ok(())
        })
    }

    /// Puts items side by side on a shelf (or off the shelves), the first one at `index`, counted
    /// among the items that stay there.
    pub fn move_items(&mut self, ids: &[String], shelf: Option<&str>, index: usize) -> Result<()> {
        self.change(|tx| {
            let mut left: HashSet<Option<String>> = HashSet::new();
            for id in ids {
                left.insert(shelf_of(tx, id)?);
            }
            let mut order = on_shelf(tx, shelf)?;
            order.retain(|id| !ids.contains(id));
            let at = index.min(order.len());
            order.splice(at..at, ids.iter().cloned());
            for (position, id) in order.iter().enumerate() {
                tx.execute("UPDATE items SET shelf_id = ?2, position = ?3 WHERE id = ?1", params![id, shelf, position as i64]).map_err(text)?;
            }
            for from in left {
                pack(tx, from.as_deref())?;
            }
            Ok(())
        })
    }

    pub fn cover(&self, id: &str) -> Result<Option<Vec<u8>>> {
        self.db.query_row("SELECT jpeg FROM covers WHERE item_id = ?1", [id], |r| r.get(0)).optional().map_err(text)
    }

    /// Keeps a cover; its color becomes the spine's unless the item already has one.
    pub fn set_cover(&mut self, id: &str, jpeg: &[u8], color: &str) -> Result<()> {
        self.change(|tx| {
            tx.execute("INSERT INTO covers VALUES (?1, ?2) ON CONFLICT (item_id) DO UPDATE SET jpeg = excluded.jpeg", params![id, jpeg]).map_err(text)?;
            tx.execute("UPDATE items SET spine_color = ?2 WHERE id = ?1 AND spine_color = ''", [id, color]).map_err(text)?;
            Ok(())
        })
    }

    pub fn export(&self) -> Result<Backup> {
        let AppState { rooms, furniture, items, .. } = self.load()?;
        let covers = rows(&self.db, "SELECT item_id, jpeg FROM covers", |r| {
            Ok(BackupCover { item_id: r.get(0)?, data: STANDARD.encode(r.get::<_, Vec<u8>>(1)?) })
        })?;
        Ok(Backup { app: "onkita".into(), format: 1, rooms, furniture, items, covers })
    }

    /// Replaces the whole collection with a backup's, or changes nothing.
    pub fn import(&mut self, backup: Backup) -> Result<()> {
        if backup.app != "onkita" || backup.format != 1 {
            return Err("notABackup".into());
        }
        self.change(|tx| {
            tx.execute_batch("DELETE FROM items; DELETE FROM rooms;").map_err(text)?;
            for room in backup.rooms {
                put_room(tx, room)?;
            }
            for f in backup.furniture {
                put_furniture(tx, f)?;
            }
            for item in backup.items {
                put_item(tx, item)?;
            }
            for c in backup.covers {
                let jpeg = STANDARD.decode(&c.data).map_err(|_| "notABackup".to_string())?;
                tx.execute("INSERT INTO covers VALUES (?1, ?2)", params![c.item_id, jpeg]).map_err(text)?;
            }
            Ok(())
        })
    }
}

fn rows<T>(db: &Connection, sql: &str, map: impl FnMut(&rusqlite::Row) -> rusqlite::Result<T>) -> Result<Vec<T>> {
    let mut q = db.prepare(sql).map_err(text)?;
    let out = q.query_map([], map).map_err(text)?.collect::<rusqlite::Result<_>>().map_err(text);
    out
}

fn id_or_new(tx: &Transaction, id: String) -> Result<String> {
    if !id.is_empty() {
        return Ok(id);
    }
    tx.query_row("SELECT lower(hex(randomblob(12)))", [], |r| r.get(0)).map_err(text)
}

fn put_room(tx: &Transaction, room: Room) -> Result<String> {
    let id = id_or_new(tx, room.id)?;
    tx.execute(
        "INSERT INTO rooms VALUES (?1, ?2, (SELECT COALESCE(MAX(position), -1) + 1 FROM rooms)) ON CONFLICT (id) DO UPDATE SET name = excluded.name",
        [&id, &room.name],
    )
    .map_err(text)?;
    Ok(id)
}

/// Shelves are matched by row and column, so resizing keeps what is on them; books of a shelf
/// that is gone stay in the collection, off the shelves.
fn put_furniture(tx: &Transaction, f: Furniture) -> Result<String> {
    if f.shelves.is_empty() || f.shelves.len() > 400 || !(f.column_width_mm > 0.0) || f.shelves.iter().any(|s| !(s.height_mm > 0.0)) {
        return Err("badSize".into());
    }
    let id = id_or_new(tx, f.id)?;
    tx.execute(
        "INSERT INTO furniture VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, (SELECT COALESCE(MAX(position), -1) + 1 FROM furniture))
         ON CONFLICT (id) DO UPDATE SET room_id = excluded.room_id, name = excluded.name, kind = excluded.kind,
           finish = excluded.finish, column_width_mm = excluded.column_width_mm, depth_mm = excluded.depth_mm, max_load_g = excluded.max_load_g",
        params![id, f.room_id, f.name, f.kind, f.finish, f.column_width_mm, f.depth_mm, f.max_load_g],
    )
    .map_err(text)?;
    let mut q = tx.prepare("SELECT id, row, col FROM shelves WHERE furniture_id = ?1").map_err(text)?;
    let old: Vec<(String, i64, i64)> =
        q.query_map([&id], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?))).map_err(text)?.collect::<rusqlite::Result<_>>().map_err(text)?;
    for (shelf, row, col) in old {
        if !f.shelves.iter().any(|s| s.row == row && s.col == col) {
            tx.execute("DELETE FROM shelves WHERE id = ?1", [shelf]).map_err(text)?;
        }
    }
    for s in f.shelves {
        tx.execute(
            "INSERT INTO shelves VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT (furniture_id, row, col) DO UPDATE SET height_mm = excluded.height_mm, max_load_g = excluded.max_load_g",
            params![id_or_new(tx, s.id)?, id, s.row, s.col, s.height_mm, s.max_load_g],
        )
        .map_err(text)?;
    }
    pack(tx, None)?;
    Ok(id)
}

fn put_item(tx: &Transaction, item: Item) -> Result<String> {
    if item.title.trim().is_empty() {
        return Err("noTitle".into());
    }
    let before = if item.id.is_empty() { None } else { shelf_of(tx, &item.id)? };
    let known = !item.id.is_empty() && tx.query_row("SELECT 1 FROM items WHERE id = ?1", [&item.id], |_| Ok(())).optional().map_err(text)?.is_some();
    let id = id_or_new(tx, item.id)?;
    let end = on_shelf(tx, item.shelf_id.as_deref())?.len() as i64;
    tx.execute(
        "INSERT INTO items VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21)
         ON CONFLICT (id) DO UPDATE SET title = excluded.title, series = excluded.series, number = excluded.number,
           authors = excluded.authors, publisher = excluded.publisher, year = excluded.year, isbn = excluded.isbn,
           format = excluded.format, paper = excluded.paper, pages = excluded.pages, height_mm = excluded.height_mm,
           width_mm = excluded.width_mm, thickness_mm = excluded.thickness_mm, weight_g = excluded.weight_g,
           spine_color = excluded.spine_color, source = excluded.source, source_url = excluded.source_url, notes = excluded.notes",
        params![
            id, item.title.trim(), item.series, item.number, item.authors, item.publisher, item.year, item.isbn, item.format, item.paper,
            item.pages, item.height_mm, item.width_mm, item.thickness_mm, item.weight_g, item.spine_color, item.source, item.source_url,
            item.notes, item.shelf_id, end
        ],
    )
    .map_err(text)?;
    if known && before != item.shelf_id {
        tx.execute("UPDATE items SET shelf_id = ?2, position = ?3 WHERE id = ?1", params![id, item.shelf_id, end]).map_err(text)?;
        pack(tx, before.as_deref())?;
    }
    Ok(id)
}

fn shelf_of(tx: &Transaction, item: &str) -> Result<Option<String>> {
    Ok(tx.query_row("SELECT shelf_id FROM items WHERE id = ?1", [item], |r| r.get(0)).optional().map_err(text)?.flatten())
}

fn on_shelf(tx: &Transaction, shelf: Option<&str>) -> Result<Vec<String>> {
    let mut q = tx.prepare("SELECT id FROM items WHERE shelf_id IS ?1 ORDER BY position, rowid").map_err(text)?;
    let ids = q.query_map([shelf], |r| r.get(0)).map_err(text)?.collect::<rusqlite::Result<_>>().map_err(text);
    ids
}

/// Closes the gaps in a shelf's positions.
fn pack(tx: &Transaction, shelf: Option<&str>) -> Result<()> {
    for (position, id) in on_shelf(tx, shelf)?.iter().enumerate() {
        tx.execute("UPDATE items SET position = ?2 WHERE id = ?1 AND position <> ?2", params![id, position as i64]).map_err(text)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn store() -> Store {
        Store::prepare(Connection::open_in_memory().unwrap()).unwrap()
    }

    fn bookcase(room_id: &str, rows: i64) -> Furniture {
        let shelves = (0..rows).map(|row| Shelf { id: String::new(), row, col: 0, height_mm: 300.0, max_load_g: Some(20_000.0) }).collect();
        Furniture { id: String::new(), room_id: room_id.into(), name: "A".into(), kind: "shelf".into(), finish: "oak".into(), column_width_mm: 800.0, depth_mm: 280.0, max_load_g: Some(90_000.0), shelves }
    }

    fn book(title: &str, shelf: &str) -> Item {
        Item { title: title.into(), format: "manga".into(), shelf_id: Some(shelf.into()), ..Default::default() }
    }

    /// A store with a two-shelf bookcase and books a, b, c on the first shelf.
    fn filled() -> (Store, Vec<String>, Vec<String>) {
        let mut s = store();
        let room = s.save_room(Room { id: String::new(), name: "Office".into() }).unwrap();
        s.save_furniture(bookcase(&room, 2)).unwrap();
        let shelves: Vec<String> = s.load().unwrap().furniture[0].shelves.iter().map(|x| x.id.clone()).collect();
        let ids = s.save_items(["a", "b", "c"].iter().map(|t| book(t, &shelves[0])).collect()).unwrap();
        (s, shelves, ids)
    }

    fn titles(s: &Store, shelf: Option<&str>) -> String {
        let mut items: Vec<Item> = s.load().unwrap().items.into_iter().filter(|i| i.shelf_id.as_deref() == shelf).collect();
        items.sort_by_key(|i| i.position);
        assert!(items.iter().enumerate().all(|(n, i)| i.position == n as i64), "positions have gaps");
        items.into_iter().map(|i| i.title).collect()
    }

    #[test]
    fn moves_within_and_between_shelves() {
        let (mut s, shelves, ids) = filled();
        s.move_items(&ids[..1], Some(&shelves[0]), 2).unwrap();
        assert_eq!(titles(&s, Some(&shelves[0])), "bca");
        s.move_items(&ids[1..2], Some(&shelves[1]), 9).unwrap();
        assert_eq!((titles(&s, Some(&shelves[0])), titles(&s, Some(&shelves[1]))), ("ca".into(), "b".into()));
        s.move_items(&[ids[2].clone(), ids[1].clone()], None, 0).unwrap();
        assert_eq!((titles(&s, None), titles(&s, Some(&shelves[0]))), ("cb".into(), "a".into()));
    }

    #[test]
    fn fewer_shelves_keep_the_books() {
        let (mut s, shelves, ids) = filled();
        s.move_items(&ids[2..], Some(&shelves[1]), 0).unwrap();
        let mut f = s.load().unwrap().furniture.remove(0);
        f.shelves.pop();
        s.save_furniture(f).unwrap();
        assert_eq!((titles(&s, Some(&shelves[0])), titles(&s, None)), ("ab".into(), "c".into()));
    }

    #[test]
    fn deleting_a_room_keeps_the_books() {
        let (mut s, _, _) = filled();
        let room = s.load().unwrap().rooms[0].id.clone();
        s.delete_room(&room).unwrap();
        let state = s.load().unwrap();
        assert!(state.furniture.is_empty());
        assert_eq!(titles(&s, None).len(), 3);
    }

    #[test]
    fn editing_keeps_the_place_and_the_cover() {
        let (mut s, shelves, ids) = filled();
        s.set_cover(&ids[0], b"jpeg", "#112233").unwrap();
        let mut a = s.load().unwrap().items.into_iter().find(|i| i.id == ids[0]).unwrap();
        assert_eq!((a.has_cover, a.spine_color.as_str()), (true, "#112233"));
        a.title = "z".into();
        s.save_items(vec![a.clone()]).unwrap();
        assert_eq!(titles(&s, Some(&shelves[0])), "zbc");
        assert!(s.cover(&ids[0]).unwrap().is_some());
        a.shelf_id = Some(shelves[1].clone());
        s.save_items(vec![a]).unwrap();
        assert_eq!((titles(&s, Some(&shelves[0])), titles(&s, Some(&shelves[1]))), ("bc".into(), "z".into()));
    }

    #[test]
    fn a_backup_restores_everything() {
        let (mut s, shelves, ids) = filled();
        s.set_cover(&ids[1], b"jpeg", "#112233").unwrap();
        s.move_items(&ids[..1], Some(&shelves[0]), 2).unwrap();
        let json = serde_json::to_string(&s.export().unwrap()).unwrap();
        let mut other = filled().0;
        other.import(serde_json::from_str(&json).unwrap()).unwrap();
        assert_eq!(serde_json::to_string(&other.export().unwrap()).unwrap(), json);
    }

    #[test]
    fn a_broken_backup_changes_nothing() {
        let (mut s, shelves, _) = filled();
        let mut bad = s.export().unwrap();
        bad.covers.push(BackupCover { item_id: "nobody".into(), data: "AAAA".into() });
        assert!(s.import(bad).is_err());
        assert_eq!(titles(&s, Some(&shelves[0])), "abc");
    }
}
