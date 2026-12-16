# user-agent-classifier

Zero-allocation, regex-free, `no_std` Rust `User-Agent` classifier for
observability — extracts rendering engine, platform, mobile, WebView, bot, and
browser. The focus is on `User-Agent` strings that a contemporary website may
see in its traffic.

`user_agent_classifier::parse(ua)` scans the string in a single pass without
heap allocations or regular expressions and borrows `browser.name` directly from
the input slice.

See
[prometheus-labels.md](https://github.com/ccouzens/user-agent-classifier/blob/main/prometheus-labels.md)
for using the classified fields as Prometheus metric labels (bounded values,
browser allowlisting, and engine version bucketing).

See
[robot-comparison.md](https://github.com/ccouzens/user-agent-classifier/blob/main/robot-comparison.md)
for a machine-generated comparison of Rust and TypeScript `User-Agent` libraries
(fields returned, accuracy across traffic categories, and performance).

See
[out-of-scope-user-agents.md](https://github.com/ccouzens/user-agent-classifier/blob/main/out-of-scope-user-agents.md)
for `User-Agent` strings considered out of scope (such as legacy devices left
behind by the HTTPS requirements of the modern web).

See
[user-agent-accuracy.md](https://github.com/ccouzens/user-agent-classifier/blob/main/user-agent-accuracy.md)
for why `User-Agent` strings are often frozen or spoofed (and what `platform`
actually represents).

API documentation is available on
[docs.rs](https://docs.rs/user-agent-classifier).

## Usage

```bash
cargo add user-agent-classifier
```

```rust
use user_agent_classifier::{
    Browser, BrowserName, Classification, Engine, EngineName, Platform, PlatformName, parse,
};

let ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
let parsed = parse(ua);

assert!(matches!(
    parsed,
    Classification {
        is_mobile: true,
        is_webview: false,
        is_bot: false,
        platform: Some(Platform {
            name: PlatformName::IPhone,
            version: Some((27, 2, 0)),
            is_version_frozen: false,
            ..
        }),
        engine: Some(Engine {
            name: EngineName::WebKit,
            version: Some((27, 2, 0)),
            ..
        }),
        browser: Some(Browser {
            name: BrowserName::Sliced("Safari"),
            version: Some((27, 2, 0)),
            ..
        }),
        ..
    }
));
```

See
[parsed_user_agent_test_cases.json](https://github.com/ccouzens/user-agent-classifier/blob/main/parsed_user_agent_test_cases.json)
for a set of examples illustrating how various browser, WebView, and bot
`User-Agent` strings are parsed (the test corpus file uses a compact flat
schema, whereas `Classification` serializes with nested `platform`, `engine`,
and `browser` objects matching the TypeScript package).

### Cargo features

- `serde` (enabled by default): Implements `serde::Serialize` for
  `Classification`, `Platform`, `PlatformName`, `Engine`, `EngineName`,
  `Browser`, and `BrowserName`. Disable with `default-features = false` for zero
  runtime dependencies.

## Benchmarks

`crates/benchmarks` compares `user-agent-classifier` against `woothee` and
`user-agent-parser` over the `User-Agent` strings in
`parsed_user_agent_test_cases.json`:

| Library                 | Median Latency | Throughput    | Heap Allocations      |
| ----------------------- | -------------- | ------------- | --------------------- |
| `user-agent-classifier` | 35.9 µs        | 2.673 Mitem/s | 0 allocs (0 B)        |
| `woothee`               | 98 µs          | 979.5 Kitem/s | 443 allocs (13.55 KB) |
| `user-agent-parser`     | 11.54 ms       | 8.318 Kitem/s | 254 allocs (14.92 KB) |

Median latency, throughput, and heap allocations reported by `divan`
(`just bench-rust`).

## Links

- [Live classifier & benchmarks](https://ccouzens.github.io/user-agent-classifier/)
- [Rust crate on crates.io](https://crates.io/crates/user-agent-classifier)
- [Rust docs on docs.rs](https://docs.rs/user-agent-classifier/latest/user_agent_classifier/)
- [GitHub](https://github.com/ccouzens/user-agent-classifier)
