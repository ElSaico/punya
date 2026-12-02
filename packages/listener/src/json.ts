// Narrowing helpers for the untyped JSON that Spansh and EDDN send.

export function isRecord(raw: unknown): raw is Record<string, unknown> {
	return typeof raw === 'object' && raw !== null && !Array.isArray(raw);
}

export function isInteger(raw: unknown): raw is number {
	return Number.isInteger(raw);
}

export function isDefined<T>(value: T | undefined): value is T {
	return value !== undefined;
}

export function arrayOf(raw: unknown): unknown[] {
	return Array.isArray(raw) ? raw : [];
}

export function numberOrNull(raw: unknown): number | null {
	return typeof raw === 'number' ? raw : null;
}

/**
 * Parses JSON text, or `undefined` when it's malformed. Values under `bigintKey` are read as
 * bigints from their source text, as IDs can exceed 2^53, which a plain parse would round. Reviving
 * a key makes parsing several times slower, so a multi-gigabyte dump should find its IDs otherwise.
 */
export function parseJson(text: string, bigintKey?: string): unknown {
	try {
		return bigintKey === undefined
			? JSON.parse(text)
			: JSON.parse(text, (key, value: unknown, context?: { source?: string }) =>
					key === bigintKey && typeof value === 'number' && context?.source !== undefined
						? BigInt(context.source)
						: value
				);
	} catch {
		return undefined;
	}
}

export function parseDate(raw: unknown): Date | undefined {
	if (typeof raw !== 'string') return undefined;
	const date = new Date(raw);
	return Number.isNaN(date.getTime()) ? undefined : date;
}
