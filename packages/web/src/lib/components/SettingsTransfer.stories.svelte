<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, waitFor } from 'storybook/test';
	import type { CommanderSettings } from '../commander/settings.ts';
	import { MAX_IMPORT_BYTES } from '../commander/transfer.ts';
	import { storeWith } from '../testing/fakes.ts';
	import { click, keyboard, realKeyboard, upload } from '../testing/pointer.ts';
	import SettingsTransfer from './SettingsTransfer.svelte';

	const { Story } = defineMeta({
		title: 'Commander/Import and export',
		component: SettingsTransfer,
		beforeEach: () => {
			delete exported.file;
			delete exported.name;
			for (const store of [ROUND_TRIP, CANCELLED, INVALID, TOO_LARGE]) store.reset();
		}
	});

	const MINE: CommanderSettings = {
		version: 1,
		pledgedPower: 'Felicia Winters',
		referenceSystem: { name: 'Rhea', x: 58.1, y: 48.1, z: -59.6 },
		rank: 33,
		shipProfiles: [
			{ id: 'a', name: 'Anaconda', landingPad: 'L', cargoCapacity: 464, jumpRangeLy: 24.75 },
			{ id: 'b', name: 'Asp Explorer', landingPad: 'M', cargoCapacity: 128, jumpRangeLy: 35 }
		],
		activeShipProfileId: 'b'
	};

	const OTHER: CommanderSettings = {
		version: 1,
		pledgedPower: 'Li Yong-Rui',
		shipProfiles: [
			{ id: 'z', name: 'Hauler', landingPad: 'S', cargoCapacity: 22, jumpRangeLy: 20 }
		],
		activeShipProfileId: 'z'
	};

	const jsonFile = (text: string) =>
		new File([text], 'settings.json', { type: 'application/json' });

	/** What "Export settings" handed over, in place of a download. */
	const exported: { file?: Blob; name?: string } = {};

	const ROUND_TRIP = storeWith(MINE);
	const CANCELLED = storeWith(MINE);
	const INVALID = storeWith(MINE);
	const TOO_LARGE = storeWith(MINE);
</script>

<Story
	name="Settings move between browsers"
	args={{
		store: ROUND_TRIP,
		saveFile: (file: Blob, name: string) => Object.assign(exported, { file, name })
	}}
	play={async ({ canvas }) => {
		await click(canvas.getByRole('button', { name: 'Export settings' }));
		await expect(exported.name).toBe('punya-commander.json');

		// The other browser holds other settings.
		ROUND_TRIP.replace(OTHER);
		const file = new File([exported.file!], 'punya-commander.json');
		await upload(canvas.getByLabelText('Settings file to import'), [file]);
		const dialog = await canvas.findByRole('dialog', { name: 'Replace your settings?' });
		await expect(canvas.getByRole('button', { name: 'Replace settings' })).toHaveFocus();
		await click(canvas.getByRole('button', { name: 'Replace settings' }));

		await expect(dialog).not.toBeVisible();
		await expect(ROUND_TRIP.settings).toEqual(MINE);
		await expect(JSON.parse(ROUND_TRIP.storage.value ?? '')).toEqual(MINE);
		await expect(canvas.getByRole('status')).toHaveTextContent('Settings imported.');
	}}
/>

<Story
	name="Cancelling an import"
	args={{ store: CANCELLED }}
	play={async ({ canvas }) => {
		const picker = canvas.getByLabelText('Settings file to import');
		await upload(picker, [jsonFile(JSON.stringify(OTHER))]);
		const dialog = await canvas.findByRole('dialog');
		await click(canvas.getByRole('button', { name: 'Cancel' }));
		await expect(dialog).not.toBeVisible();
		await expect(CANCELLED.settings).toEqual(MINE);

		// The browser closes the dialog on Escape only when the key is really pressed.
		if (realKeyboard) {
			await upload(picker, [jsonFile(JSON.stringify(OTHER))]);
			await waitFor(() => expect(dialog).toBeVisible());
			await keyboard('{Escape}');
			await expect(dialog).not.toBeVisible();
			await expect(CANCELLED.settings).toEqual(MINE);
		}
		await expect(canvas.getByRole('status')).toHaveTextContent('');
	}}
/>

<Story
	name="An invalid file changes nothing"
	args={{ store: INVALID }}
	play={async ({ canvas }) => {
		const picker = canvas.getByLabelText('Settings file to import');
		for (const text of ['{"version": 1,', JSON.stringify({ ...OTHER, rank: 0.5 })]) {
			await upload(picker, [jsonFile(text)]);
			await waitFor(() =>
				expect(canvas.getByRole('status')).toHaveTextContent(
					'That file could not be read as Punya settings. Nothing changed.'
				)
			);
			await expect(canvas.queryByRole('dialog')).toBeNull();
			await expect(INVALID.settings).toEqual(MINE);
		}
	}}
/>

<Story
	name="A file over 64 KB is refused"
	args={{ store: TOO_LARGE }}
	play={async ({ canvas }) => {
		const padded = JSON.stringify({ ...OTHER, padding: 'x'.repeat(MAX_IMPORT_BYTES) });
		await upload(canvas.getByLabelText('Settings file to import'), [jsonFile(padded)]);
		await waitFor(() =>
			expect(canvas.getByRole('status')).toHaveTextContent(
				'That file is too large to be Punya settings. Nothing changed.'
			)
		);
		await expect(TOO_LARGE.settings).toEqual(MINE);
	}}
/>
