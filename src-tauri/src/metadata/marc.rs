//! MARC records in XML, the format library catalogues share, in its two dialects: MARC 21, and
//! the UNIMARC of France and Portugal. Only what is printed on a book is read.
use super::parse;
use crate::model::BookInfo;
use quick_xml::{escape::resolve_xml_entity, events::Event, Reader};

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Dialect {
    Marc21,
    Unimarc,
}

struct Field {
    tag: String,
    values: Vec<(String, String)>,
}

#[derive(Default)]
struct Record {
    fields: Vec<Field>,
}

impl Field {
    fn get<'a>(&'a self, code: &'a str) -> &'a str {
        self.all(code).next().unwrap_or_default()
    }

    fn all<'a>(&'a self, code: &'a str) -> impl Iterator<Item = &'a str> {
        self.values.iter().filter(move |(c, _)| c == code).map(|(_, text)| text.trim())
    }
}

impl Record {
    fn tagged<'a>(&'a self, tags: &'a [&str]) -> impl Iterator<Item = &'a Field> {
        self.fields.iter().filter(move |f| tags.contains(&f.tag.as_str()))
    }

    fn get<'a>(&'a self, tags: &'a [&str], code: &'a str) -> &'a str {
        self.tagged(tags).map(|f| f.get(code)).find(|text| !text.is_empty()).unwrap_or_default()
    }
}

/// The book with this ISBN among the records of a reply. Catalogues also answer with a book's
/// other editions (the e-book, mostly), so the ISBN has to be the record's own.
pub fn find(xml: &str, dialect: Dialect, isbn: &str) -> Result<Option<BookInfo>, String> {
    let tag = if dialect == Dialect::Marc21 { "020" } else { "010" };
    let own = |r: &Record| r.tagged(&[tag]).flat_map(|f| f.all("a")).any(|code| parse::isbn_in(code).as_deref() == Some(isbn));
    let records = records(xml).map_err(|_| "unavailable".to_string())?;
    Ok(records.iter().filter(|r| own(r)).map(|r| describe(r, dialect, isbn)).find(|book| !book.title.is_empty()))
}

/// Every record of a reply, whatever it is wrapped in.
fn records(xml: &str) -> Result<Vec<Record>, quick_xml::Error> {
    let mut reader = Reader::from_str(xml);
    let mut records = Vec::new();
    let mut record = Record::default();
    let mut code = None;
    let mut text = String::new();
    loop {
        match reader.read_event()? {
            Event::Start(e) => {
                let attribute = |name: &str| e.attributes().flatten().find(|a| a.key.as_ref() == name).map(|a| a.value.into_owned());
                match e.local_name().as_ref() {
                    "record" => record = Record::default(),
                    "datafield" => record.fields.push(Field { tag: attribute("tag").unwrap_or_default(), values: Vec::new() }),
                    "subfield" => {
                        code = attribute("code");
                        text.clear();
                    }
                    _ => {}
                }
            }
            Event::Text(t) => text.push_str(&t),
            Event::CData(t) => text.push_str(&t),
            Event::GeneralRef(r) => match r.resolve_char_ref()? {
                Some(c) => text.push(c),
                None => text.push_str(resolve_xml_entity(&r).unwrap_or_default()),
            },
            Event::End(e) => match e.local_name().as_ref() {
                "subfield" => {
                    if let (Some(code), Some(field)) = (code.take(), record.fields.last_mut()) {
                        // control characters mark the article that sorting skips
                        field.values.push((code, text.chars().filter(|c| !c.is_control()).collect()));
                    }
                }
                "record" if !record.fields.is_empty() => records.push(std::mem::take(&mut record)),
                _ => {}
            },
            Event::Eof => return Ok(records),
            _ => {}
        }
    }
}

fn describe(r: &Record, dialect: Dialect, isbn: &str) -> BookInfo {
    let marc21 = dialect == Dialect::Marc21;
    let title: &[&str] = if marc21 { &["245"] } else { &["200"] };
    let imprint: &[&str] = if marc21 { &["264", "260"] } else { &["210", "214"] };
    let extent: &[&str] = if marc21 { &["300"] } else { &["215"] };
    // subtitle, volume number, name of the volume, size, publisher, year
    let [subtitle, volume, part, size, publisher, date] = if marc21 { ["b", "n", "p", "c", "b", "c"] } else { ["e", "h", "i", "d", "c", "d"] };

    let name = trim(&sortable(r.get(title, "a")));
    let (subtitle, part) = (trim(&sortable(r.get(title, subtitle))), trim(&sortable(r.get(title, part))));
    let number = r.get(title, volume).split(|c: char| !c.is_ascii_digit()).find(|n| !n.is_empty()).unwrap_or_default();
    let name = if number.is_empty() { name } else { name.trim_end_matches('.').to_string() };
    let pages = parse::pages(r.get(extent, "a"));
    let size = r.get(extent, size);
    let (height_mm, width_mm) = parse::shelf_size(size);
    BookInfo {
        title: match () {
            _ if !number.is_empty() && !part.is_empty() => part,
            _ if !subtitle.is_empty() => format!("{name}: {subtitle}"),
            _ => name.clone(),
        },
        series: if number.is_empty() { String::new() } else { name },
        number: number.into(),
        authors: authors(r, marc21),
        publisher: trim(r.get(imprint, publisher)),
        year: parse::year(r.get(imprint, date)),
        isbn: isbn.into(),
        format: parse::format(binding(r), &subjects(r), pages),
        pages,
        height_mm,
        width_mm,
        weight_g: size.split([',', ';']).filter(|part| !part.contains("cm")).find_map(parse::weight),
        ..Default::default()
    }
}

/// Without the punctuation that joins the parts of a record ("Stockholm :").
fn trim(text: &str) -> String {
    text.trim().trim_end_matches([' ', '/', ':', ';', ',', '=']).into()
}

/// Portugal marks the article that sorting skips with question marks ("?Os ?Maias").
fn sortable(text: &str) -> String {
    match text.strip_prefix('?').and_then(|rest| rest.split_once(" ?")) {
        Some((article, rest)) => format!("{article} {rest}"),
        None => text.into(),
    }
}

/// Who wrote it. Germany calls some authors only contributors: they count when there is no other.
fn authors(r: &Record, marc21: bool) -> String {
    let writes = |f: &Field| f.tag == "100" || f.all("4").any(|role| role == "aut" || role == "070") || (!marc21 && f.get("4").is_empty());
    let helps = |f: &Field| f.get("t").is_empty() && (f.all("4").any(|role| role == "ctb") || (f.get("4").is_empty() && f.get("e").is_empty()));
    let tags: &[&str] = if marc21 { &["100", "700"] } else { &["700", "701"] };
    let mut people: Vec<&Field> = r.tagged(tags).filter(|f| writes(f)).collect();
    if people.is_empty() {
        people = r.tagged(tags).filter(|f| helps(f)).collect();
    }
    let mut names: Vec<String> = Vec::new();
    for person in people {
        let name = if marc21 { given_first(person.get("a")) } else { format!("{} {}", person.get("b"), person.get("a")).trim().into() };
        if !name.is_empty() && !names.contains(&name) {
            names.push(name);
        }
    }
    names.join(", ")
}

/// "Rowling, J. K.," as "J. K. Rowling".
pub fn given_first(name: &str) -> String {
    let name = trim(name);
    // a full stop ends the field, unless it ends an initial
    let name = match name.strip_suffix('.') {
        Some(rest) if rest.rsplit([' ', '.']).next().is_some_and(|word| word.chars().count() > 2) => rest,
        _ => &name,
    };
    match name.split_once(", ") {
        Some((family, given)) => format!("{given} {family}"),
        None => name.into(),
    }
}

/// Bindings are named in each country's language, next to the ISBN.
fn binding(r: &Record) -> &'static str {
    const HARD: [&str; 13] =
        ["pp.", "festeinband", "gebunden", "geb.", "inb", "innb", "oprawa twarda", "tapa dura", "cartoné", "relié", "rel.", "hardcover", "hardback"];
    let named = r.tagged(&["020", "010"]).flat_map(|f| f.all("q").chain(f.all("c")).chain(f.all("b"))).map(str::to_lowercase);
    let hard = named.into_iter().any(|text| HARD.iter().any(|word| text.trim_start_matches('(').starts_with(word)));
    if hard { "hardcover" } else { "" }
}

/// Comics by their genre or their subject number (741.5, and Portugal's 741), manga by the
/// original language.
fn subjects(r: &Record) -> String {
    let genre = r.tagged(&["655"]).flat_map(|f| f.all("a")).collect::<Vec<_>>().join("; ").to_lowercase();
    let numbered = r.tagged(&["082", "676"]).any(|f| f.get("a").starts_with("741.5"))
        || r.tagged(&["675"]).any(|f| f.get("a").split(['(', ')', ':', '"', '.']).any(|n| n == "741"));
    let named = ["komiks", "tecknade serier", "tegneserie", "cómic", "novela gráfica", "novelas gráficas", "bande dessinée"].iter().any(|word| genre.contains(word));
    let comic = numbered || named;
    let japanese = r.tagged(&["041", "101"]).flat_map(|f| f.all("h").chain(f.all("c")).chain(f.all("j"))).any(|language| language == "jpn");
    match () {
        _ if comic && japanese => "manga".into(),
        _ if comic => format!("comic; {genre}"),
        _ => genre,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A record of "tag code text" lines; a line with no tag goes on with the field before.
    fn xml(lines: &[&str]) -> String {
        let mut fields = String::new();
        for line in lines {
            let (tag, rest) = line.split_at(3);
            let values: String = rest.split('$').skip(1).map(|v| format!(r#"<m:subfield code="{}">{}</m:subfield>"#, &v[..1], &v[1..])).collect();
            fields += &format!(r#"<m:datafield tag="{tag}" ind1=" " ind2=" ">{values}</m:datafield>"#);
        }
        format!(r#"<?xml version="1.0"?><r><records><record><recordData><m:record xmlns:m="x"><m:leader>0</m:leader>{fields}</m:record></recordData></record></records></r>"#)
    }

    fn read(dialect: Dialect, isbn: &str, lines: &[&str]) -> BookInfo {
        find(&xml(lines), dialect, isbn).unwrap().unwrap()
    }

    #[test]
    fn portugal() {
        let book = read(Dialect::Unimarc, "9789897401183", &[
            "010$a978-989-740-118-3", "101$apor$ceng", "200$aMissão gato feliz$fAnneleen Bru", "210$aPorto$cIdeias de Ler$d2021",
            "215$a219, [5] p.$cil.$d26 cm", "700$aBru$bAnneleen$f1985-", "701$aGaiman$bNeil$4080", "702$aÁrus$bBence$4440",
        ]);
        assert_eq!((book.title.as_str(), book.authors.as_str(), book.publisher.as_str()), ("Missão gato feliz", "Anneleen Bru", "Ideias de Ler"));
        assert_eq!((book.year, book.pages, book.height_mm, book.width_mm), (Some(2021), Some(219), Some(260.0), None));
        assert_eq!((book.format.as_str(), book.series.as_str()), ("paperback", ""));

        let manga = read(Dialect::Unimarc, "9789895596461", &[
            "010$a978-989-559-646-1", "101$apor$jjpn", "200$aBoa noite, Punpun.$hVol. 1", "675$a741(=1:52)&quot;20&quot;",
        ]);
        assert_eq!((manga.series.as_str(), manga.number.as_str(), manga.format.as_str()), ("Boa noite, Punpun", "1", "manga"));
        assert_eq!(sortable("?Os ?Maias"), "Os Maias");
        assert_eq!(sortable("Quem tem medo?"), "Quem tem medo?");
    }

    #[test]
    fn france() {
        let book = read(Dialect::Unimarc, "9782070612758", &[
            "010$a978-2-07-061275-8$bbr.$d5,60 EUR", "200$aLe petit prince$bTexte imprimé$fAntoine de Saint-Exupéry",
            "214$aParis$cGallimard$dDL 2007", "215$a1 vol. (113 p.)$d18 cm", "700$aSaint-Exupéry$bAntoine de$4070",
        ]);
        assert_eq!((book.title.as_str(), book.authors.as_str(), book.pages, book.year), ("Le petit prince", "Antoine de Saint-Exupéry", Some(113), Some(2007)));
    }

    #[test]
    fn germany() {
        let book = read(Dialect::Marc21, "9783981068115", &[
            "020$a9783981068115$cPp. : EUR 39.90", "245$a&#152;Der&#156; Knoten$bdie Eisenbahn", "264$aCoburg$bFachbuch-Verl.$c2007",
            "300$a256 S.$c31 cm, 1400 gr.", "700$aBreubeck, Reinhold$eMitwirkender$4ctb",
        ]);
        assert_eq!((book.title.as_str(), book.authors.as_str(), book.format.as_str()), ("Der Knoten: die Eisenbahn", "Reinhold Breubeck", "hardcover"));
        assert_eq!((book.pages, book.height_mm, book.weight_g), (Some(256), Some(310.0), Some(1400.0)));
    }

    #[test]
    fn sweden() {
        let book = read(Dialect::Marc21, "9789129697704", &[
            "020$a9789129697704$q(inb.)", "100$aRowling, J. K.,$4aut", "245$aHarry Potter och de vises sten /$cJ.K. Rowling", "264$aStockholm :$bRabén &amp; Sjögren,$c2015",
            "300$a245 s.$c24 x 28 cm", "700$aKay, Jim$4ill",
        ]);
        assert_eq!((book.title.as_str(), book.authors.as_str(), book.publisher.as_str()), ("Harry Potter och de vises sten", "J. K. Rowling", "Rabén & Sjögren"));
        assert_eq!((book.height_mm, book.width_mm, book.format.as_str()), (Some(240.0), Some(280.0), "hardcover"));
        assert_eq!(given_first("Forge, Jean."), "Jean Forge");
    }

    #[test]
    fn another_edition_is_not_the_book() {
        let ebook = xml(&["020$a9783319934174", "020$z9783319934167", "245$aThe Semantic Web"]);
        assert!(find(&ebook, Dialect::Marc21, "9783319934167").unwrap().is_none());
        let old = xml(&["020$a84-376-0494-X (rústica)", "245$aCien años de soledad"]);
        assert!(find(&old, Dialect::Marc21, "9788437604947").unwrap().is_some());
        assert!(find("<urn-response><error>Registo inexistente</error></urn-response>", Dialect::Unimarc, "9789890000002").unwrap().is_none());
        assert!(find("<a></b>", Dialect::Marc21, "9789890000002").is_err());
    }
}
