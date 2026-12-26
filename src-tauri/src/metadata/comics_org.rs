//! The Grand Comics Database (https://www.comics.org, CC BY-SA 4.0): comic issues. An issue has
//! its pages, its series the size and binding. Covers are not in its license, so none are used.
use super::{get, parse};
use crate::model::{BookHit, BookInfo};
use serde::Deserialize;

pub const NAME: &str = "Grand Comics Database";
const API: &str = "https://www.comics.org/api";

#[derive(Deserialize, Default)]
#[serde(default)]
struct Issues {
    results: Vec<Issue>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct Issue {
    api_url: String,
    series_name: String,
    descriptor: String,
    number: String,
    title: String,
    publication_date: String,
    page_count: Option<String>,
    indicia_publisher: String,
    isbn: String,
    series: String,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct Series {
    name: String,
    dimensions: String,
    binding: String,
    publishing_format: String,
}

/// The number at the end of an API address (".../api/issue/53372/?format=json").
fn id(url: &str) -> Option<&str> {
    url.split('?').next()?.trim_end_matches('/').rsplit('/').next().filter(|id| !id.is_empty() && id.bytes().all(|b| b.is_ascii_digit()))
}

/// One segment of an address: a slash in a name would name another address.
fn segment(text: &str) -> String {
    text.trim().bytes().map(|b| if b.is_ascii_alphanumeric() { (b as char).to_string() } else { format!("%{b:02X}") }).collect()
}

pub async fn search(series: &str, number: &str) -> Result<Vec<BookHit>, String> {
    let url = format!("{API}/series/name/{}/issue/{}/", segment(series), segment(number));
    let reply: Option<Issues> = get(&url, &[("format", "json")]).await?;
    Ok(reply.unwrap_or_default().results.into_iter().filter_map(hit).collect())
}

fn hit(issue: Issue) -> Option<BookHit> {
    Some(BookHit {
        source: NAME.into(),
        key: id(&issue.api_url)?.into(),
        title: format!("{} #{}", issue.series_name, issue.descriptor),
        year: parse::year(&issue.publication_date),
        detail: issue.publication_date,
        cover_url: String::new(),
    })
}

pub async fn issue(key: &str) -> Result<Option<BookInfo>, String> {
    let key = id(key).ok_or("notFound")?;
    let Some(issue) = get::<Issue>(&format!("{API}/issue/{key}/"), &[("format", "json")]).await? else { return Ok(None) };
    let series = match id(&issue.series) {
        Some(id) => get::<Series>(&format!("{API}/series/{id}/"), &[("format", "json")]).await.ok().flatten().unwrap_or_default(),
        None => Series::default(),
    };
    Ok(Some(describe(issue, series, key)))
}

fn describe(issue: Issue, series: Series, key: &str) -> BookInfo {
    let pages = issue.page_count.as_deref().and_then(|p| p.parse::<f64>().ok()).map(|p| p.round() as i64).filter(|p| *p > 0);
    let (height_mm, width_mm, thickness_mm) = parse::dimensions(&series.dimensions);
    let name = if series.name.is_empty() { issue.series_name } else { series.name };
    let number = if issue.number.starts_with('[') { String::new() } else { issue.number };
    BookInfo {
        title: if issue.title.is_empty() { name.clone() } else { issue.title },
        series: name,
        number,
        publisher: issue.indicia_publisher,
        year: parse::year(&issue.publication_date),
        isbn: issue.isbn.split(';').find_map(parse::isbn13).unwrap_or_default(),
        format: parse::format(&series.binding, &format!("comic {}", series.publishing_format), pages),
        pages,
        height_mm,
        width_mm,
        thickness_mm,
        source: NAME.into(),
        source_url: format!("https://www.comics.org/issue/{key}/"),
        ..Default::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_an_issue() {
        let issue = r#"{"series_name":"Batman (1940 series)","number":"497","title":"","publication_date":"Late July 1993","page_count":"36.000","isbn":""}"#;
        let series = r#"{"name":"Batman","dimensions":"standard Modern Age US","binding":"saddle-stitched","publishing_format":"was ongoing series"}"#;
        let book = describe(serde_json::from_str(issue).unwrap(), serde_json::from_str(series).unwrap(), "53372");
        assert_eq!((book.title.as_str(), book.number.as_str(), book.pages), ("Batman", "497", Some(36)));
        assert_eq!((book.format.as_str(), book.height_mm), ("issue", Some(260.0)));
    }

    #[test]
    fn addresses() {
        assert_eq!(id("https://www.comics.org/api/issue/53372/?format=json"), Some("53372"));
        assert_eq!(id("https://www.comics.org/api/issue/../x/"), None);
        assert_eq!(segment("Spider-Man / X?"), "Spider%2DMan%20%2F%20X%3F");
    }
}
