//! The HTTP client for the public book databases: https only, with limits on time and size.
use std::time::Duration;

/// Android: rustls's platform verifier needs Java-side setup the app does not do, so the client
/// trusts Mozilla's root set instead.
fn root_certs(b: reqwest::ClientBuilder) -> reqwest::ClientBuilder {
    #[cfg(target_os = "android")]
    return b.tls_certs_only(webpki_root_certs::TLS_SERVER_ROOT_CERTS.iter().filter_map(|c| reqwest::Certificate::from_der(c).ok()));
    #[cfg(not(target_os = "android"))]
    b
}

pub fn client() -> Result<reqwest::Client, String> {
    root_certs(reqwest::Client::builder())
        .https_only(true)
        .redirect(reqwest::redirect::Policy::limited(5))
        .connect_timeout(Duration::from_secs(8))
        .timeout(Duration::from_secs(20))
        .user_agent(concat!("onkita/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| e.to_string())
}

/// A reply's body, refused once it is over `limit` bytes.
pub async fn read_limited(mut reply: reqwest::Response, limit: usize) -> Result<Vec<u8>, String> {
    let mut body = Vec::new();
    while let Some(chunk) = reply.chunk().await.map_err(|_| "network".to_string())? {
        if body.len() + chunk.len() > limit {
            return Err("tooLarge".into());
        }
        body.extend_from_slice(&chunk);
    }
    Ok(body)
}
