/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import cases from "../../../parsed_user_agent_test_cases.json" with {
	type: "json",
};
import { type Classification, parse } from "../src/index.mts";

interface TestCaseEntry {
	name: string;
	version?: number[] | null;
}

interface TestCase {
	user_agent: string;
	is_mobile?: boolean;
	is_webview?: boolean;
	is_bot?: boolean;
	reported_platform: TestCaseEntry | null;
	engine: TestCaseEntry | null;
	browser: TestCaseEntry | null;
}

function normalizeEntry(
	entry: TestCaseEntry | null,
): { name: string; version: number[] | null } | null {
	return entry === null
		? null
		: { name: entry.name, version: entry.version ?? null };
}

test("parsed_user_agent_test_cases.json", () => {
	assert.ok(cases.length > 0);

	for (const c of cases as readonly TestCase[]) {
		const actual = parse(c.user_agent);
		const expected = {
			is_mobile: c.is_mobile ?? false,
			is_webview: c.is_webview ?? false,
			is_bot: c.is_bot ?? false,
			reported_platform: normalizeEntry(c.reported_platform),
			engine: normalizeEntry(c.engine),
			browser: normalizeEntry(c.browser),
		} as Classification;
		assert.deepEqual(actual, expected, `Failed for UA: ${c.user_agent}`);
	}
});
