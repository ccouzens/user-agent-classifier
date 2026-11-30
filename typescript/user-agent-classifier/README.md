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
for why `User-Agent` strings are often frozen or spoofed (and why the platform
field is named `reported_platform`).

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
	reported_platform: { name: "iPhone", version: [27, 2, 0] },
	engine: { name: "webkit", version: [27, 2] },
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

## Benchmarks

`typescript/benchmarks` compares `user-agent-classifier` against
`ua-parser-js (v1)`, `ua-parser-js (v2)`, `bowser`, and `device-detector-js`
over the `User-Agent` strings in `parsed_user_agent_test_cases.json` using
`mitata` (`just bench-ts`):

| Library                 | Mean Latency | p75 Latency |
| ----------------------- | ------------ | ----------- |
| `user-agent-classifier` | 215.06 µs    | 211.60 µs   |
| `ua-parser-js (v1)`     | 2.55 ms      | 2.62 ms     |
| `ua-parser-js (v2)`     | 5.57 ms      | 5.67 ms     |
| `bowser`                | 1.16 ms      | 1.17 ms     |
| `device-detector-js`    | 99.98 ms     | 100.43 ms   |

## Links

- [Live classifier & benchmarks](https://ccouzens.github.io/user-agent-classifier/)
- [TypeScript package on npm](https://www.npmjs.com/package/user-agent-classifier)
- [GitHub](https://github.com/ccouzens/user-agent-classifier)
