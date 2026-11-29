/// <reference types="vite/client" />
import { initClassifierPage } from "./classifier-page.mts";
import wasmUrl from "./rust_site.wasm?url";
import type { RustClassifierRequest } from "./rust-classifier.worker.mts";
import {
	preloadRustWasmAssets,
	RUST_LIBRARIES,
	type RustLibraryId,
} from "./rust-wasm.mts";

const { wasmModulePromise, regexesPromise } = preloadRustWasmAssets(wasmUrl);

initClassifierPage<RustLibraryId>({
	libraries: RUST_LIBRARIES,
	createWorker: () => {
		const worker = new Worker(
			new URL("./rust-classifier.worker.mts", import.meta.url),
			{ type: "module" },
		);
		void wasmModulePromise.then((res) => {
			worker.postMessage({
				type: "init-wasm",
				wasmModule: res.module,
				wasmError: res.error,
			} satisfies RustClassifierRequest);
		});
		void regexesPromise.then((res) => {
			worker.postMessage({
				type: "init-regexes",
				regexesBytes: res.bytes,
				regexesError: res.error,
			} satisfies RustClassifierRequest);
		});
		return worker;
	},
});
