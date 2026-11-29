/// <reference types="vite/client" />
import { initBenchmarkPage } from "./benchmark-page.mts";
import wasmUrl from "./rust_site.wasm?url";
import type { RustWorkerRequest } from "./rust-benchmark.worker.mts";
import {
	preloadRustWasmAssets,
	RUST_LIBRARIES,
	type RustLibraryId,
} from "./rust-wasm.mts";

const { wasmModulePromise, regexesPromise } = preloadRustWasmAssets(wasmUrl);

initBenchmarkPage<RustLibraryId, RustWorkerRequest>({
	libraryIds: RUST_LIBRARIES.map((lib) => lib.id),
	baselineId: "user-agent-classifier",
	createWorker: () =>
		new Worker(new URL("./rust-benchmark.worker.mts", import.meta.url), {
			type: "module",
		}),
	prepareRequest: async (corpus) => {
		const [wasmResult, regexesResult] = await Promise.all([
			wasmModulePromise,
			regexesPromise,
		]);
		if (wasmResult.module === null) {
			throw new Error(wasmResult.error);
		}
		return {
			type: "run",
			corpus,
			wasmModule: wasmResult.module,
			regexesBytes: regexesResult.bytes,
			regexesError: regexesResult.error,
		};
	},
});
