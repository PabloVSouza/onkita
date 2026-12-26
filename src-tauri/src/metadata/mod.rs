//! Books in public databases that need no key: Open Library (books everywhere), BrasilAPI
//! (Brazilian ISBNs) and the Grand Comics Database (comic issues).
mod brasil_api;
pub mod comics_org;
pub mod open_library;
mod parse;

use crate::http;
use crate::model::BookInfo;
use serde::de::DeserializeOwned;

const MAX_REPLY: usize = 16 << 20;

/// JSON from a database; `None` when it answers that it has no such thing.
async fn get<T: DeserializeOwned>(url: &str, query: &[(&str, &str)]) -> Result<Option<T>, String> {
    let reply = http::client()?.get(url).query(query).send().await.map_err(|_| "network".to_string())?;
    match reply.status().as_u16() {
        400 | 404 => return Ok(None),
        429 => return Err("busy".into()),
        200 => {}
        _ => return Err("unavailable".into()),
    }
    let body = http::read_limited(reply, MAX_REPLY).await?;
    serde_json::from_slice(&body).map(Some).map_err(|_| "unavailable".into())
}

/// The book with an ISBN. Both databases are asked for a Brazilian one: BrasilAPI's answer comes
/// first and Open Library fills in what it lacks (the cover, often the weight).
pub async fn lookup_code(code: &str) -> Result<BookInfo, String> {
    let isbn = parse::isbn13(code).ok_or("badIsbn")?;
    let brazilian = isbn.starts_with("97885") || isbn.starts_with("97865");
    let (brazil, open) = tokio::join!(
        async { if brazilian { brasil_api::lookup(&isbn).await } else { Ok(None) } },
        open_library::lookup(&isbn),
    );
    match (brazil, open) {
        (Ok(Some(a)), Ok(Some(b))) => Ok(merge(a, b)),
        (Ok(Some(a)), _) | (_, Ok(Some(a))) => Ok(a),
        (Err(e), _) | (_, Err(e)) => Err(e),
        _ => Err("notFound".into()),
    }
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

            let books = open_library::search("akira otomo").await.unwrap();
            assert!(!details(&books[0].source, &books[0].key).await.unwrap().title.is_empty());

            let issues = comics_org::search("batman", "497").await.unwrap();
            let batman = details(&issues[0].source, &issues[0].key).await.unwrap();
            assert_eq!((batman.pages, batman.format.as_str(), batman.number.as_str()), (Some(36), "issue", "497"), "{batman:?}");
            assert_eq!(lookup_code("9788500000003").await.unwrap_err(), "notFound");
        });
    }
}
