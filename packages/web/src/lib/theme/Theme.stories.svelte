<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import Badge from '../components/Badge.svelte';
	import Button from '../components/Button.svelte';
	import Panel from '../components/Panel.svelte';
	import { colourOf, settle } from './testing.ts';

	const { Story } = defineMeta({ title: 'Design system/Theme' });

	const PROPERTIES = ['borderTopColor', 'color', 'backgroundColor'] as const;

	function coloursOf(elements: Element[]): string[] {
		// No fill is not a theme colour, so a transparent property has nothing to recolour.
		return elements.flatMap((element) =>
			PROPERTIES.filter((p) => getComputedStyle(element)[p] !== 'rgba(0, 0, 0, 0)').map((p) =>
				colourOf(element, p)
			)
		);
	}
</script>

<Story
	name="Hue drives every colour"
	play={async ({ canvas }) => {
		const elements = [
			canvas.getByRole('region', { name: 'Sample panel' }),
			canvas.getByRole('button', { name: 'Search' }),
			canvas.getByText('Pledged')
		];
		const before = coloursOf(elements);
		const root = document.documentElement;
		root.style.setProperty('--hue', '200');
		try {
			await settle();
			const after = coloursOf(elements);
			const unchanged = after
				.map((colour, i) => ({ colour, i }))
				.filter(({ colour, i }) => colour === before[i]);
			await expect(unchanged).toEqual([]);
		} finally {
			root.style.removeProperty('--hue');
		}
	}}
>
	{#snippet template()}
		<Panel title="Sample panel">
			<Button>Search</Button>
			<Badge>Pledged</Badge>
		</Panel>
	{/snippet}
</Story>

<Story
	name="Fonts from Punya's origin"
	play={async ({ canvas }) => {
		const family = (element: Element) =>
			getComputedStyle(element).fontFamily.replaceAll('"', '').split(',')[0]?.trim();
		await expect(family(canvas.getByText(/Kill wanted ships/))).toBe('Sintony');
		await expect(family(canvas.getByRole('heading', { name: 'Bounty hunting' }))).toBe('Euro Caps');
		await expect(family(canvas.getByText('2H 14M AGO'))).toBe('Telegrama');

		await document.fonts.ready;
		const loaded = new Set(
			[...document.fonts].filter((face) => face.status === 'loaded').map((face) => face.family)
		);
		for (const name of ['Sintony', 'Euro Caps', 'Telegrama']) {
			await expect(loaded.has(name) || loaded.has(`"${name}"`)).toBe(true);
		}

		const fontRequests = performance
			.getEntriesByType('resource')
			.map((entry) => entry.name)
			.filter((url) => /\.(woff2?|ttf|otf)(\?|$)/.test(url) || url.includes('fonts.g'));
		await expect(fontRequests.length).toBeGreaterThanOrEqual(3);
		await expect(fontRequests.filter((url) => new URL(url).origin !== location.origin)).toEqual([]);
	}}
>
	{#snippet template()}
		<h2>Bounty hunting</h2>
		<p>Kill wanted ships in the system. Merits are awarded with each kill.</p>
		<time datetime="PT2H14M">2H 14M AGO</time>
	{/snippet}
</Story>
