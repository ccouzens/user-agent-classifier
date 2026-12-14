const YAML_SPECIAL_SCALAR =
	/^(?:true|false|null|~|yes|no|on|off|[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|0[xXoObB][0-9a-fA-F_]+|[+-]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/;

const YAML_LEADING_INDICATOR = /^[-?:,[\]{}#&*!|>'"%@`]/;

function isPrimitive(
	value: unknown,
): value is null | boolean | number | string {
	return (
		value === null ||
		typeof value === "boolean" ||
		typeof value === "number" ||
		typeof value === "string"
	);
}

function hasControlChar(s: string): boolean {
	for (let i = 0; i < s.length; i += 1) {
		const code = s.charCodeAt(i);
		if (code < 0x20 || code === 0x7f) {
			return true;
		}
	}
	return false;
}

function formatScalar(value: null | boolean | number | string): string {
	if (value === null) {
		return "null";
	}
	if (typeof value === "boolean" || typeof value === "number") {
		return String(value);
	}
	if (
		value === "" ||
		value.trim() !== value ||
		YAML_SPECIAL_SCALAR.test(value) ||
		YAML_LEADING_INDICATOR.test(value) ||
		hasControlChar(value) ||
		value.includes(": ") ||
		value.endsWith(":") ||
		value.includes(" #")
	) {
		return JSON.stringify(value);
	}
	return value;
}

function formatKey(key: string): string {
	if (
		key === "" ||
		key.trim() !== key ||
		YAML_LEADING_INDICATOR.test(key) ||
		hasControlChar(key) ||
		/[:#\s"'[\]{},]/.test(key)
	) {
		return JSON.stringify(key);
	}
	return key;
}

function formatInlineArray(arr: readonly unknown[]): string | null {
	if (arr.length === 0) {
		return "[]";
	}
	if (!arr.every(isPrimitive)) {
		return null;
	}
	const items = arr.map(formatScalar);
	const inline = `[${items.join(", ")}]`;
	return inline.length <= 60 ? inline : null;
}

function objectEntries(
	obj: Record<string, unknown>,
): readonly [string, unknown][] {
	return Object.entries(obj).filter(([, v]) => v !== undefined);
}

function formatValue(value: unknown, indent: number): string {
	if (value === undefined) {
		return "null";
	}
	if (isPrimitive(value)) {
		return formatScalar(value);
	}
	if (Array.isArray(value)) {
		const inline = formatInlineArray(value);
		if (inline !== null) {
			return inline;
		}
		const pad = "  ".repeat(indent);
		return value
			.map((item) => {
				if (isPrimitive(item) || item === undefined) {
					return `${pad}- ${formatScalar(item ?? null)}`;
				}
				if (Array.isArray(item)) {
					const nestedInline = formatInlineArray(item);
					if (nestedInline !== null) {
						return `${pad}- ${nestedInline}`;
					}
					return `${pad}-\n${formatValue(item, indent + 1)}`;
				}
				const entries = objectEntries(item as Record<string, unknown>);
				if (entries.length === 0) {
					return `${pad}- {}`;
				}
				const lines = formatObjectEntries(entries, indent + 1);
				const firstLine = lines[0]?.trimStart() ?? "";
				return [`${pad}- ${firstLine}`, ...lines.slice(1)].join("\n");
			})
			.join("\n");
	}
	const entries = objectEntries(value as Record<string, unknown>);
	if (entries.length === 0) {
		return "{}";
	}
	return formatObjectEntries(entries, indent).join("\n");
}

function formatObjectEntries(
	entries: readonly [string, unknown][],
	indent: number,
): string[] {
	const pad = "  ".repeat(indent);
	return entries.map(([rawKey, val]) => {
		const key = formatKey(rawKey);
		if (isPrimitive(val)) {
			return `${pad}${key}: ${formatScalar(val)}`;
		}
		if (Array.isArray(val)) {
			const inline = formatInlineArray(val);
			if (inline !== null) {
				return `${pad}${key}: ${inline}`;
			}
			return `${pad}${key}:\n${formatValue(val, indent + 1)}`;
		}
		const nestedEntries = objectEntries(val as Record<string, unknown>);
		if (nestedEntries.length === 0) {
			return `${pad}${key}: {}`;
		}
		return `${pad}${key}:\n${formatObjectEntries(nestedEntries, indent + 1).join("\n")}`;
	});
}

export function formatYamlFromJson(json: string): string {
	try {
		return formatValue(JSON.parse(json) as unknown, 0);
	} catch {
		return json;
	}
}
