import { describe, expect, it } from 'vitest';
import {
	cargoError,
	EMPTY_SETTINGS,
	jumpRangeError,
	parseSettings,
	profileNameError,
	rankError,
	withoutShipProfile,
	type CommanderSettings
} from './settings.ts';

const HAULER = {
	id: 'a',
	name: 'Hauler',
	landingPad: 'L',
	cargoCapacity: 720,
	jumpRangeLy: 24.5
} as const;
const MINER = {
	id: 'b',
	name: 'Miner',
	landingPad: 'M',
	cargoCapacity: 256,
	jumpRangeLy: 31
} as const;

const FULL: CommanderSettings = {
	version: 1,
	pledgedPower: 'Nakato Kaine',
	referenceSystem: { name: 'Sol', x: 0, y: 0, z: 0 },
	rank: 120,
	shipProfiles: [HAULER, MINER],
	activeShipProfileId: 'b'
};

describe('parseSettings', () => {
	it('accepts a full record unchanged', () => {
		expect(parseSettings(structuredClone(FULL))).toEqual(FULL);
	});

	it('accepts empty settings', () => {
		expect(parseSettings({ version: 1, shipProfiles: [] })).toEqual(EMPTY_SETTINGS);
	});

	it.each<[string, unknown]>([
		['not an object', 'settings'],
		['null', null],
		['another version', { ...FULL, version: 2 }],
		['an unknown Power', { ...FULL, pledgedPower: 'Zemina Torval the Second' }],
		['a Reference System without coordinates', { ...FULL, referenceSystem: { name: 'Sol' } }],
		[
			'a Reference System with an empty name',
			{ ...FULL, referenceSystem: { name: ' ', x: 0, y: 0, z: 0 } }
		],
		['rank zero', { ...FULL, rank: 0 }],
		['a fractional rank', { ...FULL, rank: 2.5 }],
		['ship profiles that are not a list', { ...FULL, shipProfiles: {} }],
		[
			'a negative cargo capacity',
			{ ...FULL, shipProfiles: [{ ...HAULER, cargoCapacity: -1 }, MINER] }
		],
		[
			'a fractional cargo capacity',
			{ ...FULL, shipProfiles: [{ ...HAULER, cargoCapacity: 1.5 }, MINER] }
		],
		['a jump range of zero', { ...FULL, shipProfiles: [{ ...HAULER, jumpRangeLy: 0 }, MINER] }],
		['an unknown landing pad', { ...FULL, shipProfiles: [{ ...HAULER, landingPad: 'XL' }, MINER] }],
		['a blank profile name', { ...FULL, shipProfiles: [{ ...HAULER, name: '  ' }, MINER] }],
		[
			'duplicate profile ids',
			{ ...FULL, shipProfiles: [HAULER, { ...MINER, id: 'a' }], activeShipProfileId: 'a' }
		],
		['an active id that names no profile', { ...FULL, activeShipProfileId: 'c' }],
		['profiles with none active', { ...FULL, activeShipProfileId: undefined }],
		['an active id without profiles', { version: 1, shipProfiles: [], activeShipProfileId: 'a' }]
	])('rejects %s', (_, raw) => {
		expect(parseSettings(raw)).toBeUndefined();
	});

	it('drops fields it does not know', () => {
		expect(parseSettings({ ...FULL, theme: 'dark' })).toEqual(FULL);
	});
});

describe('withoutShipProfile', () => {
	it('makes the first remaining profile active when the active one is deleted', () => {
		expect(withoutShipProfile(FULL, 'b')).toEqual({
			...FULL,
			shipProfiles: [HAULER],
			activeShipProfileId: 'a'
		});
	});

	it('keeps the active profile when another is deleted', () => {
		expect(withoutShipProfile(FULL, 'a')).toEqual({ ...FULL, shipProfiles: [MINER] });
	});

	it('leaves no active profile when the last one is deleted', () => {
		const one: CommanderSettings = { ...FULL, shipProfiles: [MINER] };
		const { activeShipProfileId: _, ...rest } = one;
		expect(withoutShipProfile(one, 'b')).toEqual({ ...rest, shipProfiles: [] });
	});
});

describe('field errors', () => {
	it.each([
		['', undefined],
		['1', undefined],
		['250', undefined],
		['0', 'Rank is a whole number from 1'],
		['2.5', 'Rank is a whole number from 1'],
		['ten', 'Rank is a whole number from 1']
	])('rank %j', (raw, error) => {
		expect(rankError(raw)).toBe(error);
	});

	it.each([
		['0', undefined],
		['720', undefined],
		['', 'Cargo capacity is a whole number of tons, 0 or more'],
		['-1', 'Cargo capacity is a whole number of tons, 0 or more'],
		['1.5', 'Cargo capacity is a whole number of tons, 0 or more']
	])('cargo capacity %j', (raw, error) => {
		expect(cargoError(raw)).toBe(error);
	});

	it.each([
		['24.5', undefined],
		['0', 'Jump range is a number of light years above 0'],
		['', 'Jump range is a number of light years above 0'],
		['far', 'Jump range is a number of light years above 0']
	])('jump range %j', (raw, error) => {
		expect(jumpRangeError(raw)).toBe(error);
	});

	it.each([
		['Hauler', undefined],
		['   ', 'Give the ship a name'],
		['x'.repeat(41), 'Keep the name to 40 characters']
	])('profile name %j', (raw, error) => {
		expect(profileNameError(raw)).toBe(error);
	});
});
