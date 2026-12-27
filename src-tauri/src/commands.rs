//! What the interface can ask for (`src/lib/api.ts`). Errors are short codes the interface
//! translates (`errors.*` in the locales), or SQLite's own message.
use crate::model::{AppState, BookHit, BookInfo, Furniture, Item, Room};
use crate::store::Store;
use crate::{covers, metadata, ocr};
use base64::{engine::general_purpose::STANDARD, Engine};
use std::sync::{Mutex, MutexGuard};
use tauri::State;

pub struct Db(pub Mutex<Store>);

impl Db {
    /// A panic while holding the lock leaves an open transaction rolled back, so go on.
    fn store(&self) -> MutexGuard<'_, Store> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }
}

type Reply<T> = Result<T, String>;

#[tauri::command]
pub fn load_state(db: State<Db>) -> Reply<AppState> {
    db.store().load()
}

#[tauri::command]
pub fn save_room(db: State<Db>, room: Room) -> Reply<String> {
    db.store().save_room(room)
}

#[tauri::command]
pub fn delete_room(db: State<Db>, id: String) -> Reply<()> {
    db.store().delete_room(&id)
}

#[tauri::command]
pub fn save_furniture(db: State<Db>, furniture: Furniture) -> Reply<String> {
    db.store().save_furniture(furniture)
}

#[tauri::command]
pub fn delete_furniture(db: State<Db>, id: String) -> Reply<()> {
    db.store().delete_furniture(&id)
}

#[tauri::command]
pub fn save_items(db: State<Db>, items: Vec<Item>) -> Reply<Vec<String>> {
    db.store().save_items(items)
}

#[tauri::command]
pub fn delete_items(db: State<Db>, ids: Vec<String>) -> Reply<()> {
    db.store().delete_items(&ids)
}

#[tauri::command]
pub fn move_items(db: State<Db>, ids: Vec<String>, shelf_id: Option<String>, index: usize) -> Reply<()> {
    db.store().move_items(&ids, shelf_id.as_deref(), index)
}

/// A cover as a data: address, or null.
#[tauri::command]
pub fn cover(db: State<Db>, id: String) -> Reply<Option<String>> {
    Ok(db.store().cover(&id)?.map(|jpeg| format!("data:image/jpeg;base64,{}", STANDARD.encode(jpeg))))
}

/// A picture the user chose, in base64.
#[tauri::command(async)]
pub fn set_cover(db: State<Db>, id: String, data: String) -> Reply<()> {
    let bytes = STANDARD.decode(data).map_err(|_| "badImage".to_string())?;
    let (jpeg, color) = covers::prepare(&bytes)?;
    db.store().set_cover(&id, &jpeg, &color)
}

/// A database's cover for these items (volumes added together share it).
#[tauri::command]
pub async fn fetch_cover(db: State<'_, Db>, ids: Vec<String>, url: String) -> Reply<()> {
    let (jpeg, color) = covers::prepare(&covers::download(&url).await?)?;
    let mut store = db.store();
    ids.iter().try_for_each(|id| store.set_cover(id, &jpeg, &color))
}

#[tauri::command]
pub async fn lookup_code(code: String) -> Reply<BookInfo> {
    metadata::lookup_code(&code).await
}

#[tauri::command]
pub async fn search_books(query: String) -> Reply<Vec<BookHit>> {
    metadata::open_library::search(&query).await
}

#[tauri::command]
pub async fn search_issues(series: String, number: String) -> Reply<Vec<BookHit>> {
    metadata::comics_org::search(&series, &number).await
}

#[tauri::command]
pub async fn book_details(source: String, key: String) -> Reply<BookInfo> {
    metadata::details(&source, &key).await
}

/// The lines of text in a photo (JPEG in base64), read on the device.
#[tauri::command]
pub async fn read_text(app: tauri::AppHandle, data: String) -> Reply<Vec<ocr::Line>> {
    ocr::read(&app, STANDARD.decode(data).map_err(|_| "badImage".to_string())?).await
}

/// Focuses the barcode scanner on a point of the page (Android).
#[tauri::command]
pub async fn focus_camera(app: tauri::AppHandle, x: f32, y: f32) -> Reply<bool> {
    ocr::focus(&app, x, y).await
}

#[tauri::command(async)]
pub fn export_backup(db: State<Db>) -> Reply<String> {
    serde_json::to_string(&db.store().export()?).map_err(|e| e.to_string())
}

#[tauri::command(async)]
pub fn import_backup(db: State<Db>, json: String) -> Reply<()> {
    let backup = serde_json::from_str(&json).map_err(|_| "notABackup".to_string())?;
    db.store().import(backup)
}
