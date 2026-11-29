/// <reference types="vite/client" />
import wasmUrl from "./rust_site.wasm?url";

export const RUST_LIBRARIES = [
	{
		id: "user-agent-classifier",
		libId: 0,
		license: "MIT",
		badge: "This library",
		needsRegexes: false,
	},
	{
		id: "woothee",
		libId: 1,
		license: "Apache-2.0",
		needsRegexes: false,
	},
	{
		id: "user-agent-parser",
		libId: 2,
		license: "MIT",
		needsRegexes: true,
	},
	{
		id: "uaparser",
		libId: 3,
		license: "MIT",
		needsRegexes: true,
	},
] as const;

export type RustLibraryId = (typeof RUST_LIBRARIES)[number]["id"];

const REGEXES_YAML_URL =
	"https://cdn.jsdelivr.net/gh/ua-parser/uap-core@73e7340c3ed8055051607b296bf46ead7aa5f19e/regexes.yaml";

interface WasmExports {
	readonly memory: WebAssembly.Memory;
	alloc(len: number): number;
	dealloc(ptr: number, len: number): void;
	init_regexes(ptr: number, len: number): number;
	classify(libId: number, ptr: number, len: number): bigint;
	set_corpus(ptr: number, len: number): number;
	bench(libId: number, iterations: number): number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface PreloadedRustWasmAssets {
	readonly wasmModulePromise: Promise<
		| { readonly module: WebAssembly.Module; readonly error: null }
		| { readonly module: null; readonly error: string }
	>;
	readonly regexesPromise: Promise<
		| { readonly bytes: Uint8Array; readonly error: null }
		| { readonly bytes: null; readonly error: string }
	>;
}

export function preloadRustWasmAssets(
	wasmAssetUrl: string,
): PreloadedRustWasmAssets {
	const wasmModulePromise = WebAssembly.compileStreaming(
		fetch(wasmAssetUrl),
	).then(
		(module) => ({ module, error: null }),
		(err: unknown) => ({
			module: null,
			error: err instanceof Error ? err.message : "Failed to load WASM",
		}),
	);

	const regexesPromise = fetchRegexesBytes().then(
		(bytes) => ({ bytes, error: null }),
		(err: unknown) => ({
			bytes: null,
			error: err instanceof Error ? err.message : "Failed to load regexes.yaml",
		}),
	);

	return { wasmModulePromise, regexesPromise };
}

export async function fetchRegexesBytes(): Promise<Uint8Array> {
	const response = await fetch(REGEXES_YAML_URL);
	if (!response.ok) {
		throw new Error(
			`Failed to fetch regexes.yaml (${response.status} ${response.statusText})`,
		);
	}
	return new Uint8Array(await response.arrayBuffer());
}

export class RustWasmClient {
	readonly #exports: WasmExports;
	#regexesPromise: Promise<void> | null = null;

	private constructor(exports: WasmExports) {
		this.#exports = exports;
	}

	static async fromModule(module: WebAssembly.Module): Promise<RustWasmClient> {
		const instance = await WebAssembly.instantiate(module);
		return new RustWasmClient(instance.exports as unknown as WasmExports);
	}

	static async load(): Promise<RustWasmClient> {
		const { instance } = await WebAssembly.instantiateStreaming(fetch(wasmUrl));
		return new RustWasmClient(instance.exports as unknown as WasmExports);
	}

	#writeBytes(bytes: Uint8Array): [ptr: number, len: number] {
		const len = bytes.length;
		const ptr = this.#exports.alloc(len);
		if (len > 0) {
			new Uint8Array(this.#exports.memory.buffer, ptr, len).set(bytes);
		}
		return [ptr, len];
	}

	#writeString(value: string): [ptr: number, len: number] {
		return this.#writeBytes(encoder.encode(value));
	}

	#readPackedString(packed: bigint): string {
		const ptr = Number((packed >> 32n) & 0xffff_ffffn);
		const len = Number(packed & 0xffff_ffffn);
		try {
			if (len === 0) {
				return "";
			}
			const view = new Uint8Array(this.#exports.memory.buffer, ptr, len);
			return decoder.decode(view);
		} finally {
			this.#exports.dealloc(ptr, len);
		}
	}

	initRegexes(bytes: Uint8Array): void {
		const [ptr, len] = this.#writeBytes(bytes);
		let status: number;
		try {
			status = this.#exports.init_regexes(ptr, len);
		} finally {
			this.#exports.dealloc(ptr, len);
		}
		if (status !== 0) {
			throw new Error(`Failed to initialize regexes.yaml (code ${status})`);
		}
	}

	ensureRegexes(): Promise<void> {
		if (this.#regexesPromise === null) {
			this.#regexesPromise = (async () => {
				const bytes = await fetchRegexesBytes();
				this.initRegexes(bytes);
			})();
		}
		return this.#regexesPromise;
	}

	classify(libId: number, ua: string): string {
		const [ptr, len] = this.#writeString(ua);
		try {
			const packed = this.#exports.classify(libId, ptr, len);
			return this.#readPackedString(packed);
		} finally {
			this.#exports.dealloc(ptr, len);
		}
	}

	setCorpus(corpusText: string): number {
		const [ptr, len] = this.#writeString(corpusText);
		try {
			return this.#exports.set_corpus(ptr, len);
		} finally {
			this.#exports.dealloc(ptr, len);
		}
	}

	bench(libId: number, iterations: number): number {
		return this.#exports.bench(libId, iterations);
	}
}
