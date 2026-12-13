<script module lang="ts">
	import { ACTIVITY_NAMES, V1_ACTIVITIES, operationsFor, type Power } from '@punya/domain';
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, waitFor } from 'storybook/test';
	import { CommanderStore } from '../commander/commander.svelte.ts';
	import { memoryStorage } from '../testing/fakes.ts';
	import { tab } from '../testing/pointer.ts';
	import ActivityBoard from './ActivityBoard.svelte';

	const { Story } = defineMeta({
		title: 'Commander/Activity board',
		component: ActivityBoard
	});

	const pledgedTo = (pledgedPower: Power) =>
		new CommanderStore(
			memoryStorage(JSON.stringify({ version: 1, pledgedPower, shipProfiles: [] }))
		);

	/** Each tile's title and Operations, as the domain gives them for `power`. */
	const expected = (power: Power) =>
		V1_ACTIVITIES.map((activity) => [
			ACTIVITY_NAMES[activity],
			operationsFor(activity, power).join(' · ')
		]);

	function shown(canvasElement: HTMLElement) {
		return [...canvasElement.querySelectorAll('button')].map((tile) => [
			tile.querySelector('.title')?.textContent,
			tile.querySelector('.subtitle')?.textContent
		]);
	}

	// Archon Delaine is the one Power for whom Bounty Hunting does not undermine anyone.
	const SWITCHING = pledgedTo('Archon Delaine');
</script>

<Story
	name="Tiles for the Pledged Power"
	args={{ store: pledgedTo('Pranav Antal') }}
	play={async ({ canvas, canvasElement }) => {
		await expect(shown(canvasElement)).toEqual(expected('Pranav Antal'));
		const tiles = canvas.getAllByRole('button');
		await expect(tiles).toHaveLength(V1_ACTIVITIES.length);
		for (const tile of tiles) await expect(tile).toBeDisabled();

		// Neither the keyboard nor the pointer can reach a tile.
		await tab();
		await expect(tiles).not.toContain(document.activeElement);
		await expect(getComputedStyle(tiles[0]!).cursor).toBe('not-allowed');
	}}
/>

<Story
	name="Tiles follow the Pledged Power"
	args={{ store: SWITCHING }}
	play={async ({ canvasElement }) => {
		const before = shown(canvasElement);
		await expect(before).toEqual(expected('Archon Delaine'));
		SWITCHING.replace({ ...SWITCHING.settings, pledgedPower: 'Denton Patreus' });
		await waitFor(() => expect(shown(canvasElement)).toEqual(expected('Denton Patreus')));
		await expect(shown(canvasElement)).not.toEqual(before);
	}}
/>

<Story
	name="No board before a Power is picked"
	args={{ store: new CommanderStore(memoryStorage()) }}
	play={async ({ canvas }) => {
		await expect(canvas.queryAllByRole('button')).toHaveLength(0);
	}}
/>
