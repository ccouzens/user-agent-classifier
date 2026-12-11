/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { parseLeadingU16 } from "../src/parse.mts";
import { parsePlatformSegment } from "../src/reported_platform.mts";

test("parsePlatformSegment", () => {
	assert.deepEqual(
		parsePlatformSegment("Android 17", undefined, parseLeadingU16),
		{
			name: "Android",
			version: [17, 0, 0],
		},
	);
	assert.deepEqual(
		parsePlatformSegment("CrOS x86_64 14541.0.0", undefined, parseLeadingU16),
		{ name: "CrOS", version: null },
	);
	assert.deepEqual(
		parsePlatformSegment(
			"Intel Mac OS X 10_15_7",
			{ name: "Macintosh", version: null },
			parseLeadingU16,
		),
		undefined,
	);
	assert.deepEqual(
		parsePlatformSegment(
			"Intel Mac OS X 11_7",
			{ name: "Macintosh", version: null },
			parseLeadingU16,
		),
		{ name: "Macintosh", version: [11, 7, 0] },
	);
	assert.deepEqual(
		parsePlatformSegment("Windows NT 10.0", undefined, parseLeadingU16),
		{ name: "Windows", version: null },
	);
	assert.deepEqual(
		parsePlatformSegment("Windows NT 6.3", undefined, parseLeadingU16),
		{ name: "Windows", version: [6, 3, 0] },
	);
});
