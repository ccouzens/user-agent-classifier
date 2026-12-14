export type PatchVersion = readonly [number, number, number];

const PLATFORM_NAMES = [
	"Android",
	"CrOS",
	"iPad",
	"iPhone",
	"Linux",
	"Macintosh",
	"PlayStation4",
	"PlayStation5",
	"Tizen",
	"WebOS",
	"Windows",
	"XboxOne",
] as const;

export type PlatformName = (typeof PLATFORM_NAMES)[number];

export interface Platform {
	readonly name: PlatformName;
	readonly version: PatchVersion | null;
	/**
	 * `true` when `version` is a frozen or reduced placeholder that browsers no
	 * longer update to reflect the actual OS version (for example `Android 10; K`,
	 * `Mac OS X 10_15_7` / `10.15`, `Windows NT 10.0`, or `CrOS ... 14541.0.0`).
	 */
	readonly is_version_frozen: boolean;
}

const ENGINE_NAMES = [
	"blink",
	"edgehtml",
	"gecko",
	"ladybird",
	"servo",
	"trident",
	"webkit",
] as const;

export type EngineName = (typeof ENGINE_NAMES)[number];

export interface Engine {
	readonly name: EngineName;
	readonly version: PatchVersion | null;
}

export interface Browser {
	readonly name: string;
	readonly version: PatchVersion | null;
}

export interface Classification {
	/**
	 * `true` when a `Mobile` token is present in the `User-Agent` (platform
	 * tokens alone such as `Android` on tablets or `iPad` do not set `is_mobile`).
	 */
	readonly is_mobile: boolean;
	/**
	 * `true` when `!is_bot` and the `User-Agent` indicates an embedded WebView,
	 * in-app browser, or `WKWebView`-based browser (including non-Safari iOS
	 * browsers such as `CriOS`, `FxiOS`, and `EdgiOS`, which run on `WKWebView`
	 * and inject custom JavaScript).
	 */
	readonly is_webview: boolean;
	readonly is_bot: boolean;
	readonly platform: Platform | null;
	readonly engine: Engine | null;
	readonly browser: Browser | null;
}

interface WasmExports {
	readonly memory: WebAssembly.Memory;
	input_ptr(): number;
	parse(len: number): number;
}

const STATIC_BROWSERS = [
	"BytedanceWebview",
	"Facebook",
	"LinkPresentation",
	"MSIE",
	"WKWebView",
] as const;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function decodeVersion(view: DataView, offset: number): PatchVersion {
	return [
		view.getUint16(offset, true),
		view.getUint16(offset + 2, true),
		view.getUint16(offset + 4, true),
	];
}

function decodeNamedVersion<T extends string>(
	names: readonly T[],
	id: number,
	view: DataView,
	verOffset: number,
	hasVersion: boolean,
): { name: T; version: PatchVersion | null } | null {
	if (id === 0) {
		return null;
	}
	const name = names[id - 1];
	if (name === undefined) {
		throw new Error(`Unknown ID: ${id}`);
	}
	return {
		name,
		version: hasVersion ? decodeVersion(view, verOffset) : null,
	};
}

export async function init(
	wasmSource?:
		| WebAssembly.Module
		| BufferSource
		| Response
		| PromiseLike<Response>,
): Promise<(ua: string) => Classification> {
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
		const response =
			wasmSource ??
			fetch(new URL("./wasm_pkg.wasm", import.meta.url)).then((res) => {
				if (!res.ok) {
					throw new Error(
						`Failed to fetch WASM (${res.status} ${res.statusText})`,
					);
				}
				return res;
			});
		const result = await WebAssembly.instantiateStreaming(response);
		instance = result.instance;
	}

	const exports = instance.exports as unknown as WasmExports;
	const buf = exports.memory.buffer;
	// Must match `MAX_INPUT_LEN` in `src/lib.rs` (remaining space in a single 64 KiB WASM page).
	const MAX_INPUT_LEN = 64_998;
	const inView = new Uint8Array(buf, exports.input_ptr(), MAX_INPUT_LEN);
	const outView = new DataView(buf);

	return function parse(ua: string): Classification {
		const { written } = encoder.encodeInto(ua, inView);
		const outPtr = exports.parse(written);

		const flags = outView.getUint8(outPtr);
		const isMobile = (flags & 1) !== 0;
		const isWebview = (flags & 2) !== 0;
		const isBot = (flags & 4) !== 0;
		const hasPlatformVer = (flags & 8) !== 0;
		const hasEngineVer = (flags & 16) !== 0;
		const hasBrowserVer = (flags & 32) !== 0;
		const isPlatformVersionFrozen = (flags & 64) !== 0;

		const decodedPlatform = decodeNamedVersion(
			PLATFORM_NAMES,
			outView.getUint8(outPtr + 1),
			outView,
			outPtr + 2,
			hasPlatformVer,
		);
		const platform: Platform | null =
			decodedPlatform === null
				? null
				: {
						...decodedPlatform,
						is_version_frozen: isPlatformVersionFrozen,
					};
		const engine = decodeNamedVersion(
			ENGINE_NAMES,
			outView.getUint8(outPtr + 8),
			outView,
			outPtr + 10,
			hasEngineVer,
		);

		const browserKind = outView.getUint8(outPtr + 9);
		let browser: Browser | null = null;
		if (browserKind !== 0) {
			const browserVer = hasBrowserVer
				? decodeVersion(outView, outPtr + 16)
				: null;
			let name: string;
			if (browserKind === 1) {
				const offset = outView.getUint16(outPtr + 22, true);
				const len = outView.getUint16(outPtr + 24, true);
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
			platform,
			engine,
			browser,
		};
	};
}
