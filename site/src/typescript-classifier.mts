import { initClassifierPage } from "./classifier-page.mts";
import type { ClassifierLibraryMeta } from "./classifier-types.mts";
import { createPanel } from "./dom/create-panel.mts";
import type { TsLibraryId } from "./typescript-classifier.worker.mts";

interface NavigatorUABrandVersion {
	readonly brand: string;
	readonly version: string;
}

interface NavigatorUAData {
	readonly brands: readonly NavigatorUABrandVersion[];
	readonly mobile: boolean;
	readonly platform: string;
	getHighEntropyValues(
		hints: readonly string[],
	): Promise<Record<string, unknown>>;
}

function getUserAgentData(): NavigatorUAData | undefined {
	if ("userAgentData" in navigator) {
		return (
			(navigator as Navigator & { userAgentData?: NavigatorUAData | null })
				.userAgentData ?? undefined
		);
	}
	return undefined;
}

async function loadUserAgentDataPanel(): Promise<readonly HTMLElement[]> {
	const uaData = getUserAgentData();
	if (uaData === undefined) {
		return [];
	}

	let highEntropyData: Record<string, unknown> | null = null;
	let highEntropyError: string | null = null;
	try {
		highEntropyData = await uaData.getHighEntropyValues([
			"architecture",
			"bitness",
			"formFactors",
			"fullVersionList",
			"model",
			"platformVersion",
			"wow64",
		]);
	} catch (err) {
		highEntropyError =
			err instanceof Error ? err.message : "Failed to read high-entropy values";
	}

	const payload: Record<string, unknown> = {
		brands: uaData.brands,
		mobile: uaData.mobile,
		platform: uaData.platform,
		...(highEntropyData ?? {}),
	};

	return [
		createPanel({
			title: "navigator.userAgentData",
			badges: [{ text: "Browser Client Hints", className: "badge-false" }],
			...(highEntropyError !== null
				? { error: `High-entropy values error: ${highEntropyError}` }
				: {}),
			json: JSON.stringify(payload, null, 2),
		}),
	];
}

const LIBRARIES: readonly ClassifierLibraryMeta<TsLibraryId>[] = [
	{
		id: "user-agent-classifier",
		badge: "This library",
		license: "MIT",
	},
	{
		id: "ua-parser-js (v1)",
		license: "MIT",
	},
	{
		id: "ua-parser-js (v2)",
		license: "AGPL-3.0",
	},
	{
		id: "bowser",
		license: "MIT",
	},
	{
		id: "detect-browser",
		license: "MIT",
	},
	{
		id: "woothee",
		license: "Apache-2.0",
	},
	{
		id: "device-detector-js",
		license: "LGPL-3.0",
	},
];

initClassifierPage<TsLibraryId>({
	libraries: LIBRARIES,
	createWorker: () =>
		new Worker(new URL("./typescript-classifier.worker.mts", import.meta.url), {
			type: "module",
		}),
	loadExtraPanels: loadUserAgentDataPanel,
});
