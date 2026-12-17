# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-17

### Changed

- Changed `Classification`'s `serde::Serialize` output in the Rust crate to
  serialize nested `platform`, `engine`, and `browser` objects matching the
  TypeScript package (instead of the flat test-corpus schema).
- Marked `Classification`, `Platform`, `Engine`, `Browser`, `PlatformName`,
  `EngineName`, and `BrowserName` as `#[non_exhaustive]` in the Rust crate.
- Removed derived `PartialEq`, `Eq`, and `Hash` from `BrowserName`, `Browser`,
  and `Classification` in the Rust crate.

## [0.1.26] - 2026-12-14

### Added

- Declared Rust MSRV `1.95` (`rust-version = "1.95"`) in `Cargo.toml` and
  inherited it across all workspace crates.
- Documented minimum supported browsers and runtimes in the
  `user-agent-classifier` and `user-agent-classifier-wasm` package READMEs and
  declared `engines.node` (`>=15` and `>=18.1`) in their `package.json` files.

### Changed

- Removed unimplemented `WebView/...` Android trigger from `is_webview`
  documentation in Rust and TypeScript.

## [0.1.25] - 2026-12-14

### Added

- Support for TikTok (`musical_ly_*`, `TikTok`), Douyin (`aweme_*`), and Trill
  (`trill_*`) user agents, plus `(iPhone; iOS <version>)` and
  `(iPad; iOS <version>)` platform version extraction.
- `is_bot: true` for common HTTP clients/runtimes (`Apache-HttpClient`, `axios`,
  `Java`, `okhttp`, `PostmanRuntime`, `undici`, `Wget`), crawlers (`outbrain`,
  `Scrapy`), and Internet Explorer (`MSIE`).
- Included `LICENSE` in both `user-agent-classifier` and
  `user-agent-classifier-wasm` npm packages.

### Changed

- Clarified `is_webview` and `is_mobile` documentation across Rust, TypeScript,
  and `prometheus-labels.md`.

## [0.1.24] - 2026-12-14

### Added

- Added `is_version_frozen` on `Platform` (and `is_platform_version_frozen` in
  JSON serialization) and retained frozen/reduced platform versions
  (`Android 10; K`, `Mac OS X 10_15_7` / `10.15`, `Windows NT 10.0`,
  `CrOS ... 14541.0.0`).
- Passed `--enable-bulk-memory-opt` to `wasm-opt` for `wasm_site`.

### Fixed

- Avoided `GoogleMessages` falling through to `Specific` precedence in
  TypeScript.

## [0.1.23] - 2026-12-14

### Changed

- Stripped symbols in `[profile.release]` (`strip = "symbols"`,
  `panic = "abort"`) for smaller WASM binaries without requiring `wasm-opt` for
  the npm package.

## [0.1.22] - 2026-12-13

### Added

- Support for Yandex Browser (`YaBrowser`) on iOS and Android (`SA`, `TA`,
  `SAPublic` tokens).

## [0.1.21] - 2026-12-13

### Added

- Published `user-agent-classifier-wasm` npm package.
- Added `detect-browser` and `woothee` to the comparison site, benchmarks, and
  `robot-comparison.md`.

### Changed

- Preserved full engine versions (`(major, minor, patch)`) instead of zeroing
  minor and patch.
- Added support for Microsoft Office (`Outlook`, `Excel`, `PowerPoint`, `Word`),
  LibreOffice, GoogleDocs, and `Google-Apps-Script` user agents.

## [0.1.20] - 2026-12-13

### Changed

- Refactored parser internals (`NameSepNumber`, `explicit_engine`,
  `BrowserPrecedence`, and shared prefixed-browser helpers).

## [0.1.19] - 2026-12-11

### Changed

- Renamed `reported_platform` to `platform` and flattened JSON output.
- Unified `Engine` as `Option<Engine>` with `EngineName` and 3-tuple version.

## [0.1.18] - 2026-12-11

### Added

- Support for Valve Steam user agents (`SteamClient`, `SteamOverlay`,
  `SteamChatURLLookup`).
- Classified IE 11 (`Trident >= 7`) as `MSIE`.

### Changed

- Introduced `BrowserName` enum for static browser names and returned `Firefox`,
  `Chrome`, and `Safari` as `BrowserName::Sliced`.

## [0.1.17] - 2026-12-09

### Changed

- Made `parse` generic over `&str` and `&[u8]` (`UaSlice`) without panicking
  methods.

## [0.1.16] - 2026-11-30

### Added

- Support for `EdgeHTML` engine, Windows Phone 10, and VR headsets
  (`PicoBrowser`, `OculusBrowser`).
- Added `user-agent-accuracy.md` and `out-of-scope-user-agents.md`.

## [0.1.15] - 2026-11-29

### Added

- Added Rust/WASM classifier and benchmark pages to the GitHub Pages site.
- Added bot test cases (`WhatsApp`, `bot-`, `GoogleMessages` fix).

## [0.1.14] - 2026-11-29

### Fixed

- Fixed `no_std` `serde::Serialize` build.

## [0.1.13] - 2026-11-29

### Added

- Added email client presets and test cases, plus User-Agent reduction docs.

## [0.1.12] - 2026-11-29

### Added

- Extracted reported platform versions.

## [0.1.11] - 2026-11-29

### Added

- Added Trident/IE support, comment parser module, TypeScript benchmarks, and
  the interactive GitHub Pages site.

## [0.1.10] - 2026-11-24

### Added

- Support for `Ladybird` and `Servo` engines and browsers, and patch versions in
  `Browser::version`.

## [0.1.9] - 2026-11-23

### Changed

- Version bump.

## [0.1.8] - 2026-11-23

### Added

- Added the TypeScript implementation (`user-agent-classifier` npm package).

## [0.1.7] - 2026-11-22

### Changed

- Documented crate root, `parse`, and `Classification` flags.

## [0.1.6] - 2026-11-22

### Changed

- Initial tagged release in git history.

[Unreleased]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.2.0...HEAD
[0.2.0]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.26...v0.2.0
[0.1.26]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.25...v0.1.26
[0.1.25]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.24...v0.1.25
[0.1.24]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.23...v0.1.24
[0.1.23]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.22...v0.1.23
[0.1.22]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.21...v0.1.22
[0.1.21]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.20...v0.1.21
[0.1.20]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.19...v0.1.20
[0.1.19]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.18...v0.1.19
[0.1.18]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.17...v0.1.18
[0.1.17]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.16...v0.1.17
[0.1.16]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.15...v0.1.16
[0.1.15]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.14...v0.1.15
[0.1.14]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.13...v0.1.14
[0.1.13]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.12...v0.1.13
[0.1.12]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.11...v0.1.12
[0.1.11]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.10...v0.1.11
[0.1.10]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.9...v0.1.10
[0.1.9]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.8...v0.1.9
[0.1.8]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.7...v0.1.8
[0.1.7]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.6...v0.1.7
[0.1.6]: https://github.com/ccouzens/user-agent-classifier/releases/tag/v0.1.6
