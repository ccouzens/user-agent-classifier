import { createPanel, type PanelBadge } from "./dom/create-panel.mts";
import { getElement } from "./dom.mts";
import { RUST_LIBRARIES, RustWasmClient } from "./rust-wasm.mts";

const uaInput = getElement("ua-input", HTMLTextAreaElement);
const presetSelect = getElement("ua-preset", HTMLSelectElement);
const myUaOption = getElement("my-ua-option", HTMLOptionElement);
const resultsContainer = getElement("comparison-results", HTMLElement);

let wasmClient: RustWasmClient | null = null;
let wasmError: string | null = null;
let regexesError: string | null = null;

try {
	wasmClient = await RustWasmClient.load();
	try {
		await wasmClient.ensureRegexes();
	} catch (err) {
		regexesError = err instanceof Error ? err.message : "Unknown error";
	}
} catch (err) {
	wasmError = err instanceof Error ? err.message : "Unknown error";
}

function render(): void {
	const ua = uaInput.value;
	const hasMatchingPreset =
		ua !== "" &&
		Array.from(presetSelect.options).some((opt) => opt.value === ua);
	presetSelect.value = hasMatchingPreset ? ua : "";

	const panels: HTMLElement[] = [];

	for (const lib of RUST_LIBRARIES) {
		const badges: PanelBadge[] = [
			{ text: lib.license, className: "badge-false" },
			...("badge" in lib
				? [{ text: lib.badge, className: "badge-true" as const }]
				: []),
		];

		if (wasmClient === null) {
			panels.push(
				createPanel({
					title: lib.id,
					badges,
					error: `Error loading WASM: ${wasmError ?? "Unknown error"}`,
				}),
			);
		} else if (lib.needsRegexes && regexesError !== null) {
			panels.push(
				createPanel({
					title: lib.id,
					badges,
					error: `Error loading regexes.yaml: ${regexesError}`,
				}),
			);
		} else {
			panels.push(
				createPanel({
					title: lib.id,
					badges,
					json: wasmClient.classify(lib.libId, ua),
				}),
			);
		}
	}

	resultsContainer.replaceChildren(...panels);
}

myUaOption.value = navigator.userAgent;
uaInput.value = navigator.userAgent;
render();

uaInput.addEventListener("input", render);
presetSelect.addEventListener("change", () => {
	if (presetSelect.value !== "") {
		uaInput.value = presetSelect.value;
		render();
	}
});
