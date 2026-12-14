/// <reference types="node" />

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import cases from "../../../parsed_user_agent_test_cases.json" with {
	type: "json",
};
import { type Classification, init } from "../src/index.mts";

interface TestCase {
	user_agent: string;
	is_mobile?: boolean;
	is_webview?: boolean;
	is_bot?: boolean;
	platform: string | null;
	platform_version?: number[];
	is_platform_version_frozen?: boolean;
	engine: string | null;
	engine_version?: number[];
	browser: string | null;
	browser_version?: number[];
}

function toNamedVersion(
	name: string | null,
	version?: number[],
): { name: string; version: number[] | null } | null {
	return name === null ? null : { name, version: version ?? null };
}

const wasmUrl = new URL("../dist/wasm_pkg.wasm", import.meta.url);

test("parsed_user_agent_test_cases.json (wasm)", async () => {
	const parse = await init(await readFile(wasmUrl));
	assert.ok(cases.length > 0);

	for (const c of cases as readonly TestCase[]) {
		const actual = parse(c.user_agent);
		const expected = {
			is_mobile: c.is_mobile ?? false,
			is_webview: c.is_webview ?? false,
			is_bot: c.is_bot ?? false,
			platform:
				c.platform === null
					? null
					: {
							name: c.platform,
							version: c.platform_version ?? null,
							is_version_frozen: c.is_platform_version_frozen ?? false,
						},
			engine: toNamedVersion(c.engine, c.engine_version),
			browser: toNamedVersion(c.browser, c.browser_version),
		} as Classification;
		assert.deepEqual(actual, expected, `Failed for UA: ${c.user_agent}`);
	}
});

test("fits in single 64 KiB WASM page (wasm)", async () => {
	const bytes = await readFile(wasmUrl);
	const { instance } = await WebAssembly.instantiate(bytes);
	const memory = instance.exports.memory as WebAssembly.Memory;
	assert.equal(memory.buffer.byteLength, 65_536);
});
