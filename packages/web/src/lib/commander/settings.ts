/**
 * The commander's settings: everything that frames a search, kept in the browser (V1-11-01). Both
 * stored settings and imported files are untrusted, so both go through `parseSettings`.
 */
import { POWERS, type Power, type ShipProfile } from '@punya/domain';

export const LANDING_PADS = ['S', 'M', 'L'] as const satisfies readonly ShipProfile['landingPad'][];

export const MAX_PROFILE_NAME = 40;

export interface NamedShipProfile extends ShipProfile {
	/** Stable across renames, so the active profile survives editing. */
	id: string;
	name: string;
}

/** A Reference System as the API resolved it. */
export interface ReferenceSystem {
	name: string;
	x: number;
	y: number;
	z: number;
}

export interface CommanderSettings {
	version: 1;
	pledgedPower?: Power;
	referenceSystem?: ReferenceSystem;
	/** Powerplay rank, 1 or more; unset when the commander has not given it. */
	rank?: number;
	shipProfiles: NamedShipProfile[];
	/** Names one of `shipProfiles` whenever there is any. */
	activeShipProfileId?: string;
}

export const EMPTY_SETTINGS: CommanderSettings = { version: 1, shipProfiles: [] };

/** `raw` as valid settings, keeping only the known fields, or `undefined` if any rule fails. */
export function parseSettings(raw: unknown): CommanderSettings | undefined {
	if (!isRecord(raw) || raw['version'] !== 1) return undefined;
	const settings: CommanderSettings = { version: 1, shipProfiles: [] };

	const power = raw['pledgedPower'];
	if (power !== undefined) {
		if (!(POWERS as readonly unknown[]).includes(power)) return undefined;
		settings.pledgedPower = power as Power;
	}

	const reference = raw['referenceSystem'];
	if (reference !== undefined) {
		const parsed = parseReferenceSystem(reference);
		if (parsed === undefined) return undefined;
		settings.referenceSystem = parsed;
	}

	const rank = raw['rank'];
	if (rank !== undefined) {
		if (!isWholeNumber(rank) || rank < 1) return undefined;
		settings.rank = rank;
	}

	const profiles = raw['shipProfiles'];
	if (!Array.isArray(profiles)) return undefined;
	for (const profile of profiles) {
		const parsed = parseShipProfile(profile);
		if (parsed === undefined || settings.shipProfiles.some(({ id }) => id === parsed.id)) {
			return undefined;
		}
		settings.shipProfiles.push(parsed);
	}

	const active = raw['activeShipProfileId'];
	if (settings.shipProfiles.length === 0) {
		if (active !== undefined) return undefined;
	} else {
		if (!settings.shipProfiles.some(({ id }) => id === active)) return undefined;
		settings.activeShipProfileId = active as string;
	}
	return settings;
}

/** `settings` without the profile `id`; the first remaining profile becomes active if `id` was. */
export function withoutShipProfile(settings: CommanderSettings, id: string): CommanderSettings {
	const { activeShipProfileId, ...rest } = settings;
	const shipProfiles = settings.shipProfiles.filter((profile) => profile.id !== id);
	const active = activeShipProfileId === id ? shipProfiles[0]?.id : activeShipProfileId;
	return active === undefined
		? { ...rest, shipProfiles }
		: { ...rest, shipProfiles, activeShipProfileId: active };
}

/** Why a typed rank is invalid; blank is valid and means unset. */
export function rankError(raw: string): string | undefined {
	if (raw.trim() === '') return undefined;
	const value = Number(raw);
	return isWholeNumber(value) && value >= 1 ? undefined : 'Rank is a whole number from 1';
}

export function cargoError(raw: string): string | undefined {
	const value = raw.trim() === '' ? NaN : Number(raw);
	return isWholeNumber(value) && value >= 0
		? undefined
		: 'Cargo capacity is a whole number of tons, 0 or more';
}

export function jumpRangeError(raw: string): string | undefined {
	const value = raw.trim() === '' ? NaN : Number(raw);
	return Number.isFinite(value) && value > 0
		? undefined
		: 'Jump range is a number of light years above 0';
}

export function profileNameError(raw: string): string | undefined {
	if (raw.trim() === '') return 'Give the ship a name';
	return raw.trim().length > MAX_PROFILE_NAME
		? `Keep the name to ${MAX_PROFILE_NAME} characters`
		: undefined;
}

/** `raw` as a Reference System with a name and finite coordinates, or `undefined`. */
export function parseReferenceSystem(raw: unknown): ReferenceSystem | undefined {
	if (!isRecord(raw)) return undefined;
	const { name, x, y, z } = raw;
	if (typeof name !== 'string' || name.trim() === '') return undefined;
	if (![x, y, z].every((value) => typeof value === 'number' && Number.isFinite(value)))
		return undefined;
	return { name, x: x as number, y: y as number, z: z as number };
}

function parseShipProfile(raw: unknown): NamedShipProfile | undefined {
	if (!isRecord(raw)) return undefined;
	const { id, name, landingPad, cargoCapacity, jumpRangeLy } = raw;
	if (typeof id !== 'string' || id === '') return undefined;
	if (typeof name !== 'string' || profileNameError(name) !== undefined) return undefined;
	if (!(LANDING_PADS as readonly unknown[]).includes(landingPad)) return undefined;
	if (!isWholeNumber(cargoCapacity) || cargoCapacity < 0) return undefined;
	if (typeof jumpRangeLy !== 'number' || !Number.isFinite(jumpRangeLy) || jumpRangeLy <= 0) {
		return undefined;
	}
	return {
		id,
		name,
		landingPad: landingPad as NamedShipProfile['landingPad'],
		cargoCapacity,
		jumpRangeLy
	};
}

function isRecord(raw: unknown): raw is Record<string, unknown> {
	return typeof raw === 'object' && raw !== null && !Array.isArray(raw);
}

function isWholeNumber(raw: unknown): raw is number {
	return typeof raw === 'number' && Number.isInteger(raw);
}
