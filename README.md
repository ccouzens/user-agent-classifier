# user-agent-classifier

Regex-free, single-pass `User-Agent` classifier for observability — extracts
rendering engine, platform, mobile, WebView, bot, and browser. The focus is on
`User-Agent` strings that a contemporary website may see in its traffic.

Available in both **Rust** and **TypeScript**, sharing a common design and test
suite:

- **Rust:**
  [crates/user-agent-classifier](crates/user-agent-classifier/README.md)
  (`no_std`, zero-allocation, `crates.io` / `docs.rs`)
- **TypeScript:**
  [typescript/user-agent-classifier](typescript/user-agent-classifier/README.md)
  (zero-dependency, ESM-only)

See [prometheus-labels.md](prometheus-labels.md) for using the classified fields
as Prometheus metric labels (bounded values, browser allowlisting, and engine
version bucketing).

See [parsed_user_agent_test_cases.json](parsed_user_agent_test_cases.json) for a
shared set of examples illustrating how various browser, WebView, and bot
`User-Agent` strings are parsed.

See [ROBOT_COMPARISON.md](ROBOT_COMPARISON.md) for a machine-generated
comparison of Rust and TypeScript `User-Agent` libraries (fields returned,
accuracy across traffic categories, and performance).

See [out-of-scope-user-agents.md](out-of-scope-user-agents.md) for `User-Agent`
strings considered out of scope (such as legacy devices left behind by the HTTPS
requirements of the modern web).

See [user-agent-accuracy.md](user-agent-accuracy.md) for why `User-Agent`
strings are often frozen or spoofed (and why the platform field is named
`reported_platform`).

## Workspace layout

- `crates/user-agent-classifier`: Core Rust library crate.
- `crates/benchmarks`: Rust ecosystem benchmark suite (`divan`).
- `crates/wasm-site`: WebAssembly wrapper for the Rust classifier and
  benchmarks.
- `typescript/user-agent-classifier`: Core TypeScript library package.
- `site`: Interactive browser classifier and benchmark comparison site.
- `parsed_user_agent_test_cases.json`: Shared JSON test suite used by both Rust
  and TypeScript.

## Development

```sh
just check
just test
just build-ts
just preview-site
just bench-rust
just bench-ts
just format
just format-check
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Links

- [Live classifier & benchmarks](https://ccouzens.github.io/user-agent-classifier/)
- [Rust crate on crates.io](https://crates.io/crates/user-agent-classifier)
- [Rust docs on docs.rs](https://docs.rs/user-agent-classifier/latest/user_agent_classifier/)
- [TypeScript package on npm](https://www.npmjs.com/package/user-agent-classifier)
- [GitHub](https://github.com/ccouzens/user-agent-classifier)
