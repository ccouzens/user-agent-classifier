import { defineConfig } from "vite";
import { presetOptionsPlugin } from "./vite-plugins/preset-options.mts";
import { siteLayoutPlugin } from "./vite-plugins/site-layout.mts";
import { sortedUserAgentsPlugin } from "./vite-plugins/sorted-user-agents.mts";

const BASE = "/user-agent-classifier/";
const CDN_EXTERNAL = [/^https:\/\/cdn\.jsdelivr\.net\//];

export default defineConfig({
	base: BASE,
	plugins: [
		sortedUserAgentsPlugin(),
		presetOptionsPlugin(),
		siteLayoutPlugin(BASE),
	],
	input: {
		main: "index.html",
		tsClassifier: "typescript/classifier/index.html",
		tsBenchmarks: "typescript/benchmarks/index.html",
		rustClassifier: "rust/classifier/index.html",
		rustBenchmarks: "rust/benchmarks/index.html",
	},
	build: {
		modulePreload: {
			polyfill: false,
		},
		rolldownOptions: {
			external: CDN_EXTERNAL,
		},
	},
	server: {
		allowedHosts: ["localhost", ".trycloudflare.com"],
	},
	preview: {
		allowedHosts: ["localhost", ".trycloudflare.com"],
	},
	worker: {
		format: "es",
		rolldownOptions: {
			external: CDN_EXTERNAL,
		},
	},
});
