import type { LibraryId, WorkerRequest } from "./benchmark.worker.mts";
import { initBenchmarkPage } from "./benchmark-page.mts";

const LIBRARIES: readonly LibraryId[] = [
	"user-agent-classifier",
	"ua-parser-js (v1)",
	"ua-parser-js (v2)",
	"bowser",
	"device-detector-js",
];

initBenchmarkPage<LibraryId, WorkerRequest>({
	libraryIds: LIBRARIES,
	baselineId: "user-agent-classifier",
	createWorker: () =>
		new Worker(new URL("./benchmark.worker.mts", import.meta.url), {
			type: "module",
		}),
	prepareRequest: (corpus) => ({ type: "run", corpus }),
});
