# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
- Added support for Valve Steam user agents and IE 11 (`Trident >= 7` as
  `MSIE`).

[Unreleased]:
	https://github.com/ccouzens/user-agent-classifier/compare/v0.1.25...HEAD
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
