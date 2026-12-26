//! Reading sizes, weights and codes as people type them into the databases.

/// An ISBN as 13 digits, or `None` when it isn't one (its check digit included).
pub fn isbn13(code: &str) -> Option<String> {
    let code: String = code.chars().filter(|c| !c.is_whitespace() && *c != '-').collect::<String>().to_uppercase();
    if !code.is_ascii() {
        return None;
    }
    let digit = |c: char| c.to_digit(10);
    match code.len() {
        10 => {
            let mut sum = 0;
            for (i, c) in code.chars().enumerate() {
                let d = if i == 9 && c == 'X' { 10 } else { digit(c)? };
                sum += d * (10 - i as u32);
            }
            if sum % 11 != 0 {
                return None;
            }
            let body = format!("978{}", &code[..9]);
            let check = check13(&body)?;
            Some(format!("{body}{check}"))
        }
        13 if code.starts_with("978") || code.starts_with("979") => {
            let check = check13(&code[..12])?;
            (digit(code.chars().last()?)? == check).then_some(code)
        }
        _ => None,
    }
}

fn check13(body: &str) -> Option<u32> {
    let mut sum = 0;
    for (i, c) in body.chars().enumerate() {
        sum += c.to_digit(10)? * if i % 2 == 0 { 1 } else { 3 };
    }
    Some((10 - sum % 10) % 10)
}

/// The numbers in a text. `None` when it has fractions ("6 5/8"): better unknown than wrong.
fn numbers(text: &str) -> Option<Vec<f64>> {
    if text.contains('/') || text.contains('½') || text.contains('¼') || text.contains('¾') {
        return None;
    }
    let text = text.replace(',', ".");
    Some(text.split(|c: char| !c.is_ascii_digit() && c != '.').filter_map(|n| n.trim_matches('.').parse().ok()).collect())
}

/// Millimetres in the unit a text names.
fn unit(text: &str) -> Option<f64> {
    let text = text.to_lowercase();
    if text.contains("mm") || text.contains("millim") {
        Some(1.0)
    } else if text.contains("cm") || text.contains("centim") {
        Some(10.0)
    } else if text.contains("in") || text.contains('"') || text.contains('″') {
        Some(25.4)
    } else {
        None
    }
}

/// Height, width and thickness in mm. Databases mix the order up, so the largest number is the
/// height and the smallest of three the thickness (wrong only for landscape books).
pub fn dimensions(text: &str) -> (Option<f64>, Option<f64>, Option<f64>) {
    let lower = text.to_lowercase();
    if lower.contains("standard") {
        // the Grand Comics Database's names for American comic books
        return match () {
            _ if lower.contains("modern age us") => (Some(260.0), Some(168.0), None),
            _ if lower.contains("silver age us") => (Some(260.0), Some(178.0), None),
            _ if lower.contains("golden age us") => (Some(260.0), Some(197.0), None),
            _ => (None, None, None),
        };
    }
    let (Some(mut sizes), Some(unit)) = (numbers(text), unit(text)) else { return (None, None, None) };
    if !(2..=3).contains(&sizes.len()) {
        return (None, None, None);
    }
    sizes.iter_mut().for_each(|n| *n *= unit);
    sizes.sort_by(|a, b| b.total_cmp(a));
    if !(60.0..=700.0).contains(&sizes[0]) || !(40.0..=600.0).contains(&sizes[1]) {
        return (None, None, None);
    }
    (Some(sizes[0]), Some(sizes[1]), sizes.get(2).copied().filter(|t| (1.0..=150.0).contains(t)))
}

/// A weight in grams.
pub fn weight(text: &str) -> Option<f64> {
    let lower = text.to_lowercase();
    let factor = if lower.contains("pound") || lower.contains("lb") {
        453.592
    } else if lower.contains("ounce") || lower.contains("oz") {
        28.3495
    } else if lower.contains("kilo") || lower.contains("kg") {
        1000.0
    } else if lower.contains('g') {
        1.0
    } else {
        return None;
    };
    let grams = match numbers(&lower)?[..] {
        [n] => n * factor,
        _ => return None,
    };
    (10.0..=15_000.0).contains(&grams).then_some(grams)
}

/// The first year in a date ("April 1, 1995", "[December] 2005").
pub fn year(date: &str) -> Option<i64> {
    date.split(|c: char| !c.is_ascii_digit()).filter(|n| n.len() == 4).filter_map(|n| n.parse().ok()).find(|y| (1400..=2200).contains(y))
}

/// The kind of book from what a database says about it (its binding and subjects).
pub fn format(binding: &str, subjects: &str, pages: Option<i64>) -> String {
    let (binding, subjects) = (binding.to_lowercase(), subjects.to_lowercase());
    let has = |text: &str, words: &[&str]| words.iter().any(|w| text.contains(w));
    let hard = has(&binding, &["hardcover", "hardback", "hard cover", "capa dura", "library binding"]);
    let manga = has(&subjects, &["manga", "mangá"]);
    let comic = manga || has(&subjects, &["comic", "graphic novel", "quadrinhos", "cartoon", "bandes dessinées", "historieta"]);
    match () {
        _ if comic && hard => "comicHardcover",
        _ if manga => "manga",
        _ if comic && pages.is_some_and(|p| p <= 64) => "issue",
        _ if comic => "trade",
        _ if hard => "hardcover",
        _ => "paperback",
    }
    .into()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn isbns() {
        assert_eq!(isbn13("978-0-930289-23-2").as_deref(), Some("9780930289232"));
        assert_eq!(isbn13("0930289234").as_deref(), Some("9780930289232"));
        assert_eq!(isbn13("140128471X").as_deref(), Some("9781401284718"));
        assert_eq!(isbn13("9780930289233"), None);
        assert_eq!(isbn13("7891234567895"), None);
        assert_eq!(isbn13("é23456789"), None);
        assert_eq!(isbn13("978123456789é"), None);
        assert_eq!(isbn13("97812345678é"), None);
    }

    #[test]
    fn sizes() {
        let mm = |t: &str| {
            let (h, w, d) = dimensions(t);
            [h, w, d].map(|n| n.map(|n| n.round() as i64))
        };
        assert_eq!(mm("10.1 x 6.6 x 0.8 inches"), [Some(257), Some(168), Some(20)]);
        assert_eq!(mm("21,4 x 33,1cm"), [Some(331), Some(214), None]);
        assert_eq!(mm("8.5 in. x 13 in."), [Some(330), Some(216), None]);
        assert_eq!(mm("standard Modern Age US"), [Some(260), Some(168), None]);
        assert_eq!(mm("6 5/8 x 10 1/4 in"), [None; 3]);
        assert_eq!(mm("24 cm"), [None; 3]);
    }

    #[test]
    fn weights() {
        assert_eq!(weight("1.4 pounds").map(f64::round), Some(635.0));
        assert_eq!(weight("300 grams"), Some(300.0));
        assert_eq!(weight("0.5 kilograms"), Some(500.0));
        assert_eq!(weight("12.8 ounces").map(f64::round), Some(363.0));
        assert_eq!(weight("heavy"), None);
    }

    #[test]
    fn kinds() {
        assert_eq!(format("Paperback", "Graphic Novels", Some(334)), "trade");
        assert_eq!(format("", "mangá", Some(364)), "manga");
        assert_eq!(format("Hardcover", "Fiction", None), "hardcover");
        assert_eq!(year("[December] 2005"), Some(2005));
    }
}
