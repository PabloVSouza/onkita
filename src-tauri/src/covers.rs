//! Covers: downloaded from the book databases or chosen by the user, kept small in the
//! collection, and the color they give the spine.
use crate::http;
use image::{codecs::jpeg::JpegEncoder, DynamicImage, ImageReader, Limits};
use std::io::Cursor;

const HOSTS: [&str; 2] = ["https://covers.openlibrary.org/", "https://rnod.bnportugal.gov.pt/"];
const MAX_BYTES: usize = 20 << 20;
const MAX_WIDTH: u32 = 400;
const MAX_HEIGHT: u32 = 600;

pub async fn download(url: &str) -> Result<Vec<u8>, String> {
    if !HOSTS.iter().any(|host| url.starts_with(host)) {
        return Err("badAddress".into());
    }
    let reply = http::send(http::client()?.get(url)).await?;
    http::read_limited(reply.error_for_status().map_err(|_| "notFound".to_string())?, MAX_BYTES).await
}

/// A picture as the small JPEG that is kept, and its main color.
pub fn prepare(bytes: &[u8]) -> Result<(Vec<u8>, String), String> {
    if bytes.len() > MAX_BYTES {
        return Err("tooLarge".into());
    }
    let mut reader = ImageReader::new(Cursor::new(bytes)).with_guessed_format().map_err(|_| "badImage".to_string())?;
    let mut limits = Limits::default();
    limits.max_image_width = Some(12_000);
    limits.max_image_height = Some(12_000);
    limits.max_alloc = Some(256 << 20);
    reader.limits(limits);
    let mut picture = reader.decode().map_err(|_| "badImage".to_string())?;
    if picture.width() > MAX_WIDTH || picture.height() > MAX_HEIGHT {
        picture = picture.thumbnail(MAX_WIDTH, MAX_HEIGHT);
    }
    let mut jpeg = Vec::new();
    JpegEncoder::new_with_quality(&mut jpeg, 82).encode_image(&picture.to_rgb8()).map_err(|_| "badImage".to_string())?;
    Ok((jpeg, main_color(&picture)))
}

/// The most common color, counting vivid ones more than grays, black and white.
fn main_color(picture: &DynamicImage) -> String {
    let small = picture.thumbnail(64, 64).to_rgb8();
    let mut bins = vec![(0f64, [0f64; 3]); 512];
    for p in small.pixels() {
        let [r, g, b] = p.0;
        let (high, low) = (r.max(g).max(b) as f64, r.min(g).min(b) as f64);
        let weight = 0.15 + (high - low) / 255.0;
        let bin = &mut bins[(r as usize >> 5) << 6 | (g as usize >> 5) << 3 | b as usize >> 5];
        bin.0 += weight;
        for (sum, c) in bin.1.iter_mut().zip([r, g, b]) {
            *sum += weight * c as f64;
        }
    }
    let (weight, sum) = bins.into_iter().max_by(|a, b| a.0.total_cmp(&b.0)).unwrap_or((1.0, [96.0; 3]));
    let [r, g, b] = sum.map(|c| (c / weight.max(1e-6)).round() as u8);
    format!("#{r:02x}{g:02x}{b:02x}")
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{Rgb, RgbImage};

    #[test]
    fn makes_covers_small_and_finds_their_color() {
        // a red band on a white cover
        let cover = RgbImage::from_fn(1000, 1500, |_, y| if y < 600 { Rgb([200, 20, 30]) } else { Rgb([255, 255, 255]) });
        let mut png = Vec::new();
        cover.write_to(&mut Cursor::new(&mut png), image::ImageFormat::Png).unwrap();
        let (jpeg, color) = prepare(&png).unwrap();
        let small = image::load_from_memory(&jpeg).unwrap();
        assert_eq!((small.width(), small.height()), (400, 600));
        assert_eq!(color, "#c8141e");
    }

    #[test]
    fn refuses_what_is_not_a_picture() {
        assert_eq!(prepare(b"<html>").unwrap_err(), "badImage");
    }
}
