import { describe, expect, it } from 'vitest';
import type { CommanderSettings } from './settings.ts';
import { MAX_IMPORT_BYTES, exportSettings, readSettingsFile } from './transfer.ts';

const SETTINGS: CommanderSettings = {
	version: 1,
	pledgedPower: 'Edmund Mahon',
	referenceSystem: { name: 'Gateway', x: -11, y: 77.8, z: -0.9 },
	rank: 140,
	shipProfiles: [
		{ id: 'a', name: 'Type-9', landingPad: 'L', cargoCapacity: 790, jumpRangeLy: 15.2 },
		{ id: 'b', name: 'Mamba', landingPad: 'M', cargoCapacity: 0, jumpRangeLy: 30 }
	],
	activeShipProfileId: 'b'
};

const file = (text: string) => new Blob([text], { type: 'application/json' });

describe('settings files', () => {
	it('read back exactly what was exported', async () => {
		expect(await readSettingsFile(exportSettings(SETTINGS))).toEqual({
			ok: true,
			settings: SETTINGS
		});
	});

	it.each([
		['text that is not JSON', 'version: 1'],
		['JSON that is not settings', '[1, 2, 3]'],
		['settings that break a rule', JSON.stringify({ ...SETTINGS, rank: 0 })]
	])('refuse %s', async (_, text) => {
		expect(await readSettingsFile(file(text))).toEqual({ ok: false, reason: 'invalid' });
	});

	it('refuse a file over 64 KB without reading it', async () => {
		const padded = JSON.stringify({ ...SETTINGS, padding: 'x'.repeat(MAX_IMPORT_BYTES) });
		expect(await readSettingsFile(file(padded))).toEqual({ ok: false, reason: 'too-large' });
	});

	it('accept a file of exactly 64 KB', async () => {
		const text = JSON.stringify(SETTINGS);
		const padded = text + ' '.repeat(MAX_IMPORT_BYTES - text.length);
		expect(await readSettingsFile(file(padded))).toEqual({ ok: true, settings: SETTINGS });
	});
});
