import Bowser from "bowser";
import { parseUserAgent as parseDetectBrowser } from "detect-browser";
import UAParserV1 from "ua-parser-js";
import { parse } from "user-agent-classifier";
import woothee from "woothee";
import {
	loadDeviceDetector,
	loadUaParserV2,
	type ParserFn,
} from "./cdn-parsers.mts";
import type { ClassifierWorkerMessage } from "./classifier-types.mts";

export type TsLibraryId =
	| "user-agent-classifier"
	| "ua-parser-js (v1)"
	| "ua-parser-js (v2)"
	| "bowser"
	| "detect-browser"
	| "woothee"
	| "device-detector-js";

export type TsClassifierRequest = {
	readonly type: "classify";
	readonly requestId: number;
	readonly ua: string;
};

type SlotState =
	| { readonly status: "loading" }
	| { readonly status: "ready"; readonly fn: ParserFn<unknown> }
	| { readonly status: "error"; readonly message: string };

function formatOutputJson(value: unknown): string {
	if (typeof value === "object" && value !== null && !Array.isArray(value)) {
		const { ua: _ua, ...rest } = value as Record<string, unknown>;
		return JSON.stringify(rest, null, 2);
	}
	return JSON.stringify(value, null, 2);
}

const slots: Record<TsLibraryId, SlotState> = {
	"user-agent-classifier": { status: "ready", fn: parse },
	"ua-parser-js (v1)": { status: "ready", fn: UAParserV1 },
	"ua-parser-js (v2)": { status: "loading" },
	bowser: { status: "ready", fn: (ua) => Bowser.parse(ua) },
	"detect-browser": { status: "ready", fn: parseDetectBrowser },
	woothee: { status: "ready", fn: (ua) => woothee.parse(ua) },
	"device-detector-js": { status: "loading" },
};

let latestRequest: { readonly requestId: number; readonly ua: string } | null =
	null;

function postSlotResult(id: TsLibraryId, requestId: number, ua: string): void {
	const state = slots[id];
	if (state.status === "ready") {
		try {
			self.postMessage({
				type: "library-result",
				requestId,
				id,
				json: formatOutputJson(state.fn(ua)),
			} satisfies ClassifierWorkerMessage<TsLibraryId>);
		} catch (err) {
			self.postMessage({
				type: "library-error",
				requestId,
				id,
				message: err instanceof Error ? err.message : "Classification error",
			} satisfies ClassifierWorkerMessage<TsLibraryId>);
		}
	} else if (state.status === "error") {
		self.postMessage({
			type: "library-error",
			requestId,
			id,
			message: state.message,
		} satisfies ClassifierWorkerMessage<TsLibraryId>);
	}
}

function loadAsyncSlot(
	id: TsLibraryId,
	loader: () => Promise<ParserFn<unknown>>,
): void {
	void loader().then(
		(fn) => {
			slots[id] = { status: "ready", fn };
			if (latestRequest !== null) {
				postSlotResult(id, latestRequest.requestId, latestRequest.ua);
			}
		},
		(err: unknown) => {
			slots[id] = {
				status: "error",
				message: `Error loading from CDN: ${
					err instanceof Error ? err.message : "Unknown error"
				}`,
			};
			if (latestRequest !== null) {
				postSlotResult(id, latestRequest.requestId, latestRequest.ua);
			}
		},
	);
}

loadAsyncSlot("ua-parser-js (v2)", loadUaParserV2);
loadAsyncSlot("device-detector-js", loadDeviceDetector);

self.addEventListener("message", (event: MessageEvent<TsClassifierRequest>) => {
	if (event.data.type !== "classify") {
		return;
	}
	const { requestId, ua } = event.data;
	latestRequest = { requestId, ua };
	for (const id of Object.keys(slots) as TsLibraryId[]) {
		postSlotResult(id, requestId, ua);
	}
});
