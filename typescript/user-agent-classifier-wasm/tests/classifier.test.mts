import { init, parse } from "../src/index.mts";
import { runWasmTests } from "./shared.mts";

runWasmTests(
	"wasm utf-8",
	new URL("../dist/wasm_pkg.wasm", import.meta.url),
	init,
	parse,
);
