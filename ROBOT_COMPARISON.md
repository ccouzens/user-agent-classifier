# Library Comparison

> [!NOTE] This comparison is **machine-generated** (produced by an AI assistant
> from running the libraries against representative `User-Agent` strings in this
> repository). Treat it as a summary rather than an exhaustive benchmark, and
> verify any specific `User-Agent` directly in the live classifiers linked
> below.

Different User-Agent libraries expose different fields and make different
trade-offs in what they classify. You can also test any `User-Agent` string
side-by-side in the browser using the live
[TypeScript Classifier](https://ccouzens.github.io/user-agent-classifier/typescript/classifier/)
and
[Rust Classifier](https://ccouzens.github.io/user-agent-classifier/rust/classifier/).

### Overview & Output Fields

| Library                                                                      | Language         | License                      | Fields Returned                                                               |
| ---------------------------------------------------------------------------- | ---------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| [`user-agent-classifier`](https://github.com/ccouzens/user-agent-classifier) | Rust, TypeScript | MIT                          | `reported_platform`, `engine`, `browser`, `is_mobile`, `is_webview`, `is_bot` |
| [`user-agent-parser`](https://github.com/magiclen/user-agent-parser)         | Rust             | MIT (`uap-core`: Apache-2.0) | `product`, `os`, `device` (requires `regexes.yaml` at runtime)                |
| [`woothee`](https://github.com/woothee/woothee-rust)                         | Rust             | Apache-2.0                   | `name`, `category`, `os`, `os_version`, `browser_type`, `version`, `vendor`   |
| [`ua-parser-js`](https://github.com/faisalman/ua-parser-js) (v1)             | TypeScript / JS  | MIT                          | `browser`, `engine`, `os`, `device`, `cpu`                                    |
| [`ua-parser-js`](https://github.com/faisalman/ua-parser-js) (v2)             | TypeScript / JS  | AGPL-3.0                     | `browser` (`+type`), `engine`, `os`, `device`, `cpu`                          |
| [`bowser`](https://github.com/bowser-js/bowser)                              | TypeScript / JS  | MIT                          | `browser`, `os`, `platform`, `engine`                                         |
| [`device-detector-js`](https://github.com/etienne-martin/device-detector-js) | TypeScript / JS  | LGPL-3.0                     | `client`, `os`, `device`, `bot`                                               |

### Browsers & WebViews

| Library                 | Modern & Reduced-UA Browsers      | Legacy Browsers (IE 11)        | In-App WebViews (`Instagram`, `Facebook`, `WeChat`)                                |
| ----------------------- | --------------------------------- | ------------------------------ | ---------------------------------------------------------------------------------- |
| `user-agent-classifier` | High (omits frozen OS versions)   | Misses IE 11 (`browser: null`) | Names app + `is_webview` boolean                                                   |
| `user-agent-parser`     | High (reports frozen OS versions) | High                           | Names app (no WebView flag)                                                        |
| `woothee`               | High (reports frozen OS versions) | High                           | Generic `Webview` (no app name)                                                    |
| `ua-parser-js` (v1)     | High (reports frozen OS versions) | High                           | Names app (no WebView flag)                                                        |
| `ua-parser-js` (v2)     | High (reports frozen OS versions) | High                           | Names app + `browser.type: "inapp"`                                                |
| `bowser`                | High (reports frozen OS versions) | High                           | Reports `Safari`/`Chrome` on `Instagram`/`Facebook`/`wv` (names `WeChat`, no flag) |
| `device-detector-js`    | High (reports frozen OS versions) | High                           | Names app (`client.type === "mobile app"`)                                         |

### AI Crawlers & Modern Bots

| Library                 | Bot Detection & Coverage                                                                                                                                                                     |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user-agent-classifier` | `is_bot` boolean; covers modern AI/ad bots (`GPTBot`, `ClaudeBot`, `PerplexityBot`, `OAI-*`, `meta-*`, `HeadlessChrome`, `Google-InspectionTool`) and `curl`                                 |
| `user-agent-parser`     | `device.name === "Spider"` (depends on `regexes.yaml`); extracts `product.name`, but `device.name` misses `Spider` on `OAI-*`, `meta-webindexer`, and `HeadlessChrome`                       |
| `woothee`               | `category === "crawler"`; covers classic crawlers, returns `None` on minimal UAs (`meta-externalads`), and misses recent bots (`HeadlessChrome`, `OAI-*`, `meta-*`, `Google-InspectionTool`) |
| `ua-parser-js` (v1)     | Lacks a dedicated bot flag (`WebKit`/`Chrome` on many bots)                                                                                                                                  |
| `ua-parser-js` (v2)     | `browser.type: "crawler"`; moderate coverage (`HeadlessChrome` yes; some AI bots missed)                                                                                                     |
| `bowser`                | `platform.type === "bot"`; detects `GPTBot`, `ClaudeBot`, `PerplexityBot`, `OAI-SearchBot`, `Meta-*`; misses `HeadlessChrome` and `OAI-AdsBot`                                               |
| `device-detector-js`    | `bot` object (`name`, `category`, `url`, `producer`); high coverage across modern crawlers and bots                                                                                          |

### Email Clients & Image Proxies

| Library                 | Email Clients & Image Proxies (`OneOutlook`, `Thunderbird`, `GoogleImageProxy`, `SuperhumanProxy`)      |
| ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `user-agent-classifier` | High (covers `OneOutlook`, `Thunderbird`, `GoogleImageProxy`, `YahooMailProxy`, `SuperhumanProxy`)      |
| `user-agent-parser`     | Covers `Thunderbird`, `GmailImageProxy`, `YahooMailProxy`; misses `OneOutlook` and `SuperhumanProxy`    |
| `woothee`               | Low (misses `OneOutlook`, `Thunderbird`, and image proxies)                                             |
| `ua-parser-js` (v1)     | Low (misses `OneOutlook`, `Thunderbird`, and image proxies)                                             |
| `ua-parser-js` (v2)     | Adds `browser.type: "email"` / `"fetcher"`                                                              |
| `bowser`                | Detects `YahooMailProxy`; misses `OneOutlook`, `Thunderbird`, `GoogleImageProxy`, and `SuperhumanProxy` |
| `device-detector-js`    | Moderate (`client.type === "mobile app"` / `"browser"` for email apps; partial proxy coverage)          |

### Hardware Device Brand & Model

| Library                 | Device Brand & Model                                            |
| ----------------------- | --------------------------------------------------------------- |
| `user-agent-classifier` | Not extracted (nor CPU architecture)                            |
| `user-agent-parser`     | Good (`device.brand`, `device.model`)                           |
| `woothee`               | Not extracted                                                   |
| `ua-parser-js` (v1)     | Good (`device.vendor`, `device.model`, plus `cpu.architecture`) |
| `ua-parser-js` (v2)     | Good (`device.vendor`, `device.model`, plus `cpu.architecture`) |
| `bowser`                | Partial (`platform.vendor`, `platform.model`)                   |
| `device-detector-js`    | Highest (largest `device.brand` / `device.model` catalog)       |

### Performance

You can run live in-browser benchmarks on your own machine using the
[TypeScript Benchmarks](https://ccouzens.github.io/user-agent-classifier/typescript/benchmarks/)
and
[Rust Benchmarks](https://ccouzens.github.io/user-agent-classifier/rust/benchmarks/)
pages, or inspect the CLI benchmark results in
[crates/user-agent-classifier/README.md#benchmarks](crates/user-agent-classifier/README.md#benchmarks)
(`divan`) and
[typescript/user-agent-classifier/README.md#benchmarks](typescript/user-agent-classifier/README.md#benchmarks)
(`mitata`).

| Library                 | Relative Throughput & Startup                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `user-agent-classifier` | Highest throughput in both Rust and TypeScript; zero startup initialization                                                      |
| `woothee`               | Fast (within ~2.7x of `user-agent-classifier` in native Rust `divan` runs); minimal startup                                      |
| `bowser`                | Moderate in JS (~5x slower than `user-agent-classifier` in `mitata` runs); fast startup                                          |
| `ua-parser-js` (v1)     | Moderate in JS (~12x slower than `user-agent-classifier` in `mitata` runs)                                                       |
| `ua-parser-js` (v2)     | Moderate in JS (~26x slower than `user-agent-classifier` in `mitata` runs)                                                       |
| `user-agent-parser`     | Slower (~320x slower than `user-agent-classifier` in native Rust `divan` runs); noticeable startup cost compiling `regexes.yaml` |
| `device-detector-js`    | Slowest (~460x slower than `user-agent-classifier` in `mitata` runs) due to its large device/bot catalog                         |
