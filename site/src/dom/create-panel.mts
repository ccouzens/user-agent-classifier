import { formatYamlFromJson } from "./format-yaml.mts";

export interface PanelBadge {
	readonly text: string;
	readonly className: "badge-true" | "badge-false";
}

export interface PanelOptions {
	readonly title: string;
	readonly badges: readonly PanelBadge[];
	readonly error?: string;
	readonly json?: string;
}

export function createPanel(options: PanelOptions): HTMLElement {
	const section = document.createElement("section");
	section.className = "panel";

	const header = document.createElement("div");
	header.className = "panel-header";

	const heading = document.createElement("h2");
	heading.append(options.title);
	for (const badgeInfo of options.badges) {
		const badge = document.createElement("span");
		badge.className = badgeInfo.className;
		badge.textContent = badgeInfo.text;
		heading.appendChild(badge);
	}
	header.appendChild(heading);
	section.appendChild(header);

	if (options.error !== undefined) {
		const errEl = document.createElement("p");
		errEl.className = "muted-note";
		errEl.textContent = options.error;
		section.appendChild(errEl);
	}

	if (options.json !== undefined) {
		const pre = document.createElement("pre");
		pre.className = "json-output";
		pre.textContent = formatYamlFromJson(options.json);
		section.appendChild(pre);
	}

	return section;
}
