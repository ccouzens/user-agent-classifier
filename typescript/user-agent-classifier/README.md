# user-agent-classifier

Zero-dependency, regex-free TypeScript `User-Agent` classifier for observability
— extracts rendering engine, platform, mobile, WebView, bot, and browser. The
focus is on `User-Agent` strings that a contemporary website may see in its
traffic.

`parse(ua)` scans the string in a single pass without regular expressions and
returns a `Classification` object.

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

## Usage

```bash
npm install user-agent-classifier
```

```ts
import assert from "node:assert/strict";
import { parse } from "user-agent-classifier";

const ua =
	"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";

assert.deepEqual(parse(ua), {
	is_mobile: true,
	is_webview: false,
	is_bot: false,
	platform: { name: "iPhone", version: [27, 2, 0], is_version_frozen: false },
	engine: { name: "webkit", version: [27, 2, 0] },
	browser: { name: "Safari", version: [27, 2, 0] },
});
```

## Design notes

- **ESM-only:** Emits standard ES modules (`.mjs` and `.d.mts`).
- **Zero runtime dependencies:** Works in Node.js, Deno, Bun, browsers, and edge
  runtimes.
- **Shared test suite:** Validated against the same
  [parsed_user_agent_test_cases.json](https://github.com/ccouzens/user-agent-classifier/blob/main/parsed_user_agent_test_cases.json)
  fixture as the Rust crate.

## Compatibility

Compiled with `"target": "ES2024"` as ESM. Minimum supported environments are
determined by logical OR assignment (`||=`) and private class fields (`#rest`):

| Environment         | Minimum Version         | Limiting Feature                                                                                                                                            |
| ------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chrome / Edge       | **85+**                 | [`\|\|=`](https://caniuse.com/mdn-javascript_operators_logical_or_assignment)                                                                               |
| Firefox             | **90+**                 | [`#field`](https://caniuse.com/mdn-javascript_classes_private_class_fields)                                                                                 |
| Safari / iOS Safari | **14.1+ / 14.5+**       | [`#field`](https://caniuse.com/mdn-javascript_classes_private_class_fields)                                                                                 |
| Node.js             | **15.0+** (**16+** LTS) | [`\|\|=`](https://caniuse.com/mdn-javascript_operators_logical_or_assignment)                                                                               |
| Deno / Bun          | **1.5+ / 0.1+**         | [`\|\|=`](https://caniuse.com/mdn-javascript_operators_logical_or_assignment) / [`#field`](https://caniuse.com/mdn-javascript_classes_private_class_fields) |

## Benchmarks

`typescript/benchmarks` compares `user-agent-classifier` and
`user-agent-classifier-wasm` against `ua-parser-js (v1)`, `ua-parser-js (v2)`,
`bowser`, `detect-browser`, `woothee`, and `device-detector-js` over the
`User-Agent` strings in `parsed_user_agent_test_cases.json` using `mitata`
(`just bench-ts`):

| Library                      | Mean Latency | p75 Latency |
| ---------------------------- | ------------ | ----------- |
| `user-agent-classifier`      | 1.50 ms      | 1.39 ms     |
| `user-agent-classifier-wasm` | 334.83 µs    | 338.22 µs   |
| `ua-parser-js (v1)`          | 11.55 ms     | 11.79 ms    |
| `ua-parser-js (v2)`          | 36.38 ms     | 39.87 ms    |
| `bowser`                     | 5.05 ms      | 5.07 ms     |
| `detect-browser`             | 1.04 ms      | 1.04 ms     |
| `woothee`                    | 829.16 µs    | 810.30 µs   |
| `device-detector-js`         | 519.79 ms    | 526.71 ms   |

## Links

- [Live classifier & benchmarks](https://ccouzens.github.io/user-agent-classifier/)
- [TypeScript package on npm](https://www.npmjs.com/package/user-agent-classifier)
- [GitHub](https://github.com/ccouzens/user-agent-classifier)
