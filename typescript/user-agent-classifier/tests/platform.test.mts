/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { parseLeadingU16 } from "../src/parse.mts";
import { parsePlatformSegment } from "../src/platform.mts";

test("parsePlatformSegment", () => {
	assert.deepEqual(
		parsePlatformSegment("Android 17", undefined, parseLeadingU16),
		{
			name: "Android",
			version: [17, 0, 0],
			is_version_frozen: false,
		},
	);
	assert.deepEqual(
		parsePlatformSegment("CrOS x86_64 14541.0.0", undefined, parseLeadingU16),
		{ name: "CrOS", version: [14541, 0, 0], is_version_frozen: true },
	);
	assert.deepEqual(
		parsePlatformSegment(
			"Intel Mac OS X 10_15_7",
			{ name: "Macintosh", version: null, is_version_frozen: false },
			parseLeadingU16,
		),
		{ name: "Macintosh", version: [10, 15, 7], is_version_frozen: true },
	);
	assert.deepEqual(
		parsePlatformSegment(
			"Intel Mac OS X 11_7",
			{ name: "Macintosh", version: null, is_version_frozen: false },
			parseLeadingU16,
		),
		{ name: "Macintosh", version: [11, 7, 0], is_version_frozen: false },
	);
	assert.deepEqual(
		parsePlatformSegment("Windows NT 10.0", undefined, parseLeadingU16),
		{ name: "Windows", version: [10, 0, 0], is_version_frozen: true },
	);
	assert.deepEqual(
		parsePlatformSegment("Windows NT 6.3", undefined, parseLeadingU16),
		{ name: "Windows", version: [6, 3, 0], is_version_frozen: false },
	);
});
