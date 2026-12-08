import { isAsciiDigit, opsFor, type UaOps, type UaSlice } from "./input.mts";

/**
 * A single token produced from a `User-Agent` string.
 */
export type UaToken<T extends UaSlice = string> =
	| {
			readonly kind: "name_sep_number";
			readonly name: T;
			readonly number: T;
	  }
	| { readonly kind: "round_brackets"; readonly content: T }
	| { readonly kind: "square_brackets"; readonly content: T }
	| { readonly kind: "other"; readonly value: T };

export class Tokenizer<T extends UaSlice = string> {
	#rest: T;
	readonly #ops: UaOps<T>;

	constructor(input: T, ops: UaOps<T> = opsFor(input)) {
		this.#rest = input;
		this.#ops = ops;
	}

	next(): UaToken<T> | undefined {
		const ops = this.#ops;
		this.#rest = ops.trimStartWhitespaceOrSemicolon(this.#rest);
		if (ops.length(this.#rest) === 0) {
			return undefined;
		}

		const firstByte = ops.byteAt(this.#rest, 0);
		if (firstByte === 0x28 /* '(' */) {
			const [content, remaining] = splitRoundBrackets(
				ops.slice(this.#rest, 1),
				ops,
			);
			this.#rest = remaining;
			return { kind: "round_brackets", content };
		}

		if (firstByte === 0x5b /* '[' */) {
			const afterOpen = ops.slice(this.#rest, 1);
			const [content, remaining] = ops.splitOnceAscii(
				afterOpen,
				0x5d /* ']' */,
			) ?? [afterOpen, ops.empty];
			if (ops.byteAt(remaining, 0) === 0x2f /* '/' */) {
				const [number, nextRest] = splitWord(ops.slice(remaining, 1), ops);
				if (
					ops.length(content) > 0 &&
					!hasBracketNameForbiddenByte(content, ops) &&
					isAsciiDigit(ops.byteAt(number, 0))
				) {
					this.#rest = nextRest;
					return { kind: "name_sep_number", name: content, number };
				}
			}
			this.#rest = remaining;
			return { kind: "square_brackets", content };
		}

		const [word, rest] = splitWord(this.#rest, ops);

		const slashed = ops.rsplitOnceAscii(word, 0x2f /* '/' */);
		if (slashed !== undefined) {
			const [name, number] = slashed;
			if (
				ops.length(name) > 0 &&
				!ops.containsAscii(name, "://") &&
				isAsciiDigit(ops.byteAt(number, 0))
			) {
				this.#rest = rest;
				return { kind: "name_sep_number", name, number };
			}
		} else {
			const afterWs = ops.trimStartWhitespace(rest);
			const nextByte = ops.byteAt(afterWs, 0);
			if (nextByte !== 0x28 /* '(' */ && nextByte !== 0x5b /* '[' */) {
				const [number, nextRest] = splitWord(afterWs, ops);
				if (
					isAsciiDigit(ops.byteAt(number, 0)) &&
					!ops.containsAscii(number, "/")
				) {
					this.#rest = nextRest;
					return { kind: "name_sep_number", name: word, number };
				}
			}
		}

		this.#rest = rest;
		return { kind: "other", value: word };
	}
}

function hasBracketNameForbiddenByte<T extends UaSlice>(
	content: T,
	ops: UaOps<T>,
): boolean {
	const len = ops.length(content);
	for (let i = 0; i < len; i++) {
		const code = ops.byteAt(content, i);
		if (
			code === 0x3b /* ';' */ ||
			code === 0x2f /* '/' */ ||
			code === 0x20 /* ' ' */
		) {
			return true;
		}
	}
	return false;
}

function splitRoundBrackets<T extends UaSlice>(
	afterOpen: T,
	ops: UaOps<T>,
): [T, T] {
	let depth = 1;
	const len = ops.length(afterOpen);
	for (let i = 0; i < len; i++) {
		const code = ops.byteAt(afterOpen, i);
		if (code === 0x28 /* ( */) {
			depth += 1;
		} else if (code === 0x29 /* ) */) {
			depth -= 1;
			if (depth === 0) {
				return [ops.slice(afterOpen, 0, i), ops.slice(afterOpen, i + 1)];
			}
		}
	}
	return [afterOpen, ops.empty];
}

function splitWord<T extends UaSlice>(s: T, ops: UaOps<T>): [T, T] {
	const len = ops.length(s);
	for (let i = 0; i < len; i++) {
		const code = ops.byteAt(s, i);
		if (
			code === 0x20 /* ' ' */ ||
			code === 0x09 /* '\t' */ ||
			code === 0x3b /* ';' */ ||
			code === 0x28 /* '(' */ ||
			code === 0x5b /* '[' */
		) {
			return [ops.slice(s, 0, i), ops.slice(s, i)];
		}
	}
	return [s, ops.empty];
}
