/// <reference types="node" />

import { readFile } from "node:fs/promises";
import Bowser from "bowser";
import DeviceDetector from "device-detector-js";
import { bench, do_not_optimize, run } from "mitata";
import { UAParser } from "ua-parser-js";
import UAParserV1 from "ua-parser-js-v1";
import { parse } from "user-agent-classifier";
import {
	init as initWasm,
	parse as parseWasm,
} from "user-agent-classifier-wasm";
import {
	init as initWasmAscii,
	parse as parseWasmAscii,
} from "user-agent-classifier-wasm-ascii";
import cases from "../../parsed_user_agent_test_cases.json" with {
	type: "json",
};

const corpus: readonly string[] = cases.map((c) => c.user_agent);

await Promise.all([
	initWasm(
		await readFile(
			new URL(import.meta.resolve("user-agent-classifier-wasm/wasm_pkg.wasm")),
		),
	),
	initWasmAscii(
		await readFile(
			new URL(
				import.meta.resolve("user-agent-classifier-wasm-ascii/wasm_pkg.wasm"),
			),
		),
	),
]);

const deviceDetector = new DeviceDetector();

bench(`user-agent-classifier (${corpus.length} UAs)`, () => {
	for (const ua of corpus) {
		do_not_optimize(parse(ua));
	}
});

bench(`user-agent-classifier-wasm (${corpus.length} UAs)`, () => {
	for (const ua of corpus) {
		do_not_optimize(parseWasm(ua));
	}
});

bench(`user-agent-classifier-wasm-ascii (${corpus.length} UAs)`, () => {
	for (const ua of corpus) {
		do_not_optimize(parseWasmAscii(ua));
	}
});

bench(`ua-parser-js (v1) (${corpus.length} UAs)`, () => {
	for (const ua of corpus) {
		do_not_optimize(UAParserV1(ua));
	}
});

bench(`ua-parser-js (v2) (${corpus.length} UAs)`, () => {
	for (const ua of corpus) {
		do_not_optimize(UAParser(ua));
	}
});

bench(`bowser (${corpus.length} UAs)`, () => {
	for (const ua of corpus) {
		do_not_optimize(Bowser.parse(ua));
	}
});

bench(`device-detector-js (${corpus.length} UAs)`, () => {
	for (const ua of corpus) {
		do_not_optimize(deviceDetector.parse(ua));
	}
});

await run();
