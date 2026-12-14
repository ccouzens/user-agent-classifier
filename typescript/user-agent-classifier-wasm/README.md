# user-agent-classifier-wasm

WebAssembly wrapper for the Rust
[`user-agent-classifier`](https://github.com/ccouzens/user-agent-classifier)
crate.

Compared to the pure TypeScript
[`user-agent-classifier`](https://www.npmjs.com/package/user-agent-classifier)
package, this package is faster (~4× in Node benchmarks), but requires async
`init()` setup and bundler/runtime attention for loading `wasm_pkg.wasm`.

## Usage

```ts
import { init } from "user-agent-classifier-wasm";

const parse = await init();

const result = parse(
	"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
);
```

In Node.js or environments without
`fetch(new URL("./wasm_pkg.wasm", import.meta.url))` support, pass the WASM
bytes or compiled module to `init(...)`:

```ts
import { readFile } from "node:fs/promises";
import { init } from "user-agent-classifier-wasm";

const parse = await init(
	await readFile(
		new URL(import.meta.resolve("user-agent-classifier-wasm/wasm_pkg.wasm")),
	),
);
```

## How It Works

- **Single 64 KiB page:** Zero heap allocations inside WASM (`#![no_std]`),
  fitting in a single WebAssembly memory page.
- **Full UTF-8 support via ASCII byte operations:** JavaScript encodes the
  `User-Agent` string to UTF-8 with `TextEncoder.encodeInto`, and the Rust WASM
  core parses `&[u8]` directly. Because every delimiter, whitespace, and digit
  check in `user-agent-classifier` is ASCII (`<= 0x7F`), and ASCII bytes never
  appear inside multi-byte UTF-8 sequences (`0x80..=0xFF`), byte-level splitting
  always lands on valid UTF-8 character boundaries. This produces identical
  results to `&str` while avoiding redundant UTF-8 boundary checks.

## Compatibility

The WASM binary uses only WASM MVP instructions; minimum supported environments
are determined by the JavaScript wrapper:

| Environment         | Minimum Version                                     | Limiting Feature                                                                                                                                                                                                                        |
| ------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chrome              | **74+**                                             | [`TextEncoder.prototype.encodeInto()`](https://caniuse.com/mdn-api_textencoder_encodeinto)                                                                                                                                              |
| Edge                | **79+**                                             | [`TextEncoder.prototype.encodeInto()`](https://caniuse.com/mdn-api_textencoder_encodeinto)                                                                                                                                              |
| Firefox             | **66+**                                             | [`TextEncoder.prototype.encodeInto()`](https://caniuse.com/mdn-api_textencoder_encodeinto)                                                                                                                                              |
| Safari / iOS Safari | **15.0+**                                           | [`WebAssembly.instantiateStreaming()`](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static)                                                                                 |
| Node.js             | **14.0+** (`BufferSource`) / **18.0+** (`Response`) | [`??`](https://caniuse.com/mdn-javascript_operators_nullish_coalescing) + ESM `"exports"` / [`instantiateStreaming()`](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static) |
| Deno / Bun          | **1.0+ / 0.1+**                                     | [`encodeInto()`](https://caniuse.com/mdn-api_textencoder_encodeinto) / [`instantiateStreaming()`](https://developer.mozilla.org/en-US/docs/WebAssembly/Reference/JavaScript_interface/instantiateStreaming_static)                      |
