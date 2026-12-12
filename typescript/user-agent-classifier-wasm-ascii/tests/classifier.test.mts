import { init, parse } from "../src/index.mts";
import { runWasmTests } from "./shared.mts";

runWasmTests(
	"wasm ascii/bytes",
	new URL("../dist/wasm_pkg.wasm", import.meta.url),
	init,
	parse,
);
