import type { ClassifierWorkerMessage } from "./classifier-types.mts";
import {
	RUST_LIBRARIES,
	type RustLibraryId,
	RustWasmClient,
} from "./rust-wasm.mts";

export type RustClassifierRequest =
	| {
			readonly type: "init-wasm";
			readonly wasmModule: WebAssembly.Module | null;
			readonly wasmError: string | null;
	  }
	| {
			readonly type: "init-regexes";
			readonly regexesBytes: Uint8Array | null;
			readonly regexesError: string | null;
	  }
	| {
			readonly type: "classify";
			readonly requestId: number;
			readonly ua: string;
	  };

let client: RustWasmClient | null = null;
let wasmError: string | null = null;
let regexesInitialized = false;
let regexesError: string | null = null;
let pendingRegexesBytes: Uint8Array | null = null;
let latestRequest: { readonly requestId: number; readonly ua: string } | null =
	null;

function postLibrary(
	lib: (typeof RUST_LIBRARIES)[number],
	requestId: number,
	ua: string,
): void {
	if (wasmError !== null) {
		self.postMessage({
			type: "library-error",
			requestId,
			id: lib.id,
			message: `Error loading WASM: ${wasmError}`,
		} satisfies ClassifierWorkerMessage<RustLibraryId>);
		return;
	}
	if (client === null) {
		return;
	}
	if (lib.needsRegexes) {
		if (regexesError !== null) {
			self.postMessage({
				type: "library-error",
				requestId,
				id: lib.id,
				message: `Error loading regexes.yaml: ${regexesError}`,
			} satisfies ClassifierWorkerMessage<RustLibraryId>);
			return;
		}
		if (!regexesInitialized) {
			return;
		}
	}
	try {
		self.postMessage({
			type: "library-result",
			requestId,
			id: lib.id,
			json: client.classify(lib.libId, ua),
		} satisfies ClassifierWorkerMessage<RustLibraryId>);
	} catch (err) {
		self.postMessage({
			type: "library-error",
			requestId,
			id: lib.id,
			message: err instanceof Error ? err.message : "Classification error",
		} satisfies ClassifierWorkerMessage<RustLibraryId>);
	}
}

function tryInitRegexes(): void {
	if (client === null || regexesInitialized || pendingRegexesBytes === null) {
		return;
	}
	try {
		client.initRegexes(pendingRegexesBytes);
		regexesInitialized = true;
		pendingRegexesBytes = null;
	} catch (err) {
		regexesError = err instanceof Error ? err.message : "Failed to parse YAML";
	}
}

function flushLatest(onlyRegexes = false): void {
	if (latestRequest === null) {
		return;
	}
	for (const lib of RUST_LIBRARIES) {
		if (onlyRegexes && !lib.needsRegexes) {
			continue;
		}
		postLibrary(lib, latestRequest.requestId, latestRequest.ua);
	}
}

self.addEventListener(
	"message",
	async (event: MessageEvent<RustClassifierRequest>) => {
		const msg = event.data;
		switch (msg.type) {
			case "init-wasm":
				if (msg.wasmModule === null) {
					wasmError = msg.wasmError ?? "Failed to load WASM";
					flushLatest();
					return;
				}
				try {
					client = await RustWasmClient.fromModule(msg.wasmModule);
					flushLatest();
					tryInitRegexes();
					if (regexesInitialized || regexesError !== null) {
						flushLatest(true);
					}
				} catch (err) {
					wasmError =
						err instanceof Error ? err.message : "Failed to instantiate WASM";
					flushLatest();
				}
				break;

			case "init-regexes":
				if (msg.regexesBytes === null) {
					regexesError = msg.regexesError ?? "Failed to load regexes.yaml";
					flushLatest(true);
					return;
				}
				pendingRegexesBytes = msg.regexesBytes;
				tryInitRegexes();
				if (regexesInitialized || regexesError !== null) {
					flushLatest(true);
				}
				break;

			case "classify":
				latestRequest = { requestId: msg.requestId, ua: msg.ua };
				flushLatest();
				break;
		}
	},
);
