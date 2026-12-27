//! Library catalogues that anyone may ask, with no key, and whose data is free to use:
//! CC0 for Germany, Poland, Portugal, Spain and Sweden, Licence Ouverte for France, NLOD for
//! Norway, and "free for general use" for Switzerland. Settings credits them all.
use super::marc::{self, Dialect};
use super::{get_bytes, parse};
use crate::model::BookInfo;

pub struct Library {
    pub name: &'static str,
    /// How the ISBNs of its country start.
    groups: &'static [&'static str],
    dialect: Dialect,
    url: &'static str,
    query: &'static [(&'static str, &'static str)],
}

const ALMA: [(&str, &str); 5] =
    [("version", "1.2"), ("operation", "searchRetrieve"), ("maximumRecords", "5"), ("recordSchema", "marcxml"), ("query", "alma.isbn={}")];

/// In the parameters, `{}` is the ISBN.
const LIBRARIES: [Library; 8] = [
    Library {
        name: "PORBASE",
        groups: &["978972", "978989"],
        dialect: Dialect::Unimarc,
        url: "https://urn.porbase.org/isbn/unimarc/xml",
        query: &[("id", "{}")],
    },
    Library { name: "Biblioteca Nacional de España", groups: &["97884", "97913"], dialect: Dialect::Marc21, url: "https://catalogo.bne.es/view/sru/34BNE_INST", query: &ALMA },
    Library {
        name: "Bibliothèque nationale de France",
        groups: &["9782", "97910"],
        dialect: Dialect::Unimarc,
        url: "https://catalogue.bnf.fr/api/SRU",
        query: &[("version", "1.2"), ("operation", "searchRetrieve"), ("maximumRecords", "5"), ("recordSchema", "unimarcXchange"), ("query", "bib.isbn adj \"{}\"")],
    },
    Library {
        name: "Deutsche Nationalbibliothek",
        groups: &["9783"],
        dialect: Dialect::Marc21,
        url: "https://services.dnb.de/sru/dnb",
        query: &[("version", "1.1"), ("operation", "searchRetrieve"), ("maximumRecords", "5"), ("recordSchema", "MARC21-xml"), ("query", "num={}")],
    },
    Library {
        name: "Biblioteka Narodowa",
        groups: &["97883"],
        dialect: Dialect::Marc21,
        url: "https://data.bn.org.pl/api/institutions/bibs.marcxml",
        query: &[("isbnIssn", "{}"), ("limit", "5")],
    },
    Library { name: "Libris", groups: &["97891"], dialect: Dialect::Marc21, url: "https://libris.kb.se/xsearch", query: &[("query", "isbn:{}"), ("format", "marcxml"), ("n", "5")] },
    Library { name: "BIBSYS", groups: &["97882"], dialect: Dialect::Marc21, url: "https://bibsys.alma.exlibrisgroup.com/view/sru/47BIBSYS_NETWORK", query: &ALMA },
    // the university libraries of Switzerland hold books from everywhere
    Library { name: "swisscovery", groups: &[], dialect: Dialect::Marc21, url: "https://swisscovery.slsp.ch/view/sru/41SLSP_NETWORK", query: &ALMA },
];

/// The ones asked for a book that its own country's library and Open Library don't have.
const EVERYWHERE: [&str; 4] = ["swisscovery", "BIBSYS", "Deutsche Nationalbibliothek", "Bibliothèque nationale de France"];

pub fn national(isbn: &str) -> Option<&'static Library> {
    LIBRARIES.iter().find(|l| l.groups.iter().any(|group| isbn.starts_with(group)))
}

/// The libraries with books from other countries, without the one already asked.
pub fn foreign(isbn: &str) -> impl Iterator<Item = &'static Library> {
    let asked = national(isbn).map(|l| l.name);
    LIBRARIES.iter().filter(move |l| EVERYWHERE.contains(&l.name) && Some(l.name) != asked)
}

impl Library {
    /// Some older books are only there by their 10 digits.
    pub async fn lookup(&self, isbn: &str) -> Result<Option<BookInfo>, String> {
        if let Some(book) = self.ask(isbn, isbn).await? {
            return Ok(Some(book));
        }
        match parse::isbn10(isbn) {
            Some(short) => self.ask(&short, isbn).await,
            None => Ok(None),
        }
    }

    pub async fn ask(&self, code: &str, isbn: &str) -> Result<Option<BookInfo>, String> {
        let query: Vec<(&str, String)> = self.query.iter().map(|(name, value)| (*name, value.replace("{}", code))).collect();
        let query: Vec<(&str, &str)> = query.iter().map(|(name, value)| (*name, value.as_str())).collect();
        let Some(body) = get_bytes(self.url, &query).await? else { return Ok(None) };
        let xml = String::from_utf8_lossy(&body);
        let book = marc::find(&xml, self.dialect, isbn)?;
        Ok(book.map(|book| BookInfo { source: self.name.into(), cover_url: cover(&xml), ..book }))
    }
}

/// Portugal's records link to a picture of the cover.
fn cover(xml: &str) -> String {
    const PICTURES: &str = "http://rnod.bnportugal.gov.pt/ImagesBN/";
    let Some(start) = xml.find(PICTURES) else { return String::new() };
    let address = xml[start..].split('<').next().unwrap_or_default();
    address.replacen("http://", "https://", 1).replace("&amp;", "&")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_country_has_its_library() {
        let name = |isbn: &str| national(isbn).map(|l| l.name);
        assert_eq!(name("9789897401183"), Some("PORBASE"));
        assert_eq!(name("9788437604947"), Some("Biblioteca Nacional de España"));
        assert_eq!(name("9791032305690"), Some("Bibliothèque nationale de France"));
        assert_eq!(name("9780930289232"), None);
        assert!(foreign("9783551551672").all(|l| l.name != "Deutsche Nationalbibliothek"));
        assert_eq!(foreign("9780930289232").count(), EVERYWHERE.len());
    }

    #[test]
    fn covers() {
        let xml = r#"<subfield code="u">http://rnod.bnportugal.gov.pt/ImagesBN/winlibimg.aspx?skey=&amp;doc=2078588&amp;img=155355</subfield>"#;
        assert_eq!(cover(xml), "https://rnod.bnportugal.gov.pt/ImagesBN/winlibimg.aspx?skey=&doc=2078588&img=155355");
        assert_eq!(cover("<a>http://example.com</a>"), "");
    }
}
