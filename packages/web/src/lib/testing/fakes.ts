/** Stand-ins for the browser's storage and Punya's API, shared by unit tests and stories. */
import type { Resolution, SystemLookup } from '../api/client.ts';
import type { SettingsStorage } from '../commander/commander.svelte.ts';
import type { ReferenceSystem } from '../commander/settings.ts';

/** Storage for one key, whose stored text tests can read. */
export function memoryStorage(initial?: string): SettingsStorage & { value: string | undefined } {
	return {
		value: initial,
		getItem() {
			return this.value ?? null;
		},
		setItem(_key: string, value: string) {
			this.value = value;
		}
	};
}

export const KNOWN_SYSTEMS: ReferenceSystem[] = [
	{ name: 'Sol', x: 0, y: 0, z: 0 },
	{ name: 'Sothis', x: -352.8, y: 10.5, z: -346.3 },
	{ name: 'Colonia', x: -9530.5, y: -910.3, z: 19808.1 }
];

/** Suggests and resolves from `KNOWN_SYSTEMS`, or acts as if the API were down. */
export function fakeApi(down = false): SystemLookup & { prefixes: string[] } {
	const prefixes: string[] = [];
	return {
		prefixes,
		suggestSystems(prefix) {
			prefixes.push(prefix);
			if (down) return Promise.resolve([]);
			const lower = prefix.toLowerCase();
			return Promise.resolve(
				KNOWN_SYSTEMS.filter(({ name }) => name.toLowerCase().startsWith(lower))
			);
		},
		resolveSystem(name): Promise<Resolution> {
			if (down) return Promise.resolve({ ok: false, reason: 'unreachable' });
			const system = KNOWN_SYSTEMS.find((known) => known.name.toLowerCase() === name.toLowerCase());
			return Promise.resolve(system ? { ok: true, system } : { ok: false, reason: 'not-found' });
		}
	};
}
