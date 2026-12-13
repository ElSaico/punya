<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, waitFor, within } from 'storybook/test';
	import type { CommanderSettings, NamedShipProfile } from '../commander/settings.ts';
	import {
		KNOWN_SYSTEMS,
		fakeApi,
		memoryStorage,
		storeWith as resettable
	} from '../testing/fakes.ts';
	import PanelReload from '../testing/PanelReload.svelte';
	import { click, keyboard } from '../testing/pointer.ts';
	import CommanderPanel from './CommanderPanel.svelte';

	const { Story } = defineMeta({
		title: 'Commander/Panel',
		component: CommanderPanel,
		beforeEach: () => {
			RELOADED.value = undefined;
			shipsMade = 0;
			for (const store of [UNPLEDGED, EMPTY, WITH_SOL, RANKED, ONE_SHIP, THREE_SHIPS]) {
				store.reset();
			}
		}
	});

	/** Names new Ship Profiles ship-1, ship-2… within a run. */
	let shipsMade = 0;
	const newId = () => `ship-${++shipsMade}`;

	const SHIPS: NamedShipProfile[] = [
		{ id: 'a', name: 'Cutter', landingPad: 'L', cargoCapacity: 720, jumpRangeLy: 18 },
		{ id: 'b', name: 'Krait', landingPad: 'M', cargoCapacity: 256, jumpRangeLy: 28.5 },
		{ id: 'c', name: 'Viper', landingPad: 'S', cargoCapacity: 8, jumpRangeLy: 12 }
	];

	const storeWith = (settings: Partial<CommanderSettings>) =>
		resettable({ version: 1, shipProfiles: [], ...settings });

	/** Selects what a field holds and types over it, as a commander would. */
	async function retype(input: HTMLElement, text: string) {
		await click(input);
		await keyboard(`{Control>}a{/Control}${text === '' ? '{Backspace}' : text}`);
	}

	const RELOADED = memoryStorage();
	const UNPLEDGED = storeWith({});
	const EMPTY = storeWith({});
	const WITH_SOL = storeWith({ referenceSystem: KNOWN_SYSTEMS[0]! });
	const RANKED = storeWith({ rank: 12 });
	const ONE_SHIP = storeWith({ rank: 3, shipProfiles: [SHIPS[0]!], activeShipProfileId: 'a' });
	const THREE_SHIPS = storeWith({ shipProfiles: SHIPS, activeShipProfileId: 'b' });
</script>

<Story
	name="Settings survive a reload"
	asChild
	play={async ({ canvas }) => {
		await click(canvas.getByRole('button', { name: 'Aisling Duval' }));
		await click(canvas.getByRole('combobox', { name: 'Reference System' }));
		await keyboard('Sothis{Enter}');
		await waitFor(() => expect(RELOADED.value).toContain('Sothis'));
		await retype(canvas.getByRole('textbox', { name: 'Rank' }), '42');
		await click(canvas.getByRole('button', { name: 'Add ship' }));
		await click(canvas.getByRole('button', { name: 'Add ship' }));
		const second = canvas.getAllByRole('group', { name: /^Ship 2/ })[0]!;
		await retype(within(second).getByRole('textbox', { name: 'Cargo capacity (t)' }), '64');
		await retype(within(second).getByRole('textbox', { name: 'Jump range (ly)' }), '28.5');
		await click(within(second).getByRole('button', { name: 'Active' }));

		await click(canvas.getByRole('button', { name: 'Reload page' }));

		await expect(canvas.getByRole('button', { name: 'Aisling Duval' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(canvas.getByRole('combobox', { name: 'Reference System' })).toHaveValue('Sothis');
		await expect(canvas.getByRole('textbox', { name: 'Rank' })).toHaveValue('42');
		const ships = canvas.getAllByRole('group', { name: /^Ship \d/ });
		await expect(ships.map((ship) => ship.querySelector('legend')?.textContent)).toEqual([
			'Ship 1',
			'Ship 2 · active'
		]);
		await expect(
			within(ships[1]!).getByRole('textbox', { name: 'Cargo capacity (t)' })
		).toHaveValue('64');
		await expect(within(ships[1]!).getByRole('textbox', { name: 'Jump range (ly)' })).toHaveValue(
			'28.5'
		);
		await expect(within(ships[1]!).getByRole('button', { name: 'Active' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
	}}
>
	<PanelReload storage={RELOADED} api={fakeApi()} {newId} />
</Story>

<Story
	name="An unpledged visitor is asked for a Power"
	args={{ store: UNPLEDGED, api: fakeApi(), newId }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText(/^Pick the Power you are pledged to/)).toBeVisible();
		await click(canvas.getByRole('button', { name: 'Jerome Archer' }));
		await expect(canvas.queryByText(/^Pick the Power you are pledged to/)).toBeNull();
	}}
/>

<Story
	name="Power names stay on one line"
	args={{ store: EMPTY, api: fakeApi(), newId }}
	play={async ({ canvas, canvasElement }) => {
		const nameHeight = (power: string) =>
			canvas.getByRole('button', { name: power }).querySelector('.power')!.getBoundingClientRect()
				.height;
		// From a phone's width, where the Powers form one column, to a wide desktop.
		for (let width = 320; width <= 1400; width += 20) {
			canvasElement.style.width = `${width}px`;
			await new Promise(requestAnimationFrame);
			await expect({ width, height: nameHeight('Arissa Lavigny-Duval') }).toEqual({
				width,
				height: nameHeight('Yuri Grom')
			});
		}
		canvasElement.style.width = '';
	}}
/>

<Story
	name="Autocomplete suggests stored systems"
	args={{ store: EMPTY, api: fakeApi(), newId }}
	play={async ({ canvas }) => {
		await click(canvas.getByRole('combobox', { name: 'Reference System' }));
		await keyboard('Co');
		await click(await canvas.findByRole('option', { name: 'Colonia' }));
		await waitFor(() => expect(EMPTY.settings.referenceSystem).toEqual(KNOWN_SYSTEMS[2]));
	}}
/>

<Story
	name="An unknown system is not saved"
	args={{ store: WITH_SOL, api: fakeApi(), newId }}
	play={async ({ canvas }) => {
		await retype(canvas.getByRole('combobox', { name: 'Reference System' }), 'Nowhere{Enter}');
		await expect(await canvas.findByText('No system named Nowhere was found.')).toBeVisible();
		await expect(WITH_SOL.settings.referenceSystem).toEqual(KNOWN_SYSTEMS[0]);
	}}
/>

<Story
	name="Rank left blank is unset"
	args={{ store: RANKED, api: fakeApi(), newId }}
	play={async ({ canvas }) => {
		const rank = canvas.getByRole('textbox', { name: 'Rank' });
		await expect(rank).toHaveValue('12');
		await retype(rank, '');
		await expect(rank).toHaveAttribute('aria-invalid', 'false');
		await expect(RANKED.settings.rank).toBeUndefined();
		await expect(JSON.parse(RANKED.storage.value ?? '')).not.toHaveProperty('rank');
	}}
/>

<Story
	name="Invalid values are explained and not saved"
	args={{ store: ONE_SHIP, api: fakeApi(), newId }}
	play={async ({ canvas }) => {
		const cases: [string, string, string][] = [
			['Cargo capacity (t)', '-5', 'Cargo capacity is a whole number of tons, 0 or more'],
			['Jump range (ly)', '0', 'Jump range is a number of light years above 0'],
			['Jump range (ly)', '-3', 'Jump range is a number of light years above 0'],
			['Rank', '2.5', 'Rank is a whole number from 1'],
			['Ship name', '', 'Give the ship a name']
		];
		for (const [label, text, message] of cases) {
			const field = canvas.getByRole('textbox', { name: label });
			await retype(field, text);
			await expect(field).toHaveAttribute('aria-invalid', 'true');
			await expect(field).toHaveAccessibleDescription(message);
		}
		// Typing "2.5" saved 2 on the way, the last valid value.
		await expect(ONE_SHIP.settings.rank).toBe(2);
		await expect(ONE_SHIP.settings.shipProfiles).toEqual([SHIPS[0]]);

		const cargo = canvas.getByRole('textbox', { name: 'Cargo capacity (t)' });
		await retype(cargo, '64');
		await expect(cargo).toHaveAttribute('aria-invalid', 'false');
		await expect(ONE_SHIP.settings.shipProfiles[0]?.cargoCapacity).toBe(64);
	}}
/>

<Story
	name="Deleting the active Ship Profile"
	args={{ store: THREE_SHIPS, api: fakeApi(), newId }}
	play={async ({ canvas }) => {
		const krait = canvas.getByRole('group', { name: 'Krait · active' });
		await click(within(krait).getByRole('button', { name: 'Delete' }));
		await expect(THREE_SHIPS.settings.activeShipProfileId).toBe('a');
		await expect(canvas.getByRole('group', { name: 'Cutter · active' })).toBeVisible();
		await expect(canvas.queryByRole('group', { name: /Krait/ })).toBeNull();
	}}
/>
