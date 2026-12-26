//! What the app keeps and what it sends to the interface (`src/lib/types.ts` mirrors it).
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Room {
    #[serde(default)]
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Shelf {
    #[serde(default)]
    pub id: String,
    /// From the top, from 0.
    pub row: i64,
    /// From the left, from 0.
    pub col: i64,
    /// Free height inside, in mm.
    pub height_mm: f64,
    /// What the maker says it holds; unknown when empty.
    pub max_load_g: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Furniture {
    #[serde(default)]
    pub id: String,
    pub room_id: String,
    pub name: String,
    /// "shelf" (open), "cabinet" (glass doors) or "closet" (wooden doors).
    pub kind: String,
    pub finish: String,
    /// Free width of one column, in mm.
    pub column_width_mm: f64,
    pub depth_mm: f64,
    /// What the whole piece holds, by its maker (or its wall fixings); unknown when empty.
    #[serde(default)]
    pub max_load_g: Option<f64>,
    pub shelves: Vec<Shelf>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Item {
    pub id: String,
    pub title: String,
    pub series: String,
    pub number: String,
    pub authors: String,
    pub publisher: String,
    pub year: Option<i64>,
    pub isbn: String,
    pub format: String,
    /// Empty: the format's usual paper.
    pub paper: String,
    pub pages: Option<i64>,
    pub height_mm: Option<f64>,
    pub width_mm: Option<f64>,
    pub thickness_mm: Option<f64>,
    pub weight_g: Option<f64>,
    pub spine_color: String,
    pub source: String,
    pub source_url: String,
    pub notes: String,
    pub has_cover: bool,
    pub shelf_id: Option<String>,
    pub position: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    pub version: String,
    pub rooms: Vec<Room>,
    pub furniture: Vec<Furniture>,
    pub items: Vec<Item>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupCover {
    pub item_id: String,
    /// JPEG, in base64.
    pub data: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Backup {
    pub app: String,
    pub format: i64,
    pub rooms: Vec<Room>,
    pub furniture: Vec<Furniture>,
    pub items: Vec<Item>,
    pub covers: Vec<BackupCover>,
}

/// A book as a public database describes it. Empty means the database doesn't say.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct BookInfo {
    pub title: String,
    pub series: String,
    pub number: String,
    pub authors: String,
    pub publisher: String,
    pub year: Option<i64>,
    pub isbn: String,
    pub format: String,
    pub pages: Option<i64>,
    pub height_mm: Option<f64>,
    pub width_mm: Option<f64>,
    pub thickness_mm: Option<f64>,
    pub weight_g: Option<f64>,
    pub cover_url: String,
    pub source: String,
    pub source_url: String,
}

/// A search result: enough to recognize the book; `book_details` gets the rest by `key`.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct BookHit {
    pub source: String,
    pub key: String,
    pub title: String,
    pub detail: String,
    pub year: Option<i64>,
    pub cover_url: String,
}
