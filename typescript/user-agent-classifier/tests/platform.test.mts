/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { reportedPlatformVersion } from "../src/index.mts";
import { parseLeadingU16 } from "../src/parse.mts";
import { parsePlatformSegment } from "../src/reported_platform.mts";

test("reportedPlatformVersion helper", () => {
	assert.deepEqual(
		reportedPlatformVersion({ name: "Android", version: [17, 0, 0] }),
		[17, 0, 0],
	);
	assert.deepEqual(
		reportedPlatformVersion({ name: "iPhone", version: [27, 2, 0] }),
		[27, 2, 0],
	);
	assert.equal(reportedPlatformVersion({ name: "Linux" }), null);
	assert.equal(reportedPlatformVersion({ name: "Other" }), null);
});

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
