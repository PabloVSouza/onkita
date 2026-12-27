//! OPAC SBN (https://opac.sbn.it): the catalogue the Italian libraries share, under CC BY 3.0.
use super::{get, marc, parse};
use crate::model::BookInfo;
use serde::Deserialize;

pub const NAME: &str = "OPAC SBN";
const API: &str = "https://opac.sbn.it/opacmobilegw";

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Found {
    #[serde(default)]
    brief_records: Vec<Brief>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Brief {
    codice_identificativo: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Record {
    titolo: String,
    autore_principale: Option<String>,
    pubblicazione: Option<String>,
    descrizione_fisica: Option<String>,
}

pub fn italian(isbn: &str) -> bool {
    isbn.starts_with("97888") || isbn.starts_with("97912")
}

pub async fn lookup(isbn: &str) -> Result<Option<BookInfo>, String> {
    let found: Option<Found> = get(&format!("{API}/search.json"), &[("isbn", isbn)]).await?;
    let Some(brief) = found.and_then(|f| f.brief_records.into_iter().next()) else { return Ok(None) };
    let id = brief.codice_identificativo.replace('\\', "");
    Ok(get::<Record>(&format!("{API}/full.json"), &[("bid", &id)]).await?.map(|record| describe(record, isbn)))
}

/// "1984 / George Orwell ; traduzione di ...", "Milano : Mondadori, 2019", "XII, 341 p. ; 20 cm"
fn describe(record: Record, isbn: &str) -> BookInfo {
    let title = record.titolo.split(" / ").next().unwrap_or_default().replace(" : ", ": ").replace('*', "");
    let imprint = record.pubblicazione.unwrap_or_default();
    let publisher = imprint.split_once(" : ").map(|(_, rest)| rest.rsplit_once(", ").map_or(rest, |(name, _)| name)).unwrap_or_default();
    let extent = record.descrizione_fisica.unwrap_or_default();
    let (pages, size) = extent.split_once(';').unwrap_or((&extent, ""));
    let pages = parse::pages(pages);
    let (height_mm, width_mm) = parse::shelf_size(size);
    BookInfo {
        title: title.trim().into(),
        // dates come with the name: "Alfani, Guido <1976- >"
        authors: marc::given_first(record.autore_principale.unwrap_or_default().split('<').next().unwrap_or_default()),
        publisher: publisher.trim().into(),
        year: parse::year(&imprint),
        isbn: isbn.into(),
        format: parse::format("", "", pages),
        pages,
        height_mm,
        width_mm,
        source: NAME.into(),
        ..Default::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_record() {
        let json = r#"{"titolo":"1984 / George Orwell ; traduzione di Stefano Manferlotti","autorePrincipale":"Orwell, George <1903-1950>",
          "pubblicazione":"Milano : Mondadori, 2019","descrizioneFisica":"XII, 341 p. ; 20 cm"}"#;
        let book = describe(serde_json::from_str(json).unwrap(), "9788804668237");
        assert_eq!((book.title.as_str(), book.authors.as_str(), book.publisher.as_str()), ("1984", "George Orwell", "Mondadori"));
        assert_eq!((book.pages, book.height_mm, book.year), (Some(341), Some(200.0), Some(2019)));
    }
}
