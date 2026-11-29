import {
	RUST_LIBRARIES,
	type RustLibraryId,
	RustWasmClient,
} from "./rust-wasm.mts";

export interface RustLibraryResult {
	readonly id: RustLibraryId;
	readonly batchesPerSec: number;
	readonly uasPerSec: number;
	readonly meanBatchMs: number;
	readonly iterations: number;
}

export type RustWorkerRequest = {
	readonly type: "run";
	readonly corpus: readonly string[];
	readonly wasmModule: WebAssembly.Module;
	readonly regexesBytes: Uint8Array | null;
	readonly regexesError: string | null;
};

export type RustWorkerMessage =
	| { readonly type: "library-start"; readonly id: RustLibraryId }
	| { readonly type: "library-done"; readonly result: RustLibraryResult }
	| {
			readonly type: "library-error";
			readonly id: RustLibraryId;
			readonly message: string;
	  }
	| { readonly type: "done" }
	| { readonly type: "error"; readonly message: string };

const TARGET_DURATION_MS = 500;
const MIN_BATCHES = 5;

let regexesInitialized = false;

function benchmarkLibrary(
	client: RustWasmClient,
	id: RustLibraryId,
	libId: number,
	corpusLen: number,
): RustLibraryResult {
	// Calibrate iteration count inside WASM so the timed run makes one single
	// boundary call for ~TARGET_DURATION_MS of pure Rust execution.
	let calibIters = 1;
	let calibMs = 0;
	let sink = 0;
	while (calibMs < 50 && calibIters < 1_000_000) {
		const t0 = performance.now();
		sink += client.bench(libId, calibIters);
		calibMs = performance.now() - t0;
		if (calibMs < 50) {
			calibIters *= 2;
		}
	}

	const iterations =
		calibMs > 0
			? Math.max(
					MIN_BATCHES,
					Math.round((calibIters * TARGET_DURATION_MS) / calibMs),
				)
			: MIN_BATCHES;

	const start = performance.now();
	sink += client.bench(libId, iterations);
	const elapsedMs = performance.now() - start;

	(self as unknown as { __rustBenchSink?: number }).__rustBenchSink = sink;

	const meanBatchMs = elapsedMs / iterations;
	const batchesPerSec = (iterations * 1000) / elapsedMs;
	const uasPerSec = batchesPerSec * corpusLen;

	return {
		id,
		batchesPerSec,
		uasPerSec,
		meanBatchMs,
		iterations,
	};
}

self.addEventListener(
	"message",
	async (event: MessageEvent<RustWorkerRequest>) => {
		if (event.data.type !== "run") {
			return;
		}

		const { corpus, wasmModule, regexesBytes, regexesError } = event.data;
		if (corpus.length === 0) {
			self.postMessage({
				type: "error",
				message: "Corpus is empty. Enter at least one User-Agent string.",
			} satisfies RustWorkerMessage);
			return;
		}

		let client: RustWasmClient;
		try {
			client = await RustWasmClient.fromModule(wasmModule);
			client.setCorpus(corpus.join("\n"));
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to initialize WASM";
			self.postMessage({
				type: "error",
				message,
			} satisfies RustWorkerMessage);
			return;
		}

		for (const lib of RUST_LIBRARIES) {
			self.postMessage({
				type: "library-start",
				id: lib.id,
			} satisfies RustWorkerMessage);

			try {
				if (lib.needsRegexes && !regexesInitialized) {
					if (regexesBytes === null) {
						throw new Error(regexesError ?? "Failed to load regexes.yaml");
					}
					client.initRegexes(regexesBytes);
					regexesInitialized = true;
				}
				const result = benchmarkLibrary(
					client,
					lib.id,
					lib.libId,
					corpus.length,
				);
				self.postMessage({
					type: "library-done",
					result,
				} satisfies RustWorkerMessage);
			} catch (err) {
				const message =
					err instanceof Error ? err.message : "Failed to run benchmark";
				self.postMessage({
					type: "library-error",
					id: lib.id,
					message,
				} satisfies RustWorkerMessage);
			}
		}

		self.postMessage({ type: "done" } satisfies RustWorkerMessage);
	},
);
