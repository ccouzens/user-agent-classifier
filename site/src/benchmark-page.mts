import { DEFAULT_CORPUS_TEXT } from "virtual:sorted-user-agents";
import {
	type BenchmarkResult,
	type BenchmarkState,
	renderBenchmarkTable,
} from "./dom/render-benchmark-table.mts";
import { getElement } from "./dom.mts";

export type BenchmarkWorkerMessage<TId extends string> =
	| { readonly type: "library-start"; readonly id: TId }
	| {
			readonly type: "library-done";
			readonly result: BenchmarkResult & { readonly id: TId };
	  }
	| {
			readonly type: "library-error";
			readonly id: TId;
			readonly message: string;
	  }
	| { readonly type: "done" }
	| { readonly type: "error"; readonly message: string };

export interface BenchmarkPageOptions<TId extends string, TRequest> {
	readonly libraryIds: readonly TId[];
	readonly baselineId: TId;
	readonly createWorker: () => Worker;
	readonly prepareRequest: (
		corpus: readonly string[],
	) => Promise<TRequest> | TRequest;
}

export function initBenchmarkPage<TId extends string, TRequest>(
	options: BenchmarkPageOptions<TId, TRequest>,
): void {
	const { libraryIds, baselineId, createWorker, prepareRequest } = options;

	const corpusInput = getElement("corpus-input", HTMLTextAreaElement);
	const corpusCount = getElement("corpus-count", HTMLElement);
	const corpusPreset = getElement("corpus-preset", HTMLSelectElement);
	const btnRun = getElement("btn-run", HTMLButtonElement);
	const resultsBody = getElement("results-body", HTMLElement);

	const states = new Map<TId, BenchmarkState>();
	for (const id of libraryIds) {
		states.set(id, { status: "idle" });
	}

	let activeWorker: Worker | null = null;

	function parseCorpusLines(): string[] {
		return corpusInput.value
			.split(/\r?\n/)
			.map((line) => line.trim())
			.filter((line) => line.length > 0);
	}

	function updateCorpusCount(): void {
		const count = parseCorpusLines().length;
		corpusCount.textContent = String(count);
		btnRun.disabled = count === 0 || activeWorker !== null;
		if (corpusInput.value === DEFAULT_CORPUS_TEXT) {
			corpusPreset.value = "default";
		} else if (corpusInput.value === navigator.userAgent) {
			corpusPreset.value = "my-ua";
		} else {
			corpusPreset.value = "";
		}
	}

	function renderTable(): void {
		renderBenchmarkTable(resultsBody, libraryIds, states, baselineId);
	}

	function setRunning(running: boolean): void {
		btnRun.textContent = running ? "Running…" : "Run Benchmarks";
		corpusPreset.disabled = running;
		corpusInput.disabled = running;
		updateCorpusCount();
	}

	function setAllError(message: string): void {
		for (const id of libraryIds) {
			states.set(id, { status: "error", message });
		}
		renderTable();
	}

	async function startBenchmarks(): Promise<void> {
		const corpus = parseCorpusLines();
		if (corpus.length === 0 || activeWorker !== null) {
			return;
		}

		for (const id of libraryIds) {
			states.set(id, { status: "idle" });
		}
		renderTable();
		setRunning(true);

		let request: TRequest;
		try {
			request = await prepareRequest(corpus);
		} catch (err) {
			setAllError(err instanceof Error ? err.message : "Failed to prepare run");
			setRunning(false);
			return;
		}

		const worker = createWorker();
		activeWorker = worker;

		const finish = (): void => {
			worker.terminate();
			if (activeWorker === worker) {
				activeWorker = null;
				setRunning(false);
			}
		};

		worker.addEventListener(
			"message",
			(event: MessageEvent<BenchmarkWorkerMessage<TId>>) => {
				const msg = event.data;
				switch (msg.type) {
					case "library-start":
						states.set(msg.id, { status: "running" });
						renderTable();
						break;
					case "library-done":
						states.set(msg.result.id, { status: "done", result: msg.result });
						renderTable();
						break;
					case "library-error":
						states.set(msg.id, { status: "error", message: msg.message });
						renderTable();
						break;
					case "error":
						setAllError(msg.message);
						finish();
						break;
					case "done":
						finish();
						break;
				}
			},
		);

		worker.addEventListener("error", (err) => {
			const message = err.message || "Worker error";
			for (const id of libraryIds) {
				const status = states.get(id)?.status;
				if (status === "running" || status === "idle") {
					states.set(id, { status: "error", message });
				}
			}
			renderTable();
			finish();
		});

		worker.postMessage(request);
	}

	corpusInput.value = DEFAULT_CORPUS_TEXT;
	updateCorpusCount();
	renderTable();

	corpusInput.addEventListener("input", updateCorpusCount);

	corpusPreset.addEventListener("change", () => {
		if (corpusPreset.value === "default") {
			corpusInput.value = DEFAULT_CORPUS_TEXT;
			updateCorpusCount();
		} else if (corpusPreset.value === "my-ua") {
			corpusInput.value = navigator.userAgent;
			updateCorpusCount();
		}
	});

	btnRun.addEventListener("click", () => {
		void startBenchmarks();
	});
}
