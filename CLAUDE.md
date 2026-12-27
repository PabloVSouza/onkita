# CLAUDE.md

Guidance for AI coding agents (Claude Code, Codex, ...) working in this repository. `AGENTS.md`
is a symlink to this file.

## What this is

Onkita (from "onde que tá?", Portuguese for "where is it?"), an app for macOS, Windows, Linux and Android, built with Tauri 2, that keeps
track of comics and books on their shelves: rooms, the furniture in them drawn to scale, each
book's place, and an estimate of the weight, with warnings when a shelf holds too much.

## Layout

- `src/`: React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui (Base UI), Zustand (`stores/`),
  TanStack Query, i18next.
  - `lib/api.ts`: every call to the back end. In a plain browser `lib/mockApi.ts` answers
    instead, with a sample collection (`?empty` for none).
  - `lib/estimate.ts`: weight and thickness. `lib/strain.ts`: load limits.
    `lib/filter.ts`: search and filters.
    `lib/coverText.ts`: what to search for from a photo's text (`src-tauri/src/ocr.rs` reads it).
  - `components/shelf/`: the drawing (`Bookcase` > `ShelfCell` > `BookRow` > `Spine`).
  - `hooks/useBookDrag.ts`: dragging, by `data-shelf`, `data-item` and `data-scroller`.
  - `stores/ui.ts`: what is on screen, one browser history entry per step (Android's back).
- `src-tauri/src/`: Rust. `store.rs` (SQLite, `onkita.db` in the app data folder),
  `metadata/` (public databases), `covers.rs`, `commands.rs`, `model.rs` (mirrored by
  `src/lib/types.ts`).

## Commands

Use Node 26.

```sh
npm ci
npm run dev            # the interface in a browser, on the mock (port 5183)
npm run tauri dev      # the app
npm run check          # types, ESLint, locales, tests
cd src-tauri && cargo test            # add `-- --ignored` to ask the real databases
npx tauri android build --apk --target aarch64   # needs ANDROID_HOME and NDK_HOME
```

Releasing: `tools/version.sh set X.Y.Z`, add the `## X.Y.Z` section to `CHANGELOG.md` (it becomes
the release notes), commit, then push the tag `vX.Y.Z` (stable) or `vX.Y.Z-beta.N` (prerelease).
`.github/workflows/release.yml` builds every system and publishes. The Android key is in the
repository's secrets; the update check (`updates.rs`) finds the files by the names it gives them. An installed app only updates from an APK with the same key.

`ONKITA_DATA=<folder>` runs the app on another data folder, so tests don't touch a collection.

## Hard rules

* **Imports use `@/`,** never relative paths; one component per file, folders export through
  `index.ts`. (ESLint checks both.)
* **Every text in every language** of `src/i18n/locales/` (English, Spanish, Brazilian Portuguese); `en.json` is the reference.
* **Known and estimated stay apart.** The back end stores only what is known (empty means not
  known); `estimate.ts` is the only place that estimates, and an estimate is shown with "≈".
  Its paper figures were fitted to about 360 Open Library editions with a known weight: one book
  is typically 20% off, a group of them under 10% (measured on the same books). Refit them with
  data, don't adjust them by feel.
* **Load limits come from the user.** Never invent or suggest what a shelf holds: without a
  limit there is no warning. "Near" starts at 85%, because weights are estimates.
* **Sizes are in millimetres and grams** in the data; the interface shows cm and kg.
* **Data goes through `lib/api.ts`.** The interface never calls a website itself (only search
  results' covers load directly, from the hosts in the content security policy). A new command
  is added to the mock too.
* **Collections are people's data.** Migrations in `store.rs` only ever add steps, once a version
  is out. Deleting furniture or a room never deletes books.
* **Book databases:** only ones that need no key and allow this use. The Grand Comics Database is
  CC BY-SA 4.0 and must stay credited in Settings; its covers are not in that license.
  The library catalogues are a table in `metadata/libraries.rs`: check a new one's terms first,
  credit it in Settings, and ask gently, as some limit how often a device may connect.
* **Layouts work from phone width up,** with touch in mind.
* **Rust:** no `unwrap()` outside tests; new behaviour comes with a test.
* **License: GPL-3.0-or-later.** A new dependency must be GPL-compatible.
* **No costs:** no paid service, no key, no AI service. Photos are read on the device (Vision on
  macOS, ML Kit on Android, nothing yet on Windows and Linux) and never sent; only words are searched.
* **Donations** are optional and unlock nothing. The links in `SupportSection.tsx`, the README and
  `.github/FUNDING.yml` change together.
* **Changelog:** one short line per change, no explanations.
* **Commits** end with the co-author line the session gives you. Ask the maintainer before
  pushing, tagging or releasing.
