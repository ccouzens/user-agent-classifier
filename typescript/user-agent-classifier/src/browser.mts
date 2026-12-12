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
	candidate: BrowserCandidate,
): BrowserCandidate {
	if (current === undefined || candidate.precedence >= current.precedence) {
		return candidate;
	}
	return current;
}

export function setBrowserCandidateIfHigher(
	current: BrowserCandidate | undefined,
	candidate: BrowserCandidate,
): BrowserCandidate {
	if (current === undefined || candidate.precedence > current.precedence) {
		return candidate;
	}
	return current;
}
