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

export function parseDate(raw: unknown): Date | undefined {
	if (typeof raw !== 'string') return undefined;
	const date = new Date(raw);
	return Number.isNaN(date.getTime()) ? undefined : date;
}
