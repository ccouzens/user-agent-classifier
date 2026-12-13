import { initBenchmarkPage } from "./benchmark-page.mts";
import type {
	LibraryId,
	WorkerRequest,
} from "./typescript-benchmark.worker.mts";

const LIBRARIES: readonly LibraryId[] = [
	"user-agent-classifier",
	"user-agent-classifier-wasm",
	"ua-parser-js (v1)",
	"ua-parser-js (v2)",
	"bowser",
	"detect-browser",
	"woothee",
	"device-detector-js",
];

initBenchmarkPage<LibraryId, WorkerRequest>({
	libraryIds: LIBRARIES,
	baselineId: "user-agent-classifier",
	createWorker: () =>
		new Worker(new URL("./typescript-benchmark.worker.mts", import.meta.url), {
			type: "module",
		}),
	prepareRequest: (corpus) => ({ type: "run", corpus }),
});
