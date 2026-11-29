/// <reference types="node" />

import assert from "node:assert/strict";
import test from "node:test";

import { parseComment } from "../src/comment.mts";
import { parseLeadingU16, parseVersion, parseVersion3 } from "../src/parse.mts";

const parsers = { parseVersion, parseVersion3, parseLeadingU16 };

test("android webview comment", () => {
	assert.deepEqual(
		parseComment(
			"Linux; Android 11; moto g(7) power Build/QPO30.52-29; wv",
			parsers,
		),
		{
			is_mobile: false,
			is_webview: true,
			is_bot: false,
			trident: undefined,
			gecko_rv: undefined,
			reported_platform: { name: "Android", version: [11, 0, 0] },
			specific_browser: undefined,
			bot_browser: undefined,
		},
	);
});

test("compatible bot comment", () => {
	assert.deepEqual(
		parseComment(
			"compatible; Googlebot/2.1; +http://www.google.com/bot.html",
			parsers,
		),
		{
			is_mobile: false,
			is_webview: false,
			is_bot: true,
			trident: undefined,
			gecko_rv: undefined,
			reported_platform: undefined,
			specific_browser: undefined,
			bot_browser: { name: "Googlebot", version: [2, 1, 0] },
		},
	);
});

test("ie outlook comment", () => {
	assert.deepEqual(
		parseComment(
			"compatible; MSIE 7.0; Windows NT 10.0; WOW64; Trident/7.0; Microsoft Outlook 16.0.4266",
			parsers,
		),
		{
			is_mobile: false,
			is_webview: false,
			is_bot: false,
			trident: 7,
			gecko_rv: undefined,
			reported_platform: { name: "Windows", version: null },
			specific_browser: {
				name: "Microsoft Outlook",
				version: [16, 0, 4266],
			},
			bot_browser: undefined,
		},
	);
});

test("via proxy comment", () => {
	assert.deepEqual(
		parseComment(
			"Macintosh; Intel Mac OS X 10_15_7; via ExampleProxy",
			parsers,
		),
		{
			is_mobile: false,
			is_webview: false,
			is_bot: true,
			trident: undefined,
			gecko_rv: undefined,
			reported_platform: { name: "Macintosh", version: null },
			specific_browser: undefined,
			bot_browser: { name: "ExampleProxy", version: null },
		},
	);
});

test("comment at browser", () => {
	assert.deepEqual(
		parseComment(
			"iPhone; CPU iPhone OS 18_0 like Mac OS X; Mobile; MyApp build@1.2.3",
			parsers,
		),
		{
			is_mobile: true,
			is_webview: false,
			is_bot: false,
			trident: undefined,
			gecko_rv: undefined,
			reported_platform: { name: "iPhone", version: [18, 0, 0] },
			specific_browser: { name: "MyApp", version: [1, 2, 3] },
			bot_browser: undefined,
		},
	);
});

test("compatible does not swallow next segment", () => {
	assert.deepEqual(
		parseComment("compatible; Windows NT 10.0; Trident/7.0", parsers),
		{
			is_mobile: false,
			is_webview: false,
			is_bot: true,
			trident: 7,
			gecko_rv: undefined,
			reported_platform: { name: "Windows", version: null },
			specific_browser: undefined,
			bot_browser: { name: "Windows", version: null },
		},
	);
});
