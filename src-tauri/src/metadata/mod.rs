//! Books in public databases that need no key: Open Library (books everywhere), BrasilAPI
//! (Brazilian ISBNs), the libraries of several countries, Inventaire (books everywhere) and the
//! Grand Comics Database (comic issues).
mod brasil_api;
pub mod comics_org;
pub mod open_library;
mod inventaire;
mod libraries;
mod marc;
mod parse;
mod sbn;

use crate::http;
use crate::model::BookInfo;
use futures_util::future::join_all;
use serde::de::DeserializeOwned;
use std::{future::Future, time::Duration};

const MAX_REPLY: usize = 16 << 20;

/// JSON from a database; `None` when it answers that it has no such thing.
async fn get<T: DeserializeOwned>(url: &str, query: &[(&str, &str)]) -> Result<Option<T>, String> {
    let Some(body) = get_bytes(url, query).await? else { return Ok(None) };
    serde_json::from_slice(&body).map(Some).map_err(|_| "unavailable".into())
}

async fn get_bytes(url: &str, query: &[(&str, &str)]) -> Result<Option<Vec<u8>>, String> {
    let reply = http::send(http::client()?.get(url).query(query)).await?;
    match reply.status().as_u16() {
        400 | 404 => return Ok(None),
        429 => return Err("busy".into()),
        200 => {}
        _ => return Err("unavailable".into()),
    }
    http::read_limited(reply, MAX_REPLY).await.map(Some)
}

/// How long a library gets before the others go on without it.
const PATIENCE: Duration = Duration::from_secs(10);

/// The book with an ISBN, first from the databases of its country and Open Library. The
/// country's answer comes first and Open Library fills in what it lacks (the cover, often the
/// weight). When neither has it, those with books from everywhere are asked.
pub async fn lookup_code(code: &str) -> Result<BookInfo, String> {
    let isbn = parse::isbn13(code).ok_or("badIsbn")?;
    let (national, open) = tokio::join!(patient(national(&isbn)), open_library::lookup(&isbn));
    let failed = match (national, open) {
        (Ok(Some(a)), Ok(Some(b))) => return Ok(merge(a, b)),
        (Ok(Some(a)), _) | (_, Ok(Some(a))) => return Ok(a),
        (Err(e), _) | (_, Err(e)) => Some(e),
        _ => None,
    };
    let libraries = join_all(libraries::foreign(&isbn).map(|library| patient(library.ask(&isbn, &isbn))));
    let (inventaire, found) = tokio::join!(patient(inventaire::lookup(&isbn)), libraries);
    let found = found.into_iter().chain([inventaire]).filter_map(|answer| answer.ok().flatten());
    found.reduce(merge).ok_or_else(|| failed.unwrap_or_else(|| "notFound".into()))
}

async fn national(isbn: &str) -> Result<Option<BookInfo>, String> {
    if isbn.starts_with("97885") || isbn.starts_with("97865") {
        return brasil_api::lookup(isbn).await;
    }
    if sbn::italian(isbn) {
        return sbn::lookup(isbn).await;
    }
    match libraries::national(isbn) {
        Some(library) => library.lookup(isbn).await,
        None => Ok(None),
    }
}

async fn patient(answer: impl Future<Output = Result<Option<BookInfo>, String>>) -> Result<Option<BookInfo>, String> {
    tokio::time::timeout(PATIENCE, answer).await.unwrap_or_else(|_| Err("unavailable".into()))
}

pub async fn details(source: &str, key: &str) -> Result<BookInfo, String> {
    let found = match source {
        open_library::NAME => open_library::edition(key).await?,
        comics_org::NAME => comics_org::issue(key).await?,
        _ => None,
    };
    found.ok_or_else(|| "notFound".into())
}

fn merge(first: BookInfo, second: BookInfo) -> BookInfo {
    let pick = |a: String, b: String| if a.is_empty() { b } else { a };
    BookInfo {
        title: pick(first.title, second.title),
        series: pick(first.series, second.series),
        number: pick(first.number, second.number),
        authors: pick(first.authors, second.authors),
        publisher: pick(first.publisher, second.publisher),
        year: first.year.or(second.year),
        isbn: first.isbn,
        format: pick(first.format, second.format),
        pages: first.pages.or(second.pages),
        height_mm: first.height_mm.or(second.height_mm),
        width_mm: first.width_mm.or(second.width_mm),
        thickness_mm: first.thickness_mm.or(second.thickness_mm),
        weight_g: first.weight_g.or(second.weight_g),
        cover_url: pick(first.cover_url, second.cover_url),
        source: first.source,
        source_url: first.source_url,
    }
}

/// Against the real databases: `cargo test -- --ignored`.
#[cfg(test)]
mod live {
    use super::*;

    #[test]
    #[ignore = "asks the public databases"]
    fn the_databases_answer_as_expected() {
        tauri::async_runtime::block_on(async {
            let watchmen = lookup_code("9780930289232").await.unwrap();
            assert_eq!((watchmen.title.as_str(), watchmen.pages, watchmen.format.as_str()), ("Watchmen", Some(334), "trade"));
            assert!(watchmen.weight_g.is_some() && watchmen.authors.contains("Moore"));
            crate::covers::prepare(&crate::covers::download(&watchmen.cover_url).await.unwrap()).unwrap();

            let akira = lookup_code("978-85-457-0287-0").await.unwrap();
            assert_eq!((akira.height_mm, akira.source.as_str()), (Some(257.0), "BrasilAPI"));

            let cat = lookup_code("978-989-740-118-3").await.unwrap();
            assert_eq!((cat.title.as_str(), cat.pages, cat.source.as_str()), ("Missão gato feliz", Some(219), "PORBASE"));
            crate::covers::prepare(&crate::covers::download(&cat.cover_url).await.unwrap()).unwrap();
            let old = libraries::national("9789722322089").unwrap().lookup("9789722322089").await.unwrap();
            assert!(old.is_some(), "only there by its 10 digits");

            let books = open_library::search("akira otomo").await.unwrap();
            assert!(!details(&books[0].source, &books[0].key).await.unwrap().title.is_empty());

            let issues = comics_org::search("batman", "497").await.unwrap();
            let batman = details(&issues[0].source, &issues[0].key).await.unwrap();
            assert_eq!((batman.pages, batman.format.as_str(), batman.number.as_str()), (Some(36), "issue", "497"), "{batman:?}");
            assert_eq!(lookup_code("9788500000003").await.unwrap_err(), "notFound");
        });
    }

    /// Each library by a book of its country, asked directly: Open Library has some of them too.
    #[test]
    #[ignore = "asks the public databases"]
    fn every_library_answers() {
        tauri::async_runtime::block_on(async {
            let books = [
                ("9788437604947", "Cien años de soledad"),
                ("9782070612758", "Le petit prince"),
                ("9783551551672", "Harry Potter und der Stein der Weisen"),
                ("9788375780635", "Ostatnie życzenie"),
                ("9789129697704", "Harry Potter och de vises sten"),
                ("9788205400986", "Hvit støy"),
                ("9788804668237", "1984"),
                ("9789897401183", "Missão gato feliz"),
            ];
            for (isbn, title) in books {
                let book = national(isbn).await.unwrap().unwrap();
                println!("{book:?}");
                assert_eq!(book.title, title);
                assert!(book.pages.is_some() && !book.authors.is_empty() && !book.publisher.is_empty(), "{book:?}");
            }
            assert!(inventaire::lookup("9782070612758").await.unwrap().unwrap().authors.contains("Saint-Exupéry"));
            let swiss = libraries::foreign("").find(|l| l.name == "swisscovery").unwrap();
            assert!(swiss.ask("9783981068115", "9783981068115").await.unwrap().is_some());
        });
    }

    /// `ISBNS="978... 978..." cargo test --lib -- --ignored --nocapture asked_for`
    #[test]
    #[ignore = "asks the public databases"]
    fn asked_for() {
        tauri::async_runtime::block_on(async {
            for isbn in std::env::var("ISBNS").unwrap_or_default().split_whitespace() {
                match lookup_code(isbn).await {
                    Ok(b) => println!("{isbn} OK {} | {} | {} | {} | {:?} {:?} {:?} {}", b.source, b.title, b.authors, b.publisher, b.year, b.pages, b.height_mm, b.format),
                    Err(e) => println!("{isbn} {e}"),
                }
            }
        });
    }
}
