<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { tab, keyboard } from '../testing/pointer.ts';
	import { expect } from 'storybook/test';
	import Badge from './Badge.svelte';
	import Button from './Button.svelte';
	import Divider from './Divider.svelte';
	import Panel from './Panel.svelte';
	import TextInput from './TextInput.svelte';
	import Tile from './Tile.svelte';

	const { Story } = defineMeta({ title: 'Primitives/All' });

	let system = $state('');

	function borderWidths(element: Element): number[] {
		const style = getComputedStyle(element);
		return [
			style.borderTopWidth,
			style.borderRightWidth,
			style.borderBottomWidth,
			style.borderLeftWidth
		]
			.map((width) => parseFloat(width))
			.filter((width) => width > 0);
	}
</script>

<Story
	name="Hard edges and thin borders"
	play={async ({ canvas, canvasElement }) => {
		const elements = [
			canvas.getByRole('region', { name: 'Search' }),
			canvas.getByRole('button', { name: 'Find' }),
			canvas.getByRole('button', { name: /Bounty hunting/ }),
			canvas.getByRole('textbox', { name: 'Reference system' }),
			canvas.getByText('Pledged'),
			canvasElement.querySelector('hr')!
		];
		for (const element of elements) {
			await expect(getComputedStyle(element).borderTopLeftRadius).toBe('0px');
			const widths = borderWidths(element);
			await expect(widths.length).toBeGreaterThan(0);
			await expect(widths.every((width) => width >= 1 && width <= 2)).toBe(true);
			// States change at once: a fade on only some properties flickers.
			await expect(getComputedStyle(element).transitionDuration).toBe('0s');
		}
	}}
>
	{#snippet template()}
		<Panel title="Search">
			<TextInput label="Reference system" bind:value={system} placeholder="Sol" />
			<Divider />
			<Button>Find</Button>
			<Badge>Pledged</Badge>
			<Tile title="Bounty hunting" subtitle="Activity" />
		</Panel>
	{/snippet}
</Story>

<Story
	name="Text input from the keyboard"
	play={async ({ canvas }) => {
		const input = canvas.getByRole('textbox', { name: 'Reference system' });
		await tab();
		await expect(input).toHaveFocus();
		await expect(getComputedStyle(input).boxShadow).toContain('inset');
		await keyboard('Sol');
		await expect(input).toHaveValue('Sol');
	}}
>
	{#snippet template()}
		<TextInput label="Reference system" bind:value={system} />
	{/snippet}
</Story>
