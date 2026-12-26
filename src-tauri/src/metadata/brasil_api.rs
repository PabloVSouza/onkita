//! BrasilAPI (https://brasilapi.com.br): Brazilian ISBNs, from the Câmara Brasileira do Livro and
//! others. Sizes are height and width; thickness and weight are not given.
use super::{get, parse};
use crate::model::BookInfo;
use serde::Deserialize;

pub const NAME: &str = "BrasilAPI";

#[derive(Deserialize)]
struct Dimensions {
    width: f64,
    height: f64,
    unit: String,
}

#[derive(Deserialize)]
struct Book {
    title: String,
    subtitle: Option<String>,
    authors: Option<Vec<String>>,
    publisher: Option<String>,
    dimensions: Option<Dimensions>,
    year: Option<i64>,
    page_count: Option<i64>,
    subjects: Option<Vec<String>>,
}

pub async fn lookup(isbn: &str) -> Result<Option<BookInfo>, String> {
    let url = format!("https://brasilapi.com.br/api/isbn/v1/{isbn}");
    Ok(get::<Book>(&url, &[]).await?.map(|book| describe(book, isbn, url)))
}

fn describe(book: Book, isbn: &str, url: String) -> BookInfo {
    let (height_mm, width_mm, _) = match &book.dimensions {
        Some(d) => parse::dimensions(&format!("{} x {} {}", d.width, d.height, if d.unit == "INCH" { "in" } else { "cm" })),
        None => (None, None, None),
    };
    let pages = book.page_count.filter(|p| *p > 0);
    BookInfo {
        title: match book.subtitle.filter(|s| !s.is_empty()) {
            Some(subtitle) => format!("{}: {subtitle}", book.title),
            None => book.title,
        },
        authors: book.authors.unwrap_or_default().join(", "),
        publisher: book.publisher.unwrap_or_default(),
        year: book.year,
        isbn: isbn.into(),
        format: parse::format("", &book.subjects.unwrap_or_default().join("; "), pages),
        pages,
        height_mm,
        width_mm,
        source: NAME.into(),
        source_url: url,
        ..Default::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_reply() {
        let json = r#"{"title":"Akira","subtitle":null,"authors":["KATSUHIRO OTOMO"],"publisher":"Japorama",
          "dimensions":{"width":17.5,"height":25.7,"unit":"CENTIMETER"},"year":2017,"page_count":364,"subjects":["mangá"]}"#;
        let book = describe(serde_json::from_str(json).unwrap(), "9788545702870", String::new());
        assert_eq!((book.height_mm, book.width_mm, book.pages), (Some(257.0), Some(175.0), Some(364)));
        assert_eq!(book.format, "manga");
    }
}
