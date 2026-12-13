/**
 * The commander's settings as shared, reactive state, kept in the browser's storage (V1-11-01).
 * The panel, the header and the tiles read it; every change goes through `replace`.
 */
import {
	EMPTY_SETTINGS,
	parseSettings,
	type CommanderSettings,
	type NamedShipProfile
} from './settings.ts';

export const STORAGE_KEY = 'punya.commander';

/** The part of the Web Storage API the store uses, so tests and the server can stand in. */
export type SettingsStorage = Pick<Storage, 'getItem' | 'setItem'>;

export class CommanderStore {
	settings: CommanderSettings = $state(EMPTY_SETTINGS);
	#storage: SettingsStorage | undefined;

	constructor(storage?: SettingsStorage) {
		if (storage) this.connect(storage);
	}

	/**
	 * Keeps the settings in `storage` from now on, starting from what it holds. The site renders on
	 * the server first, without storage, and connects once it runs in the browser.
	 */
	connect(storage: SettingsStorage): void {
		this.#storage = storage;
		this.settings = read(storage);
	}

	get activeShipProfile(): NamedShipProfile | undefined {
		const { shipProfiles, activeShipProfileId } = this.settings;
		return shipProfiles.find(({ id }) => id === activeShipProfileId);
	}

	/** Saves `next`, which must be valid; the components validate each field before calling. */
	replace(next: CommanderSettings): void {
		const parsed = parseSettings(next);
		if (parsed === undefined) throw new Error('Refused invalid settings');
		this.settings = parsed;
		try {
			this.#storage?.setItem(STORAGE_KEY, JSON.stringify(parsed));
		} catch {
			// Private browsing or a full quota: the settings still hold for this visit.
		}
	}
}

function read(storage: SettingsStorage): CommanderSettings {
	try {
		const stored = storage.getItem(STORAGE_KEY);
		if (stored === null) return EMPTY_SETTINGS;
		return parseSettings(JSON.parse(stored)) ?? EMPTY_SETTINGS;
	} catch {
		// Unreadable storage or text that is not JSON: start over rather than break the site.
		return EMPTY_SETTINGS;
	}
}
