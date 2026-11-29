import type { Plugin } from "vite";
import testCases from "../../parsed_user_agent_test_cases.json" with {
	type: "json",
};

const NAV_ITEMS = [
	{ path: "typescript/classifier/", label: "TypeScript Classifier" },
	{ path: "typescript/benchmarks/", label: "TypeScript Benchmarks" },
	{ path: "rust/classifier/", label: "Rust Classifier" },
	{ path: "rust/benchmarks/", label: "Rust Benchmarks" },
] as const;

function normalizeRoute(ctxPath: string, base: string): string {
	let route = ctxPath;
	if (route.startsWith(base)) {
		route = route.slice(base.length);
	}
	return route.replace(/^\/+/, "").replace(/index\.html$/, "");
}

function renderHeader(currentRoute: string, base: string): string {
	const homeCurrent = currentRoute === "" ? ' aria-current="page"' : "";
	const navLinks = NAV_ITEMS.map(({ path, label }) => {
		const current = currentRoute === path ? ' aria-current="page"' : "";
		return `<a href="${base}${path}"${current}>${label}</a>`;
	}).join("\n\t\t\t");
	return `<header>
			<a href="${base}"${homeCurrent}>user-agent-classifier</a>
			<nav aria-label="Primary">
				${navLinks}
			</nav>
		</header>`;
}

const FOOTER_HTML = `<footer>
			<a
				href="https://www.npmjs.com/package/user-agent-classifier"
				target="_blank"
				rel="noopener noreferrer"
				>npm</a
			>
			<a
				href="https://crates.io/crates/user-agent-classifier"
				target="_blank"
				rel="noopener noreferrer"
				>crates.io</a
			>
			<a
				href="https://github.com/ccouzens/user-agent-classifier"
				target="_blank"
				rel="noopener noreferrer"
				>GitHub</a
			>
		</footer>`;

export function siteLayoutPlugin(base: string): Plugin {
	return {
		name: "site-layout",
		transformIndexHtml(html, ctx) {
			const currentRoute = normalizeRoute(ctx.path, base);
			return html
				.replace(
					"<site-header></site-header>",
					renderHeader(currentRoute, base),
				)
				.replace("<site-footer></site-footer>", FOOTER_HTML)
				.replaceAll("__TEST_CASE_COUNT__", String(testCases.length));
		},
	};
}
