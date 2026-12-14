import type {
	ClassifierLibraryMeta,
	ClassifierWorkerMessage,
} from "./classifier-types.mts";
import { createPanel, type PanelBadge } from "./dom/create-panel.mts";
import { getElement } from "./dom.mts";

export type ClassifierLibraryState =
	| { readonly status: "loading" }
	| { readonly status: "done"; readonly data: unknown }
	| { readonly status: "error"; readonly message: string };

export interface ClassifierPageOptions<TId extends string> {
	readonly libraries: readonly ClassifierLibraryMeta<TId>[];
	readonly createWorker: () => Worker;
	readonly loadExtraPanels?: () => Promise<readonly HTMLElement[]>;
}

export function initClassifierPage<TId extends string>(
	options: ClassifierPageOptions<TId>,
): void {
	const { libraries, createWorker, loadExtraPanels } = options;

	const uaInput = getElement("ua-input", HTMLTextAreaElement);
	const presetSelect = getElement("ua-preset", HTMLSelectElement);
	const myUaOption = getElement("my-ua-option", HTMLOptionElement);
	const resultsContainer = getElement("comparison-results", HTMLElement);

	const states = new Map<TId, ClassifierLibraryState>();
	for (const lib of libraries) {
		states.set(lib.id, { status: "loading" });
	}

	let extraPanels: readonly HTMLElement[] = [];
	let latestRequestId = 0;

	const worker = createWorker();

	function render(): void {
		const ua = uaInput.value;
		const hasMatchingPreset =
			ua !== "" &&
			Array.from(presetSelect.options).some((opt) => opt.value === ua);
		presetSelect.value = hasMatchingPreset ? ua : "";

		const panels: HTMLElement[] = [];

		if (ua === navigator.userAgent) {
			panels.push(...extraPanels);
		}

		for (const lib of libraries) {
			const badges: PanelBadge[] = [
				{ text: lib.license, className: "badge-false" },
				...(lib.badge !== undefined
					? [{ text: lib.badge, className: "badge-true" as const }]
					: []),
			];

			const state = states.get(lib.id) ?? { status: "loading" };
			if (state.status === "loading") {
				panels.push(
					createPanel({
						title: lib.id,
						badges,
						error: "Loading…",
					}),
				);
			} else if (state.status === "error") {
				panels.push(
					createPanel({
						title: lib.id,
						badges,
						error: state.message,
					}),
				);
			} else {
				panels.push(
					createPanel({
						title: lib.id,
						badges,
						data: state.data,
					}),
				);
			}
		}

		resultsContainer.replaceChildren(...panels);
	}

	function requestClassify(): void {
		latestRequestId += 1;
		worker.postMessage({
			type: "classify",
			requestId: latestRequestId,
			ua: uaInput.value,
		});
	}

	worker.addEventListener(
		"message",
		(event: MessageEvent<ClassifierWorkerMessage<TId>>) => {
			const msg = event.data;
			if (msg.requestId !== latestRequestId) {
				return;
			}
			if (msg.type === "library-result") {
				states.set(msg.id, { status: "done", data: msg.data });
			} else {
				states.set(msg.id, { status: "error", message: msg.message });
			}
			render();
		},
	);

	worker.addEventListener("error", (err) => {
		const message = err.message || "Worker error";
		for (const lib of libraries) {
			if (states.get(lib.id)?.status === "loading") {
				states.set(lib.id, { status: "error", message });
			}
		}
		render();
	});

	myUaOption.value = navigator.userAgent;
	uaInput.value = navigator.userAgent;
	render();
	requestClassify();

	if (loadExtraPanels !== undefined) {
		void loadExtraPanels().then((panels) => {
			extraPanels = panels;
			render();
		});
	}

	uaInput.addEventListener("input", () => {
		render();
		requestClassify();
	});

	presetSelect.addEventListener("change", () => {
		if (presetSelect.value !== "") {
			uaInput.value = presetSelect.value;
			render();
			requestClassify();
		}
	});
}
