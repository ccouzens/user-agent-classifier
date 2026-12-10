/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import cases from "../../../parsed_user_agent_test_cases.json" with {
	type: "json",
};
import { type Classification, init, parse } from "../src/index.mts";

interface TestCase {
	user_agent: string;
	is_mobile?: boolean;
	is_webview?: boolean;
	is_bot?: boolean;
	reported_platform: string;
	reported_platform_version?: number[];
	engine: { name: string; major?: number; version?: number[] | null };
	browser: { name: string; version: number[] | null } | null;
}

test("parsed_user_agent_test_cases.json (wasm ascii/bytes)", async () => {
	await init();
	assert.ok(cases.length > 0);

	for (const c of cases as readonly TestCase[]) {
		const actual = parse(c.user_agent);
		const reportedPlatform =
			c.reported_platform === "Linux" ||
			c.reported_platform === "XboxOne" ||
			c.reported_platform === "WebOS" ||
			c.reported_platform === "Other"
				? { name: c.reported_platform }
				: {
						name: c.reported_platform,
						version: c.reported_platform_version ?? null,
					};
		const expected = {
			is_mobile: c.is_mobile ?? false,
			is_webview: c.is_webview ?? false,
			is_bot: c.is_bot ?? false,
			reported_platform: reportedPlatform,
			engine: c.engine,
			browser: c.browser,
		} as Classification;
		assert.deepEqual(actual, expected, `Failed for UA: ${c.user_agent}`);
	}
});
