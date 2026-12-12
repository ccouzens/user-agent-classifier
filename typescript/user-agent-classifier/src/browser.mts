import type { PatchVersion } from "./engine.mts";

/**
 * Browser name and version parsed from a `User-Agent` string.
 */
export interface Browser {
	readonly name: string;
	readonly version: PatchVersion | null;
}

export const BrowserPrecedence = {
	Fallback: 0,
	Specific: 1,
	Bot: 2,
} as const;

export type BrowserPrecedence =
	(typeof BrowserPrecedence)[keyof typeof BrowserPrecedence];

export interface BrowserCandidate {
	readonly browser: Browser;
	readonly precedence: BrowserPrecedence;
}

export function setBrowserCandidate(
	current: BrowserCandidate | undefined,
	browser: Browser,
	precedence: BrowserPrecedence,
): BrowserCandidate {
	if (current === undefined || precedence >= current.precedence) {
		return { browser, precedence };
	}
	return current;
}

export function setBrowserCandidateIfHigher(
	current: BrowserCandidate | undefined,
	browser: Browser,
	precedence: BrowserPrecedence,
): BrowserCandidate {
	if (current === undefined || precedence > current.precedence) {
		return { browser, precedence };
	}
	return current;
}

export function parsePrefixedBrowser(
	input: string,
	prefixes: readonly string[],
	parseVersion: (raw: string) => PatchVersion | undefined,
): Browser | undefined {
	for (const prefix of prefixes) {
		if (input.startsWith(`${prefix} `)) {
			return {
				name: prefix,
				version: parseVersion(input.slice(prefix.length + 1)) ?? null,
			};
		}
	}
	return undefined;
}
