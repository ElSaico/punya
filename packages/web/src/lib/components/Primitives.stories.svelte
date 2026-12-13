<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { hover, keyboard, realPointer, tab, unhover } from '../testing/pointer.ts';
	import { expect } from 'storybook/test';
	import Badge from './Badge.svelte';
	import Button from './Button.svelte';
	import Divider from './Divider.svelte';
	import Panel from './Panel.svelte';
	import TextInput from './TextInput.svelte';
	import Tile from './Tile.svelte';

	const { Story } = defineMeta({ title: 'Primitives/All' });

	let system = $state('');

	const colours = (element: Element) => {
		const { backgroundColor, color } = getComputedStyle(element);
		return { backgroundColor, color };
	};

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
	name="A panel has no fill"
	play={async ({ canvas }) => {
		const panel = canvas.getByRole('region', { name: 'Search' });
		await expect(getComputedStyle(panel).backgroundColor).toBe('rgba(0, 0, 0, 0)');
	}}
>
	{#snippet template()}
		<Panel title="Search"><p>Panels sit on the page, like the game's.</p></Panel>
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

<Story
	name="Text input on hover"
	play={async ({ canvas }) => {
		if (!realPointer) return; // CSS :hover needs the real pointer of the test runner.
		const input = canvas.getByRole('textbox', { name: 'Reference system' });
		const button = canvas.getByRole('button', { name: 'Find' });
		const field = colours(input);
		const idle = colours(button);

		await hover(input);
		await expect(colours(input)).toEqual(field);
		const glow = getComputedStyle(input).boxShadow;
		await expect(glow).not.toBe('none');
		await expect(glow).not.toContain('inset');

		// Buttons still fill with the accent, like the game's cursor highlight.
		await hover(button);
		await expect(colours(button)).not.toEqual(idle);
		await unhover(button);
	}}
>
	{#snippet template()}
		<TextInput label="Reference system" bind:value={system} />
		<Button>Find</Button>
	{/snippet}
</Story>

<Story
	name="Unavailable text input on hover"
	play={async ({ canvas }) => {
		if (!realPointer) return;
		const input = canvas.getByRole('textbox', { name: 'Reference system' });
		const grey = colours(input);
		await hover(input);
		await expect(colours(input)).toEqual(grey);
		await expect(getComputedStyle(input).boxShadow).toBe('none');
	}}
>
	{#snippet template()}
		<TextInput label="Reference system" value="Sol" disabled />
	{/snippet}
</Story>
