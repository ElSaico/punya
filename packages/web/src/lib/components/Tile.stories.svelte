<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { hover, realPointer, unhover } from '../testing/pointer.ts';
	import { expect, userEvent } from 'storybook/test';
	import { colourOf, settle, tokenColour } from '../theme/testing.ts';
	import Tile from './Tile.svelte';

	const { Story } = defineMeta({ title: 'Primitives/Tile', component: Tile });

	let selected = $state<string | undefined>();
	const SERVICES = ['Commodities market', 'Universal cartographics', 'Crew lounge'];
</script>

<Story
	name="Selecting a tile"
	play={async ({ canvas }) => {
		const tile = canvas.getByRole('button', { name: /Universal cartographics/ });
		await expect(tile).toHaveAttribute('aria-pressed', 'false');
		await userEvent.click(tile);
		await unhover(tile);
		await settle();
		await expect(tile).toHaveAttribute('aria-pressed', 'true');
		await expect(colourOf(tile, 'backgroundColor')).toBe(tokenColour('active-fill'));
		await expect(getComputedStyle(tile).boxShadow).toMatch(/-3px 0px 0px 0px inset/);
		tile.blur();
		await settle();
		await expect(getComputedStyle(tile).boxShadow).toMatch(/-3px 0px 0px 0px inset/);

		// Hover inverts a selected tile too, title included.
		if (!realPointer) return;
		await hover(tile);
		await expect(colourOf(tile, 'backgroundColor')).toBe(tokenColour('accent'));
		await expect(colourOf(tile.querySelector('.title')!)).toBe(tokenColour('on-accent'));
		await unhover(tile);
	}}
>
	{#snippet template()}
		<div style="display: grid; grid-template-columns: repeat(3, 14rem); gap: 0.5rem">
			{#each SERVICES as service (service)}
				<Tile
					title={service}
					subtitle="Station service"
					selected={selected === service}
					onclick={() => (selected = service)}
				/>
			{/each}
		</div>
	{/snippet}
</Story>

<Story
	name="Hover inverts"
	play={async ({ canvas }) => {
		const tile = canvas.getByRole('button', { name: /Crew lounge/ });
		if (!realPointer) return; // CSS :hover needs the real pointer of the test runner.
		await hover(tile);
		await settle();
		await expect(colourOf(tile, 'backgroundColor')).toBe(tokenColour('accent'));
		await expect(colourOf(tile)).toBe(tokenColour('on-accent'));
		await unhover(tile);
	}}
>
	{#snippet template()}<Tile title="Crew lounge" subtitle="Station service" />{/snippet}
</Story>

<Story
	name="Unavailable"
	play={async ({ canvas }) => {
		const tile = canvas.getByRole('button', { name: /Secure trading/ });
		await expect(tile).toBeDisabled();
		await unhover(tile);
		await settle();
		await expect(colourOf(tile, 'backgroundColor')).toBe(tokenColour('disabled'));
		if (!realPointer) return; // CSS :hover needs the real pointer of the test runner.
		await hover(tile);
		await settle();
		await expect(colourOf(tile, 'backgroundColor')).toBe(tokenColour('disabled-text'));
		await unhover(tile);
	}}
>
	{#snippet template()}
		<Tile title="Secure trading" subtitle="Unavailable" disabled />
	{/snippet}
</Story>
