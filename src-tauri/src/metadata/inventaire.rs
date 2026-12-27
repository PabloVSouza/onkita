//! Inventaire (https://inventaire.io): books from every country, kept by its readers together
//! with Wikidata, under CC0. An edition points to its work, and the work to its authors.
use super::{get, parse};
use crate::model::BookInfo;
use serde::Deserialize;
use serde_json::Value;
use std::collections::HashMap;

pub const NAME: &str = "Inventaire";

#[derive(Deserialize)]
struct Reply {
    #[serde(default)]
    entities: HashMap<String, Entity>,
}

#[derive(Deserialize)]
struct Entity {
    #[serde(rename = "type", default)]
    kind: String,
    #[serde(default)]
    uri: String,
    #[serde(rename = "originalLang")]
    language: Option<String>,
    #[serde(default)]
    labels: HashMap<String, String>,
    #[serde(default)]
    claims: HashMap<String, Vec<Value>>,
}

impl Entity {
    fn texts(&self, claim: &str) -> impl Iterator<Item = &str> {
        self.claims.get(claim).into_iter().flatten().filter_map(Value::as_str)
    }

    /// Its name in a language, or in one most can read.
    fn name(&self, language: &str) -> String {
        [language, "en", "mul", "fromclaims"].iter().find_map(|l| self.labels.get(*l)).or_else(|| self.labels.values().min()).cloned().unwrap_or_default()
    }
}

pub async fn lookup(isbn: &str) -> Result<Option<BookInfo>, String> {
    let query = [("action", "by-uris"), ("uris", &format!("isbn:{isbn}")), ("relatives", "wdt:P629|wdt:P50|wdt:P123")];
    let reply: Option<Reply> = get("https://inventaire.io/api/entities", &query).await?;
    Ok(reply.and_then(|reply| describe(&reply.entities, isbn)))
}

fn describe(entities: &HashMap<String, Entity>, isbn: &str) -> Option<BookInfo> {
    let edition = entities.values().find(|e| e.kind == "edition")?;
    let language = edition.language.as_deref().unwrap_or("en");
    let title = edition.texts("wdt:P1476").next()?;
    let title = match edition.texts("wdt:P1680").next() {
        Some(subtitle) => format!("{title}: {subtitle}"),
        None => title.into(),
    };
    let named = |uri: &str| entities.get(uri).map(|e| e.name(language)).filter(|name| !name.is_empty());
    let mut authors: Vec<String> = Vec::new();
    for name in edition.texts("wdt:P629").filter_map(|work| entities.get(work)).flat_map(|work| work.texts("wdt:P50")).filter_map(named) {
        if !authors.contains(&name) {
            authors.push(name);
        }
    }
    let pages = edition.claims.get("wdt:P1104").and_then(|p| p.first()).and_then(Value::as_i64).filter(|p| *p > 0);
    Some(BookInfo {
        title,
        authors: authors.join(", "),
        publisher: edition.texts("wdt:P123").find_map(named).unwrap_or_default(),
        year: edition.texts("wdt:P577").next().and_then(parse::year),
        isbn: isbn.into(),
        format: parse::format("", "", pages),
        pages,
        source: NAME.into(),
        source_url: format!("https://inventaire.io/entity/{}", edition.uri),
        ..Default::default()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_an_edition() {
        let json = r#"{"entities":{
          "inv:0b":{"uri":"inv:0b","type":"edition","originalLang":"fr","labels":{"fromclaims":"Le Petit Prince"},
            "claims":{"wdt:P1476":["Le Petit Prince"],"wdt:P577":["2007-03-15"],"wdt:P629":["wd:Q1"],"wdt:P1104":[120],"wdt:P123":["wd:Q3"]}},
          "wd:Q1":{"uri":"wd:Q1","type":"work","labels":{"en":"The Little Prince"},"claims":{"wdt:P50":["wd:Q2"]}},
          "wd:Q2":{"uri":"wd:Q2","type":"human","labels":{"fr":"Antoine de Saint-Exupéry"}},
          "wd:Q3":{"uri":"wd:Q3","type":"publisher","labels":{"en":"Gallimard"}}}}"#;
        let reply: Reply = serde_json::from_str(json).unwrap();
        let book = describe(&reply.entities, "9782070612758").unwrap();
        assert_eq!((book.title.as_str(), book.authors.as_str(), book.publisher.as_str()), ("Le Petit Prince", "Antoine de Saint-Exupéry", "Gallimard"));
        assert_eq!((book.pages, book.year), (Some(120), Some(2007)));
        assert!(describe(&HashMap::new(), "9782070612758").is_none());
    }
}
