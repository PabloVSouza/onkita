//! New releases of the app on GitHub: the latest stable one or, for who wants betas, the newest of
//! the recent ones. The app downloads nothing itself: the browser gets this system's installer.
use crate::http;
use semver::Version;
use serde::{Deserialize, Serialize};
use tauri_plugin_opener::OpenerExt;

const REPOSITORY: &str = "PabloVSouza/onkita";
const MAX_REPLY: usize = 2 << 20;

#[derive(Deserialize)]
struct Asset {
    name: String,
}

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    #[serde(default)]
    draft: bool,
    #[serde(default)]
    prerelease: bool,
    body: Option<String>,
    #[serde(default)]
    assets: Vec<Asset>,
}

/// A release newer than the installed version.
#[derive(Debug, PartialEq, Serialize)]
pub struct Update {
    version: String,
    tag: String,
    notes: String,
    /// it has an installer for this system
    installer: bool,
}

/// The installed version: the tag a release was built from (`ONKITA_RELEASE_TAG`, set by
/// release.yml), which names a beta where the version files can't. A development build says so.
pub fn installed() -> &'static str {
    if cfg!(debug_assertions) {
        return concat!(env!("CARGO_PKG_VERSION"), "-dev");
    }
    option_env!("ONKITA_RELEASE_TAG")
        .and_then(|tag| tag.strip_prefix('v'))
        .filter(|v| Version::parse(v).is_ok())
        .unwrap_or(env!("CARGO_PKG_VERSION"))
}

/// The version of a tag. Links are only made from a tag that is one, so they can't lead elsewhere.
fn version_of(tag: &str) -> Option<Version> {
    Version::parse(tag.strip_prefix('v')?).ok()
}

/// This system's file in a release, by the names release.yml gives them.
fn installer(os: &str, arch: &str, version: &Version) -> Option<String> {
    let suffix = match (os, arch) {
        ("macos", _) => "mac-universal.dmg",
        ("windows", _) => "windows-x64-setup.exe", // Windows on ARM runs it too
        ("linux", "x86_64") => "linux-x64.deb",
        ("appimage", "x86_64") => "linux-x64.AppImage",
        ("android", "aarch64") => "android-arm64.apk",
        _ => return None,
    };
    Some(format!("Onkita-{version}-{suffix}"))
}

fn this_installer(version: &Version) -> Option<String> {
    // set by the AppImage itself: without it, the app came from the package
    let os = if cfg!(target_os = "linux") && std::env::var_os("APPIMAGE").is_some() { "appimage" } else { std::env::consts::OS };
    installer(os, std::env::consts::ARCH, version)
}

/// The newest of these releases, if it is newer than what is installed. A development build is
/// never out of date.
fn newest(releases: Vec<Release>, installed: &str, betas: bool) -> Option<Update> {
    let installed = Version::parse(installed).ok().filter(|v| v.pre.as_str() != "dev")?;
    let (version, release) = releases
        .into_iter()
        .filter(|r| !r.draft)
        .filter_map(|r| Some((version_of(&r.tag_name)?, r)))
        .filter(|(v, r)| betas || (!r.prerelease && v.pre.is_empty()))
        .max_by(|a, b| a.0.cmp_precedence(&b.0))?;
    version.cmp_precedence(&installed).is_gt().then(|| Update {
        installer: this_installer(&version).is_some_and(|name| release.assets.iter().any(|a| a.name == name)),
        version: version.to_string(),
        tag: release.tag_name,
        notes: release.body.unwrap_or_default().trim().to_string(),
    })
}

/// Betas are offered when chosen or, until the user chooses, to who already runs one.
fn wants_betas(chosen: Option<bool>, installed: &str) -> bool {
    chosen.unwrap_or_else(|| installed.contains("-beta"))
}

#[tauri::command]
pub async fn check_update(betas: Option<bool>) -> Result<Option<Update>, String> {
    let betas = wants_betas(betas, installed());
    let what = if betas { "releases?per_page=30" } else { "releases/latest" };
    let reply = http::client()?
        .get(format!("https://api.github.com/repos/{REPOSITORY}/{what}"))
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|_| "network".to_string())?;
    match reply.status().as_u16() {
        404 => return Ok(None), // no release yet
        200 => {}
        _ => return Err("unavailable".into()),
    }
    let body = http::read_limited(reply, MAX_REPLY).await?;
    let releases = if betas { serde_json::from_slice(&body) } else { serde_json::from_slice(&body).map(|r| vec![r]) };
    Ok(newest(releases.map_err(|_| "unavailable".to_string())?, installed(), betas))
}

fn page(tag: &str) -> Option<String> {
    version_of(tag)?;
    Some(format!("https://github.com/{REPOSITORY}/releases/tag/{tag}"))
}

fn download(tag: &str, file: impl Fn(&Version) -> Option<String>) -> Option<String> {
    let file = file(&version_of(tag)?)?;
    Some(format!("https://github.com/{REPOSITORY}/releases/download/{tag}/{file}"))
}

/// Has the browser download this system's installer or, with `page`, open the release's page.
#[tauri::command]
pub fn open_update(app: tauri::AppHandle, tag: String, page: bool) -> Result<(), String> {
    let url = if page { self::page(&tag) } else { download(&tag, this_installer) };
    app.opener().open_url(url.ok_or("unavailable")?, None::<&str>).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn releases(tags: &[&str]) -> Vec<Release> {
        let list: Vec<_> = tags.iter().map(|t| serde_json::json!({"tag_name": t, "prerelease": t.contains('-'), "body": "- New\n"})).collect();
        serde_json::from_value(list.into()).unwrap()
    }

    fn offered(tags: &[&str], installed: &str, betas: bool) -> Option<String> {
        newest(releases(tags), installed, betas).map(|u| u.version)
    }

    #[test]
    fn offers_only_what_is_newer() {
        assert_eq!(offered(&["v0.1.1"], "0.1.0", false).as_deref(), Some("0.1.1"));
        assert_eq!(offered(&["v0.10.0"], "0.9.0", false).as_deref(), Some("0.10.0"));
        for (tag, installed) in [("v0.1.0", "0.1.0"), ("v0.1.0", "0.1.1"), ("v9.0.0", "0.1.0-dev"), ("latest", "0.1.0")] {
            assert_eq!(offered(&[tag], installed, false), None, "{tag} on {installed}");
        }
        let mut draft = releases(&["v0.2.0"]);
        draft[0].draft = true;
        assert_eq!(newest(draft, "0.1.0", true), None);
    }

    #[test]
    fn betas_only_for_who_wants_them() {
        let tags = ["v0.2.0-beta.2", "v0.2.0-beta.10", "v0.1.0"];
        assert_eq!(offered(&tags, "0.1.0", true).as_deref(), Some("0.2.0-beta.10"));
        assert_eq!(offered(&tags, "0.1.0", false), None);
        assert_eq!(offered(&["v0.2.0", "v0.2.0-beta.10"], "0.2.0-beta.10", true).as_deref(), Some("0.2.0"));
        assert!(!wants_betas(None, "0.1.0") && wants_betas(None, "0.2.0-beta.1"));
        assert!(wants_betas(Some(true), "0.1.0") && !wants_betas(Some(false), "0.2.0-beta.1"));
    }

    #[test]
    fn each_system_gets_its_file_when_the_release_has_it() {
        let version = Version::parse("0.2.0-beta.1").unwrap();
        for (os, arch, file) in [
            ("macos", "aarch64", Some("Onkita-0.2.0-beta.1-mac-universal.dmg")),
            ("windows", "x86_64", Some("Onkita-0.2.0-beta.1-windows-x64-setup.exe")),
            ("android", "aarch64", Some("Onkita-0.2.0-beta.1-android-arm64.apk")),
            ("android", "arm", None),
            ("linux", "x86_64", Some("Onkita-0.2.0-beta.1-linux-x64.deb")),
            ("appimage", "x86_64", Some("Onkita-0.2.0-beta.1-linux-x64.AppImage")),
            ("linux", "aarch64", None),
        ] {
            assert_eq!(installer(os, arch, &version).as_deref(), file, "{os} {arch}");
        }
        let mut list = releases(&["v0.2.0"]);
        if let Some(name) = this_installer(&Version::parse("0.2.0").unwrap()) {
            list[0].assets.push(Asset { name });
            assert!(newest(list, "0.1.0", false).unwrap().installer);
        }
        assert!(!newest(releases(&["v0.2.0"]), "0.1.0", false).unwrap().installer);
    }

    #[test]
    fn links_stay_on_the_releases() {
        let file = |_: &Version| Some("file".to_string());
        assert_eq!(download("v0.1.1", file).unwrap(), "https://github.com/PabloVSouza/onkita/releases/download/v0.1.1/file");
        assert_eq!(page("v0.1.1").unwrap(), "https://github.com/PabloVSouza/onkita/releases/tag/v0.1.1");
        for tag in ["https://example.com", "../../evil", "v0.1.1/evil", "v0.1.1?x=1", "v0.1.1-../evil", "0.1.1"] {
            assert!(page(tag).is_none() && download(tag, file).is_none(), "{tag}");
        }
    }
}
