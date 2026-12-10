export type MinorVersion = readonly [number, number];
export type PatchVersion = readonly [number, number, number];

export type ReportedPlatform =
	| { readonly name: "Android"; readonly version: PatchVersion | null }
	| { readonly name: "CrOS"; readonly version: PatchVersion | null }
	| { readonly name: "iPad"; readonly version: PatchVersion | null }
	| { readonly name: "iPhone"; readonly version: PatchVersion | null }
	| { readonly name: "Linux" }
	| { readonly name: "Macintosh"; readonly version: PatchVersion | null }
	| { readonly name: "Windows"; readonly version: PatchVersion | null }
	| { readonly name: "PlayStation4"; readonly version: PatchVersion | null }
	| { readonly name: "PlayStation5"; readonly version: PatchVersion | null }
	| { readonly name: "XboxOne" }
	| { readonly name: "Tizen"; readonly version: PatchVersion | null }
	| { readonly name: "WebOS" }
	| { readonly name: "Other" };

export type Engine =
	| { readonly name: "blink"; readonly major: number }
	| { readonly name: "gecko"; readonly major: number }
	| { readonly name: "webkit"; readonly version: MinorVersion | null }
	| { readonly name: "ladybird"; readonly version: PatchVersion | null }
	| { readonly name: "servo"; readonly version: PatchVersion | null }
	| { readonly name: "trident"; readonly major: number }
	| { readonly name: "edgehtml"; readonly major: number }
	| { readonly name: "other" };

export interface Browser {
	readonly name: string;
	readonly version: PatchVersion | null;
}

export interface Classification {
	readonly is_mobile: boolean;
	readonly is_webview: boolean;
	readonly is_bot: boolean;
	readonly reported_platform: ReportedPlatform;
	readonly engine: Engine;
	readonly browser: Browser | null;
}

interface WasmExports {
	readonly memory: WebAssembly.Memory;
	input_ptr(): number;
	parse(len: number): number;
}

const STATIC_BROWSERS = [
	"MSIE",
	"Microsoft Outlook",
	"MSOffice",
	"Facebook",
	"BytedanceWebview",
	"LinkPresentation",
	"Firefox",
	"Chrome",
	"Safari",
	"WKWebView",
] as const;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let exportsRef: WasmExports | undefined;
let inputPtr = 0;
let inputView: Uint8Array | undefined;
let memoryBuffer: ArrayBufferLike | undefined;
let outputView: DataView | undefined;

function refreshViews(exports: WasmExports): void {
	const buf = exports.memory.buffer;
	if (buf !== memoryBuffer || inputView === undefined) {
		memoryBuffer = buf;
		inputView = new Uint8Array(buf, inputPtr, 65_536);
		outputView = new DataView(buf);
	}
}

export async function init(
	wasmSource?: BufferSource | WebAssembly.Module | URL | string,
): Promise<void> {
	let instance: WebAssembly.Instance;
	if (wasmSource instanceof WebAssembly.Module) {
		instance = await WebAssembly.instantiate(wasmSource);
	} else if (
		wasmSource instanceof ArrayBuffer ||
		ArrayBuffer.isView(wasmSource)
	) {
		const result = await WebAssembly.instantiate(wasmSource);
		instance = result.instance;
	} else {
		const url =
			wasmSource === undefined
				? new URL("./wasm_pkg.wasm", import.meta.url)
				: typeof wasmSource === "string"
					? new URL(wasmSource, import.meta.url)
					: wasmSource;
		if (url.protocol === "file:") {
			const fsModule = "node:fs/promises";
			const { readFile } = (await import(/* @vite-ignore */ fsModule)) as {
				readFile(path: URL): Promise<BufferSource>;
			};
			const bytes = await readFile(url);
			const result = await WebAssembly.instantiate(bytes);
			instance = result.instance;
		} else {
			const response = await fetch(url);
			if (!response.ok) {
				throw new Error(
					`Failed to fetch WASM (${response.status} ${response.statusText})`,
				);
			}
			const bytes = await response.arrayBuffer();
			const result = await WebAssembly.instantiate(bytes);
			instance = result.instance;
		}
	}

	const exports = instance.exports as unknown as WasmExports;
	exportsRef = exports;
	inputPtr = exports.input_ptr();
	memoryBuffer = undefined;
	refreshViews(exports);
}

function decodePlatform(
	id: number,
	ver: PatchVersion | null,
): ReportedPlatform {
	switch (id) {
		case 1:
			return { name: "Android", version: ver };
		case 2:
			return { name: "CrOS", version: ver };
		case 3:
			return { name: "iPad", version: ver };
		case 4:
			return { name: "iPhone", version: ver };
		case 5:
			return { name: "Linux" };
		case 6:
			return { name: "Macintosh", version: ver };
		case 7:
			return { name: "Windows", version: ver };
		case 8:
			return { name: "PlayStation4", version: ver };
		case 9:
			return { name: "PlayStation5", version: ver };
		case 10:
			return { name: "XboxOne" };
		case 11:
			return { name: "Tizen", version: ver };
		case 12:
			return { name: "WebOS" };
		default:
			return { name: "Other" };
	}
}

function decodeEngine(
	id: number,
	view: DataView,
	outPtr: number,
	hasVersion: boolean,
): Engine {
	switch (id) {
		case 1:
			return { name: "blink", major: view.getUint16(outPtr + 10, true) };
		case 2:
			return { name: "gecko", major: view.getUint16(outPtr + 10, true) };
		case 3:
			return {
				name: "webkit",
				version: hasVersion
					? [
							view.getUint16(outPtr + 10, true),
							view.getUint16(outPtr + 12, true),
						]
					: null,
			};
		case 4:
			return {
				name: "ladybird",
				version: hasVersion
					? [
							view.getUint16(outPtr + 10, true),
							view.getUint16(outPtr + 12, true),
							view.getUint16(outPtr + 14, true),
						]
					: null,
			};
		case 5:
			return {
				name: "servo",
				version: hasVersion
					? [
							view.getUint16(outPtr + 10, true),
							view.getUint16(outPtr + 12, true),
							view.getUint16(outPtr + 14, true),
						]
					: null,
			};
		case 6:
			return { name: "trident", major: view.getUint16(outPtr + 10, true) };
		case 7:
			return { name: "edgehtml", major: view.getUint16(outPtr + 10, true) };
		default:
			return { name: "other" };
	}
}

export function parse(ua: string): Classification {
	if (exportsRef === undefined) {
		throw new Error("user-agent-classifier-wasm not initialized; call init()");
	}
	refreshViews(exportsRef);
	const inView = inputView;
	const view = outputView;
	if (inView === undefined || view === undefined) {
		throw new Error("WASM memory views unavailable");
	}

	const { written } = encoder.encodeInto(ua, inView);
	const outPtr = exportsRef.parse(written);
	refreshViews(exportsRef);
	const outView = outputView ?? view;

	const flags = outView.getUint8(outPtr);
	const isMobile = (flags & 1) !== 0;
	const isWebview = (flags & 2) !== 0;
	const isBot = (flags & 4) !== 0;
	const hasPlatformVer = (flags & 8) !== 0;
	const hasEngineVer = (flags & 16) !== 0;
	const hasBrowserVer = (flags & 32) !== 0;

	const platformId = outView.getUint8(outPtr + 1);
	const platformVer: PatchVersion | null = hasPlatformVer
		? [
				outView.getUint16(outPtr + 2, true),
				outView.getUint16(outPtr + 4, true),
				outView.getUint16(outPtr + 6, true),
			]
		: null;
	const reportedPlatform = decodePlatform(platformId, platformVer);

	const engineId = outView.getUint8(outPtr + 8);
	const engine = decodeEngine(engineId, outView, outPtr, hasEngineVer);

	const browserKind = outView.getUint8(outPtr + 9);
	let browser: Browser | null = null;
	if (browserKind !== 0) {
		const browserVer: PatchVersion | null = hasBrowserVer
			? [
					outView.getUint16(outPtr + 16, true),
					outView.getUint16(outPtr + 18, true),
					outView.getUint16(outPtr + 20, true),
				]
			: null;
		let name: string;
		if (browserKind === 1) {
			const offset = outView.getUint32(outPtr + 24, true);
			const len = outView.getUint32(outPtr + 28, true);
			name = decoder.decode(inView.subarray(offset, offset + len));
		} else {
			const staticName = STATIC_BROWSERS[browserKind - 2];
			if (staticName === undefined) {
				throw new Error(`Unknown static browser kind: ${browserKind}`);
			}
			name = staticName;
		}
		browser = { name, version: browserVer };
	}

	return {
		is_mobile: isMobile,
		is_webview: isWebview,
		is_bot: isBot,
		reported_platform: reportedPlatform,
		engine,
		browser,
	};
}
