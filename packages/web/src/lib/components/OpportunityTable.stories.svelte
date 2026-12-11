<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, within } from 'storybook/test';
	import { OPPORTUNITIES } from './fixtures.ts';
	import OpportunityTable from './OpportunityTable.svelte';

	const { Story } = defineMeta({
		title: 'Opportunities/Table',
		component: OpportunityTable,
		args: { opportunities: OPPORTUNITIES, label: 'Opportunities' }
	});

	const HEADERS = [
		'Site or route',
		'System',
		'Operation',
		'Distance',
		'Merits',
		'Confidence',
		'Data age'
	];

	/** Text every Opportunity's view must carry, Site and Route alike. */
	const FIELDS = [
		[
			'Resource Extraction Site [High]',
			'NGC 1981 Sector ZU-Y d27',
			'Reinforcement',
			'12.4 ly',
			'1 jump',
			'~80–120',
			'High',
			'2H 14M'
		],
		[
			'Compromised Nav Beacon',
			'HIP 8762',
			'Acquisition',
			'Contested',
			'38.9 ly',
			'~120',
			'Low',
			'4D 1H',
			'Prev. Cycle'
		],
		[
			'Jameson Memorial',
			'Garriott Reach',
			'Shinrarta Dezhra',
			'Trapezium Sector AL-X c1-11',
			'Reinforcement',
			'52.1 ly',
			'3 jumps',
			'route 24.6 ly',
			'~0.3–0.4',
			'~230–300',
			'High',
			'2H 14M'
		]
	];

	function noHorizontalScroll(root: HTMLElement) {
		const page = document.documentElement;
		return page.scrollWidth <= page.clientWidth && root.scrollWidth <= root.clientWidth;
	}
</script>

{#snippet frame(width: number, args: { opportunities: typeof OPPORTUNITIES; label: string })}
	<div data-frame style:width="{width}px">
		<OpportunityTable {...args} />
	</div>
{/snippet}

<Story
	name="Narrow, 360 pixels"
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.queryByRole('table')).toBeNull();
		const cards = within(canvas.getByRole('list', { name: 'Opportunities' })).getAllByRole(
			'listitem'
		);
		await expect(cards).toHaveLength(3);
		for (const [i, fields] of FIELDS.entries()) {
			for (const text of fields) await expect(cards[i]).toHaveTextContent(text);
		}
		await expect(
			noHorizontalScroll(canvasElement.querySelector<HTMLElement>('[data-frame]')!)
		).toBe(true);
		for (const card of cards) await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
	}}
>
	{#snippet template(args)}{@render frame(360, args)}{/snippet}
</Story>

<Story
	name="Breakpoint, 599 pixels"
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('table')).toBeNull();
		await expect(canvas.getByRole('list', { name: 'Opportunities' })).toBeVisible();
	}}
>
	{#snippet template(args)}{@render frame(599, args)}{/snippet}
</Story>

<Story
	name="Wide, 1024 pixels"
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('list', { name: 'Opportunities' })).toBeNull();
		const table = canvas.getByRole('table', { name: 'Opportunities' });
		const headers = within(table)
			.getAllByRole('columnheader')
			.map((header) => header.textContent?.trim());
		await expect(headers).toEqual(HEADERS);
		const rows = within(table).getAllByRole('row').slice(1);
		await expect(rows).toHaveLength(3);
		for (const [i, fields] of FIELDS.entries()) {
			for (const text of fields) await expect(rows[i]).toHaveTextContent(text);
		}
	}}
>
	{#snippet template(args)}{@render frame(1024, args)}{/snippet}
</Story>
