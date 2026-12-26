//! Open Library (https://openlibrary.org/developers/api): editions with their size, pages and
//! sometimes weight, and covers.
use super::{get, parse};
use crate::model::{BookHit, BookInfo};
use serde::Deserialize;

pub const NAME: &str = "Open Library";
const SITE: &str = "https://openlibrary.org";

#[derive(Deserialize, Default)]
#[serde(default)]
struct Edition {
    key: String,
    title: String,
    subtitle: String,
    publishers: Vec<String>,
    publish_date: String,
    number_of_pages: Option<i64>,
    physical_format: String,
    physical_dimensions: String,
    weight: String,
    subjects: Vec<String>,
    genres: Vec<String>,
    covers: Vec<i64>,
    isbn_13: Vec<String>,
    isbn_10: Vec<String>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct SearchReply {
    docs: Vec<Work>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct Work {
    title: String,
    author_name: Vec<String>,
    first_publish_year: Option<i64>,
    cover_i: Option<i64>,
    subject: Vec<String>,
    editions: Editions,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct Editions {
    docs: Vec<EditionHit>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct EditionHit {
    key: String,
    title: String,
    cover_i: Option<i64>,
    publisher: Vec<String>,
    publish_year: Vec<i64>,
}

fn cover(id: i64, size: char) -> String {
    format!("https://covers.openlibrary.org/b/id/{id}-{size}.jpg")
}

pub async fn lookup(isbn: &str) -> Result<Option<BookInfo>, String> {
    read(&format!("{SITE}/isbn/{isbn}.json"), &format!("isbn:{isbn}"), isbn).await
}

/// An edition by its key ("/books/OL8359641M").
pub async fn edition(key: &str) -> Result<Option<BookInfo>, String> {
    let id = key.strip_prefix("/books/").filter(|id| id.chars().all(|c| c.is_ascii_alphanumeric())).ok_or("notFound")?;
    read(&format!("{SITE}/books/{id}.json"), &format!("edition_key:{id}"), "").await
}

/// The edition, and its work from the search (editions only point to their authors).
async fn read(url: &str, query: &str, isbn: &str) -> Result<Option<BookInfo>, String> {
    let search = format!("{SITE}/search.json");
    let fields = [("q", query), ("limit", "1"), ("fields", "title,author_name,subject")];
    let (edition, works) = tokio::join!(get::<Edition>(url, &[]), get::<SearchReply>(&search, &fields));
    // without the work there is still a book, only without authors
    let work = works.ok().flatten().and_then(|r| r.docs.into_iter().next()).unwrap_or_default();
    Ok(edition?.filter(|e| !e.title.is_empty()).map(|e| describe(e, work, isbn)))
}

fn describe(e: Edition, work: Work, isbn: &str) -> BookInfo {
    let (height_mm, width_mm, thickness_mm) = parse::dimensions(&e.physical_dimensions);
    let pages = e.number_of_pages.filter(|p| *p > 0);
    let own = e.isbn_13.iter().chain(&e.isbn_10).find_map(|i| parse::isbn13(i)).unwrap_or_default();
    let subjects = [e.subjects, e.genres, work.subject].concat().join("; ");
    BookInfo {
        title: if e.subtitle.is_empty() { e.title } else { format!("{}: {}", e.title, e.subtitle) },
        authors: work.author_name.join(", "),
        publisher: e.publishers.join(", "),
        year: parse::year(&e.publish_date),
        isbn: if isbn.is_empty() { own } else { isbn.into() },
        format: parse::format(&e.physical_format, &subjects, pages),
        pages,
        height_mm,
        width_mm,
        thickness_mm,
        weight_g: parse::weight(&e.weight),
        cover_url: e.covers.into_iter().find(|id| *id > 0).map(|id| cover(id, 'L')).unwrap_or_default(),
        source: NAME.into(),
        source_url: format!("{SITE}{}", e.key),
        ..Default::default()
    }
}

pub async fn search(query: &str) -> Result<Vec<BookHit>, String> {
    // without the work's "key", Open Library leaves its editions empty
    let fields = "key,title,author_name,first_publish_year,cover_i,editions,editions.key,editions.title,editions.cover_i,editions.publisher,editions.publish_year";
    let reply: Option<SearchReply> = get(&format!("{SITE}/search.json"), &[("q", query), ("limit", "20"), ("fields", fields)]).await?;
    Ok(reply.unwrap_or_default().docs.into_iter().filter_map(hit).collect())
}

fn hit(work: Work) -> Option<BookHit> {
    let e = work.editions.docs.into_iter().next()?;
    let publisher = e.publisher.into_iter().next();
    Some(BookHit {
        source: NAME.into(),
        key: e.key,
        title: if e.title.is_empty() { work.title } else { e.title },
        detail: [Some(work.author_name.join(", ")), publisher].into_iter().flatten().filter(|s| !s.is_empty()).collect::<Vec<_>>().join(" · "),
        year: e.publish_year.first().copied().or(work.first_publish_year),
        cover_url: e.cover_i.or(work.cover_i).map(|id| cover(id, 'M')).unwrap_or_default(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_an_edition() {
        let json = r#"{"key":"/books/OL8359641M","title":"Watchmen","publishers":["DC Comics"],"number_of_pages":334,"weight":"1.4 pounds",
          "covers":[-1,710360],"physical_format":"Paperback","subjects":["Graphic Novels"],"publish_date":"April 1, 1995",
          "physical_dimensions":"10.1 x 6.6 x 0.8 inches","isbn_10":["0930289234"]}"#;
        let work = Work { author_name: vec!["Alan Moore".into(), "Dave Gibbons".into()], ..Default::default() };
        let book = describe(serde_json::from_str(json).unwrap(), work, "");
        assert_eq!((book.isbn.as_str(), book.format.as_str(), book.year), ("9780930289232", "trade", Some(1995)));
        assert_eq!((book.weight_g.map(f64::round), book.thickness_mm.map(f64::round)), (Some(635.0), Some(20.0)));
        assert_eq!(book.cover_url, "https://covers.openlibrary.org/b/id/710360-L.jpg");
        assert_eq!(book.authors, "Alan Moore, Dave Gibbons");
    }
}
