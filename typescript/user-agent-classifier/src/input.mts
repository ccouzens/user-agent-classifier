export type UaSlice = string | Uint8Array;

export interface UaOps<T extends UaSlice> {
	readonly empty: T;
	fromAsciiLiteral(s: string): T;
	length(s: T): number;
	byteAt(s: T, index: number): number | undefined;
	slice(s: T, start: number, end?: number): T;
	equalsAscii(s: T, ascii: string): boolean;
	startsWithAscii(s: T, ascii: string): boolean;
	endsWithAscii(s: T, ascii: string): boolean;
	containsAscii(s: T, ascii: string): boolean;
	stripAsciiPrefix(s: T, prefix: string): T | undefined;
	splitOnceAscii(s: T, sep: number): [T, T] | undefined;
	rsplitOnceAscii(s: T, sep: number): [T, T] | undefined;
	splitAscii(s: T, sep: number): T[];
	trimWhitespace(s: T): T;
	trimStartWhitespace(s: T): T;
	trimStartWhitespaceOrSemicolon(s: T): T;
	containsWhitespace(s: T): boolean;
	splitWhitespace(s: T): T[];
	firstWhitespaceWord(s: T): T | undefined;
	lastWhitespaceWord(s: T): T | undefined;
}

function isWhitespaceCode(code: number): boolean {
	return (
		code === 0x20 /* ' ' */ ||
		code === 0x09 /* '\t' */ ||
		code === 0x0a /* '\n' */ ||
		code === 0x0d /* '\r' */ ||
		code === 0x0b /* '\v' */ ||
		code === 0x0c /* '\f' */
	);
}

const STR_OPS: UaOps<string> = {
	empty: "",
	fromAsciiLiteral: (s) => s,
	length: (s) => s.length,
	byteAt: (s, i) => (i < s.length ? s.charCodeAt(i) : undefined),
	slice: (s, start, end) => s.slice(start, end),
	equalsAscii: (s, ascii) => s === ascii,
	startsWithAscii: (s, ascii) => s.startsWith(ascii),
	endsWithAscii: (s, ascii) => s.endsWith(ascii),
	containsAscii: (s, ascii) => s.includes(ascii),
	stripAsciiPrefix: (s, prefix) =>
		s.startsWith(prefix) ? s.slice(prefix.length) : undefined,
	splitOnceAscii: (s, sep) => {
		const idx = s.indexOf(String.fromCharCode(sep));
		return idx === -1 ? undefined : [s.slice(0, idx), s.slice(idx + 1)];
	},
	rsplitOnceAscii: (s, sep) => {
		const idx = s.lastIndexOf(String.fromCharCode(sep));
		return idx === -1 ? undefined : [s.slice(0, idx), s.slice(idx + 1)];
	},
	splitAscii: (s, sep) => s.split(String.fromCharCode(sep)),
	trimWhitespace: (s) => s.trim(),
	trimStartWhitespace: (s) => {
		let i = 0;
		while (i < s.length && isWhitespaceCode(s.charCodeAt(i))) {
			i += 1;
		}
		return i === 0 ? s : s.slice(i);
	},
	trimStartWhitespaceOrSemicolon: (s) => {
		let i = 0;
		while (i < s.length) {
			const code = s.charCodeAt(i);
			if (code === 0x3b /* ';' */ || isWhitespaceCode(code)) {
				i += 1;
			} else {
				break;
			}
		}
		return i === 0 ? s : s.slice(i);
	},
	containsWhitespace: (s) => {
		for (let i = 0; i < s.length; i++) {
			if (isWhitespaceCode(s.charCodeAt(i))) {
				return true;
			}
		}
		return false;
	},
	splitWhitespace: (s) => {
		const words: string[] = [];
		let start = -1;
		for (let i = 0; i < s.length; i++) {
			if (isWhitespaceCode(s.charCodeAt(i))) {
				if (start !== -1) {
					words.push(s.slice(start, i));
					start = -1;
				}
			} else if (start === -1) {
				start = i;
			}
		}
		if (start !== -1) {
			words.push(s.slice(start));
		}
		return words;
	},
	firstWhitespaceWord: (s) => {
		let start = -1;
		for (let i = 0; i < s.length; i++) {
			if (isWhitespaceCode(s.charCodeAt(i))) {
				if (start !== -1) {
					return s.slice(start, i);
				}
			} else if (start === -1) {
				start = i;
			}
		}
		return start === -1 ? undefined : s.slice(start);
	},
	lastWhitespaceWord: (s) => {
		let end = -1;
		for (let i = s.length - 1; i >= 0; i--) {
			if (isWhitespaceCode(s.charCodeAt(i))) {
				if (end !== -1) {
					return s.slice(i + 1, end);
				}
			} else if (end === -1) {
				end = i + 1;
			}
		}
		return end === -1 ? undefined : s.slice(0, end);
	},
};

function encodeAscii(s: string): Uint8Array {
	const bytes = new Uint8Array(s.length);
	for (let i = 0; i < s.length; i++) {
		bytes[i] = s.charCodeAt(i);
	}
	return bytes;
}

const ASCII_CACHE = new Map<string, Uint8Array>();

function cachedAscii(s: string): Uint8Array {
	let bytes = ASCII_CACHE.get(s);
	if (bytes === undefined) {
		bytes = encodeAscii(s);
		ASCII_CACHE.set(s, bytes);
	}
	return bytes;
}

const EMPTY_BYTES = new Uint8Array(0);

const BYTES_OPS: UaOps<Uint8Array> = {
	empty: EMPTY_BYTES,
	fromAsciiLiteral: (s) => cachedAscii(s),
	length: (s) => s.length,
	byteAt: (s, i) => s[i],
	slice: (s, start, end) => s.subarray(start, end),
	equalsAscii: (s, ascii) => {
		if (s.length !== ascii.length) {
			return false;
		}
		for (let i = 0; i < s.length; i++) {
			if (s[i] !== ascii.charCodeAt(i)) {
				return false;
			}
		}
		return true;
	},
	startsWithAscii: (s, ascii) => {
		if (s.length < ascii.length) {
			return false;
		}
		for (let i = 0; i < ascii.length; i++) {
			if (s[i] !== ascii.charCodeAt(i)) {
				return false;
			}
		}
		return true;
	},
	endsWithAscii: (s, ascii) => {
		if (s.length < ascii.length) {
			return false;
		}
		const offset = s.length - ascii.length;
		for (let i = 0; i < ascii.length; i++) {
			if (s[offset + i] !== ascii.charCodeAt(i)) {
				return false;
			}
		}
		return true;
	},
	containsAscii: (s, ascii) => {
		if (ascii.length === 0) {
			return true;
		}
		if (s.length < ascii.length) {
			return false;
		}
		const first = ascii.charCodeAt(0);
		const limit = s.length - ascii.length;
		outer: for (let i = 0; i <= limit; i++) {
			if (s[i] !== first) {
				continue;
			}
			for (let j = 1; j < ascii.length; j++) {
				if (s[i + j] !== ascii.charCodeAt(j)) {
					continue outer;
				}
			}
			return true;
		}
		return false;
	},
	stripAsciiPrefix: (s, prefix) => {
		if (!BYTES_OPS.startsWithAscii(s, prefix)) {
			return undefined;
		}
		return s.subarray(prefix.length);
	},
	splitOnceAscii: (s, sep) => {
		const idx = s.indexOf(sep);
		return idx === -1
			? undefined
			: [s.subarray(0, idx), s.subarray(idx + 1)];
	},
	rsplitOnceAscii: (s, sep) => {
		const idx = s.lastIndexOf(sep);
		return idx === -1
			? undefined
			: [s.subarray(0, idx), s.subarray(idx + 1)];
	},
	splitAscii: (s, sep) => {
		const parts: Uint8Array[] = [];
		let start = 0;
		for (let i = 0; i < s.length; i++) {
			if (s[i] === sep) {
				parts.push(s.subarray(start, i));
				start = i + 1;
			}
		}
		parts.push(s.subarray(start));
		return parts;
	},
	trimWhitespace: (s) => {
		let start = 0;
		while (start < s.length && isWhitespaceCode(s[start] ?? -1)) {
			start += 1;
		}
		let end = s.length;
		while (end > start && isWhitespaceCode(s[end - 1] ?? -1)) {
			end -= 1;
		}
		return start === 0 && end === s.length ? s : s.subarray(start, end);
	},
	trimStartWhitespace: (s) => {
		let i = 0;
		while (i < s.length && isWhitespaceCode(s[i] ?? -1)) {
			i += 1;
		}
		return i === 0 ? s : s.subarray(i);
	},
	trimStartWhitespaceOrSemicolon: (s) => {
		let i = 0;
		while (i < s.length) {
			const code = s[i] ?? -1;
			if (code === 0x3b /* ';' */ || isWhitespaceCode(code)) {
				i += 1;
			} else {
				break;
			}
		}
		return i === 0 ? s : s.subarray(i);
	},
	containsWhitespace: (s) => {
		for (let i = 0; i < s.length; i++) {
			if (isWhitespaceCode(s[i] ?? -1)) {
				return true;
			}
		}
		return false;
	},
	splitWhitespace: (s) => {
		const words: Uint8Array[] = [];
		let start = -1;
		for (let i = 0; i < s.length; i++) {
			if (isWhitespaceCode(s[i] ?? -1)) {
				if (start !== -1) {
					words.push(s.subarray(start, i));
					start = -1;
				}
			} else if (start === -1) {
				start = i;
			}
		}
		if (start !== -1) {
			words.push(s.subarray(start));
		}
		return words;
	},
	firstWhitespaceWord: (s) => {
		let start = -1;
		for (let i = 0; i < s.length; i++) {
			if (isWhitespaceCode(s[i] ?? -1)) {
				if (start !== -1) {
					return s.subarray(start, i);
				}
			} else if (start === -1) {
				start = i;
			}
		}
		return start === -1 ? undefined : s.subarray(start);
	},
	lastWhitespaceWord: (s) => {
		let end = -1;
		for (let i = s.length - 1; i >= 0; i--) {
			if (isWhitespaceCode(s[i] ?? -1)) {
				if (end !== -1) {
					return s.subarray(i + 1, end);
				}
			} else if (end === -1) {
				end = i + 1;
			}
		}
		return end === -1 ? undefined : s.subarray(0, end);
	},
};

export function opsFor<T extends UaSlice>(input: T): UaOps<T> {
	return (
		typeof input === "string" ? STR_OPS : BYTES_OPS
	) as unknown as UaOps<T>;
}

export function isAsciiDigit(code: number | undefined): boolean {
	return code !== undefined && code >= 0x30 /* '0' */ && code <= 0x39 /* '9' */;
}
