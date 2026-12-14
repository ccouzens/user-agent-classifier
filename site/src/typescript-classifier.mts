import { initClassifierPage } from "./classifier-page.mts";
import type { ClassifierLibraryMeta } from "./classifier-types.mts";
import type { TsLibraryId } from "./typescript-classifier.worker.mts";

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
});
