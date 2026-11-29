export interface BenchmarkResult {
	readonly batchesPerSec: number;
	readonly uasPerSec: number;
	readonly meanBatchMs: number;
}

export type BenchmarkState =
	| { readonly status: "idle" }
	| { readonly status: "running" }
	| { readonly status: "done"; readonly result: BenchmarkResult }
	| { readonly status: "error"; readonly message: string };

function formatNumber(value: number): string {
	return Math.round(value).toLocaleString();
}

function formatMs(ms: number): string {
	if (ms < 0.01) {
		return `${(ms * 1000).toFixed(2)} µs`;
	}
	if (ms < 1) {
		return `${ms.toFixed(3)} ms`;
	}
	return `${ms.toFixed(2)} ms`;
}

export function renderBenchmarkTable<TId extends string>(
	resultsBody: HTMLElement,
	libraryIds: readonly TId[],
	states: ReadonlyMap<TId, BenchmarkState>,
	baselineId: TId,
): void {
	let maxBatchesPerSec = 0;
	const baselineState = states.get(baselineId);
	const baselineBatchesPerSec =
		baselineState?.status === "done"
			? baselineState.result.batchesPerSec
			: null;

	for (const state of states.values()) {
		if (state.status === "done") {
			maxBatchesPerSec = Math.max(maxBatchesPerSec, state.result.batchesPerSec);
		}
	}

	const rows: HTMLTableRowElement[] = [];

	for (const id of libraryIds) {
		const state = states.get(id) ?? { status: "idle" };
		const tr = document.createElement("tr");

		const nameTd = document.createElement("td");
		nameTd.textContent = id;

		const statusTd = document.createElement("td");
		const uasTd = document.createElement("td");
		const meanTd = document.createElement("td");
		const relTd = document.createElement("td");
		const barTd = document.createElement("td");

		if (state.status === "done") {
			const { result } = state;
			statusTd.textContent = "Done";
			uasTd.textContent = formatNumber(result.uasPerSec);
			meanTd.textContent = formatMs(result.meanBatchMs);

			if (baselineBatchesPerSec !== null && baselineBatchesPerSec > 0) {
				if (id === baselineId) {
					relTd.textContent = "1.0x";
				} else {
					const ratio = baselineBatchesPerSec / result.batchesPerSec;
					relTd.textContent =
						ratio >= 1
							? `${ratio.toFixed(1)}x slower`
							: `${(1 / ratio).toFixed(1)}x faster`;
				}
			} else {
				relTd.textContent = "—";
			}

			const track = document.createElement("div");
			track.className = "bar-track";
			const fill = document.createElement("div");
			fill.className = "bar-fill";
			const pct =
				maxBatchesPerSec > 0
					? (result.batchesPerSec / maxBatchesPerSec) * 100
					: 0;
			fill.style.width = `${Math.max(pct, 1).toFixed(1)}%`;
			track.appendChild(fill);
			barTd.appendChild(track);
		} else {
			uasTd.textContent = "—";
			meanTd.textContent = "—";
			relTd.textContent = "—";
			if (state.status === "idle") {
				statusTd.textContent = "Pending";
			} else if (state.status === "running") {
				statusTd.textContent = "Running…";
			} else {
				statusTd.textContent = `Error: ${state.message}`;
			}
		}

		tr.append(nameTd, statusTd, uasTd, meanTd, relTd, barTd);
		rows.push(tr);
	}

	resultsBody.replaceChildren(...rows);
}
