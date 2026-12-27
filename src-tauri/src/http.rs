//! The HTTP client for the public book databases: https only, with limits on time and size.
use std::{sync::OnceLock, time::Duration};

/// Android: rustls's platform verifier needs Java-side setup the app does not do, so the client
/// trusts Mozilla's root set instead.
fn root_certs(b: reqwest::ClientBuilder) -> reqwest::ClientBuilder {
    #[cfg(target_os = "android")]
    return b.tls_certs_only(webpki_root_certs::TLS_SERVER_ROOT_CERTS.iter().filter_map(|c| reqwest::Certificate::from_der(c).ok()));
    #[cfg(not(target_os = "android"))]
    b
}

/// One client for the whole app: it keeps its connections open for the next request, which some
/// libraries need, as they limit how often a device may connect.
pub fn client() -> Result<reqwest::Client, String> {
    static CLIENT: OnceLock<reqwest::Client> = OnceLock::new();
    if let Some(client) = CLIENT.get() {
        return Ok(client.clone());
    }
    let client = root_certs(reqwest::Client::builder())
        .https_only(true)
        .redirect(reqwest::redirect::Policy::limited(5))
        .connect_timeout(Duration::from_secs(4))
        .timeout(Duration::from_secs(20))
        .pool_idle_timeout(Duration::from_secs(300))
        .user_agent(concat!("onkita/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| e.to_string())?;
    Ok(CLIENT.get_or_init(|| client).clone())
}

/// The reply to a request, tried once more when the connection drops.
pub async fn send(request: reqwest::RequestBuilder) -> Result<reqwest::Response, String> {
    let again = request.try_clone();
    let reply = match (request.send().await, again) {
        (Err(e), Some(again)) if e.is_connect() => again.send().await,
        (reply, _) => reply,
    };
    reply.map_err(|_| "network".into())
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
