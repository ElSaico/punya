import { describe, expect, it } from 'vitest';
import { CommanderStore, STORAGE_KEY, type SettingsStorage } from './commander.svelte.ts';
import { memoryStorage } from '../testing/fakes.ts';
import { EMPTY_SETTINGS, type CommanderSettings } from './settings.ts';

const SETTINGS: CommanderSettings = {
	version: 1,
	pledgedPower: 'Aisling Duval',
	referenceSystem: { name: 'Cubeo', x: 1, y: 2, z: 3 },
	shipProfiles: [{ id: 'a', name: 'Cutter', landingPad: 'L', cargoCapacity: 784, jumpRangeLy: 22 }],
	activeShipProfileId: 'a'
};

describe('CommanderStore', () => {
	it('round-trips settings through storage', () => {
		const storage = memoryStorage();
		new CommanderStore(storage).replace(SETTINGS);
		expect(new CommanderStore(storage).settings).toEqual(SETTINGS);
	});

	it('reads storage it is connected to later, as the site does once it runs in the browser', () => {
		const store = new CommanderStore();
		expect(store.settings).toEqual(EMPTY_SETTINGS);
		const storage = memoryStorage(JSON.stringify(SETTINGS));
		store.connect(storage);
		expect(store.settings).toEqual(SETTINGS);
		store.replace({ ...SETTINGS, rank: 5 });
		expect(JSON.parse(storage.value ?? '')).toEqual({ ...SETTINGS, rank: 5 });
	});

	it('writes under its own key', () => {
		const keys: string[] = [];
		const storage: SettingsStorage = {
			getItem: () => null,
			setItem: (key) => void keys.push(key)
		};
		new CommanderStore(storage).replace(SETTINGS);
		expect(keys).toEqual([STORAGE_KEY]);
	});

	it.each([
		['nothing stored', undefined],
		['text that is not JSON', '{version: 1'],
		['JSON that is not valid settings', JSON.stringify({ version: 1, shipProfiles: 'none' })]
	])('starts empty with %s', (_, stored) => {
		expect(new CommanderStore(memoryStorage(stored)).settings).toEqual(EMPTY_SETTINGS);
	});

	it('refuses invalid settings and keeps what it had', () => {
		const storage = memoryStorage(JSON.stringify(SETTINGS));
		const store = new CommanderStore(storage);
		expect(() => store.replace({ ...SETTINGS, rank: 0 })).toThrow('invalid settings');
		expect(store.settings).toEqual(SETTINGS);
		expect(JSON.parse(storage.value ?? '')).toEqual(SETTINGS);
	});

	it('names the active Ship Profile', () => {
		const store = new CommanderStore(memoryStorage(JSON.stringify(SETTINGS)));
		expect(store.activeShipProfile?.name).toBe('Cutter');
		store.replace(EMPTY_SETTINGS);
		expect(store.activeShipProfile).toBeUndefined();
	});

	it('keeps working in memory when the browser refuses storage', () => {
		const storage: SettingsStorage = {
			getItem: () => {
				throw new Error('SecurityError');
			},
			setItem: () => {
				throw new Error('QuotaExceededError');
			}
		};
		const store = new CommanderStore(storage);
		expect(store.settings).toEqual(EMPTY_SETTINGS);
		store.replace(SETTINGS);
		expect(store.settings).toEqual(SETTINGS);
	});

	it('works without any storage', () => {
		const store = new CommanderStore();
		store.replace(SETTINGS);
		expect(store.settings).toEqual(SETTINGS);
	});
});
