<p align="center">
  <img src="src-tauri/icons/icon.png" width="140" alt="Onkita: a map pin standing in the gap between books on a shelf">
</p>

<h1 align="center">Onkita</h1>

<p align="center">
  Your comics and books on their shelves, drawn to scale, with about how much they weigh.
</p>

<p align="center">
  <a href="https://github.com/PabloVSouza/onkita/releases"><img src="https://img.shields.io/github/v/release/PabloVSouza/onkita?include_prereleases&label=release" alt="Latest release"></a>
  <a href="https://github.com/PabloVSouza/onkita/actions/workflows/ci.yml"><img src="https://github.com/PabloVSouza/onkita/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux%20%7C%20Android-2f7f79" alt="Platforms: macOS, Windows, Linux and Android">
  <a href="https://tauri.app"><img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Made with Tauri 2"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--or--later-blue" alt="License: GPL-3.0-or-later"></a>
</p>

<p align="center">
  <a href="https://github.com/sponsors/PabloVSouza"><img src="https://img.shields.io/badge/Sponsor-GitHub-EA4AAA?logo=githubsponsors&logoColor=white" alt="Sponsor on GitHub"></a>
  <a href="https://buymeacoffee.com/macboybr"><img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-support-FFDD00?logo=buymeacoffee&logoColor=black" alt="Buy Me a Coffee"></a>
  <br><sub>Free, and staying free. <a href="#supporting-the-project">Support is optional</a>.</sub>
</p>

<p align="center">
  <img src="docs/images/room.jpg" width="820" alt="A room with a bookcase, cube shelves and a glass cabinet, each with its estimated weight; one of the cubes is marked as too heavy">
</p>

*Onde que tá?* is Portuguese for "where is it?". Said fast, it's **Onkita**: an app
that knows where each of your books is. Draw your shelves and cabinets with their real
measures, put every book in its place, and get a warning before a shelf holds more than
it should.

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/images/shelf.jpg" width="400" alt="A bookcase up close, with the weight and the space used on each shelf"><br><sub>Each shelf's weight and free space</sub></td>
    <td align="center"><img src="docs/images/found.jpg" width="400" alt="The books found by a search lit on their shelf while the others fade"><br><sub>Search results lit on the shelves</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/filters.jpg" width="400" alt="The collection filtered by orange covers"><br><sub>Filters, even by cover color</sub></td>
    <td align="center"><img src="docs/images/furniture.jpg" width="400" alt="The measures and load limits of a new bookcase"><br><sub>Furniture with your own measures</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center"><img src="docs/images/phone-room.jpg" width="250" alt="A room at phone size"><br><sub>A room</sub></td>
    <td align="center"><img src="docs/images/phone-shelf.jpg" width="250" alt="A bookcase at phone size"><br><sub>A bookcase</sub></td>
    <td align="center"><img src="docs/images/phone-filters.jpg" width="250" alt="The collection and its filters at phone size"><br><sub>The collection</sub></td>
  </tr>
</table>

<sub>Taken from the browser preview, with a sample collection. The last three are at phone size.</sub>

## Features

- **Rooms, shelves, cabinets and closets** with your own measures, drawn to scale. Drag
  books between them, with mouse or touch.
- **Weight and thickness** estimated from size, pages, paper and cover, or exact when
  known. Estimates are always marked with "≈".
- **Warnings** when a shelf, or the whole piece, is near or over the limit you set, when
  books don't fit in the width, or when one is too tall or too deep.
- **Many ways to add books:** ISBN, name, comic issue, a photo of the cover or barcode,
  by hand, or a whole series at once.
- **Finding books:** search, or filter by cover color, author, series, publisher, format
  or place, and see them lit on their shelves.
- **Your data stays on your device,** with no account. A backup file takes it to another one.
- **Update notices:** the app tells you when a new version is out, and downloads it from there.
- **English, Spanish and Brazilian Portuguese.**

Weights are estimates: one book is typically off by about 20%, a full shelf usually by
less. For the weight a shelf holds, use its manufacturer's number and leave a margin.

## Platforms

| | macOS | Windows | Linux | Android |
|---|---|---|---|---|
| Shelves, weights, search and filters | ✅ | ✅ | ✅ | ✅ |
| ISBN typed or from a USB scanner | ✅ | ✅ | ✅ | ✅ |
| Book from a photo of its cover or barcode | ✅ | – | – | ✅ |
| Barcode with the camera | – | – | – | ✅ |

✅ means built in, not yet widely tested: Onkita is new and developed on a Mac, and it
still needs testing on Windows, Linux and Android devices.

## Getting started

Download the app from the [releases page](https://github.com/PabloVSouza/onkita/releases):

| System | File |
|---|---|
| macOS 13 or later (Apple Silicon and Intel) | `-mac-universal.dmg` |
| Windows 10 and 11 (x64) | `-windows-x64-setup.exe` |
| Linux (x64), any recent distribution | `-linux-x64.AppImage` |
| Debian 12, Ubuntu 22.04 or later (x64) | `-linux-x64.deb` |
| Android 7 or later (arm64) | `-android-arm64.apk` |

The desktop apps aren't signed by Apple or Microsoft. On macOS, the first time, open System
Settings → Privacy & Security and choose **Open Anyway**. On Windows, choose SmartScreen's
**More info** → **Run anyway**. On Linux, make the AppImage executable
(`chmod +x`) and open it. On Android, allow your browser or file manager to install apps
when it asks. Then:

1. **Add a room,** and the furniture in it. Start from a common size and adjust it with a
   measuring tape.
2. **Set what each shelf holds,** if you know it, to be warned before it gets too heavy.
3. **Add your books** and drag them to their places.

## Building from source

You need [Node.js](https://nodejs.org) 26, [Rust](https://rustup.rs) (stable) and the
[Tauri prerequisites](https://tauri.app/start/prerequisites/) for your system.

```sh
npm ci
npm run dev                                      # only the interface, in a browser, with sample books
npm run tauri dev                                # the desktop app, with hot reload
npm run tauri build                              # an installer for this system
npx tauri android build --apk --target aarch64   # the Android app (needs ANDROID_HOME and NDK_HOME)
```

Checks that CI runs: `npm run check`, `npm run build`, and `cargo test` in `src-tauri/`.
The layout of the code and its rules are in [CLAUDE.md](CLAUDE.md); what changed is in the
[changelog](CHANGELOG.md).

Found a bug or have an idea? Open a [GitHub issue](https://github.com/PabloVSouza/onkita/issues)
with your system and the steps that lead to it.

## Book data and privacy

Book data comes from [Open Library](https://openlibrary.org),
[BrasilAPI](https://brasilapi.com.br),
[Inventaire](https://inventaire.io), the
[Grand Comics Database](https://www.comics.org) and library catalogues of France, Germany, Italy,
Norway, Poland, Portugal, Spain, Sweden and Switzerland, all listed in Settings. Data from
the Grand Comics Database is under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). They receive what
you search for.

To tell you about new versions, the app asks GitHub for the latest release when it starts and
every six hours while open. Nothing about your collection is sent.

Photos are read on your device and never sent; only the words or ISBN found in them are
searched. On Android, Google's text reader (ML Kit) may send Google usage statistics.

## Supporting the project

Onkita is free and stays free: every feature is for everyone. If you'd like to support
its development, you can through
[GitHub Sponsors](https://github.com/sponsors/PabloVSouza) or
[Buy Me a Coffee](https://buymeacoffee.com/macboybr). Bug reports and testing help just as
much. Thank you!

## License

[GPL-3.0-or-later](LICENSE)
