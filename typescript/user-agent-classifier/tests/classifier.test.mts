/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import cases from "../../../parsed_user_agent_test_cases.json" with {
	type: "json",
};
import { type Classification, parse } from "../src/index.mts";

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

test("parsed_user_agent_test_cases.json", () => {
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
