<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { hover, unhover, tab, keyboard } from '../testing/pointer.ts';
	import { expect } from 'storybook/test';
	import type { DataAge as Age } from '@punya/domain';
	import DataAge from './DataAge.svelte';

	const { Story } = defineMeta({ title: 'Values/Data Age', component: DataAge });

	const MINUTE = 60_000;
	const NOW = Date.parse('2026-12-11T19:00:00Z');
	function input(name: string, minutes: number, previousCycle = false) {
		return {
			input: name,
			observedAt: new Date(NOW - minutes * MINUTE).toISOString(),
			ageMs: minutes * MINUTE,
			previousCycle
		};
	}
	function age(inputs: ReturnType<typeof input>[]): Age {
		const oldest = inputs.reduce((a, b) => (b.ageMs > a.ageMs ? b : a));
		return {
			observedAt: oldest.observedAt,
			ageMs: oldest.ageMs,
			previousCycle: oldest.previousCycle,
			inputs
		};
	}

	const CURRENT = age([
		input('originMarket', 25),
		input('destinationMarket', 134),
		input('system', 50)
	]);
	const PREVIOUS = age([input('powerplayState', 40), input('hotspot', 4 * 24 * 60 + 90, true)]);
</script>

{#snippet template(args: { age: Age })}
	<DataAge {...args} />
{/snippet}

<Story
	name="Tooltip from the keyboard"
	args={{ age: CURRENT }}
	{template}
	play={async ({ canvas }) => {
		const trigger = canvas.getByRole('button', { name: /2H 14M/ });
		const tooltip = canvas.getByRole('tooltip', { hidden: true });
		// Move the real pointer clear, so the tooltip starts closed.
		await unhover(trigger);
		await expect(tooltip).not.toBeVisible();

		await tab();
		await expect(trigger).toHaveFocus();
		await expect(tooltip).toBeVisible();
		await expect(trigger).toHaveAccessibleDescription(/Origin market/);
		const expected: [string, string][] = [
			['Origin market', '25M'],
			['Destination market', '2H 14M'],
			['System', '50M']
		];
		for (const [name, shown] of expected) {
			const line = canvas.getByText(name).closest('.input')!;
			await expect(line).toHaveTextContent(shown);
		}

		await keyboard('{Escape}');
		await expect(tooltip).not.toBeVisible();
		await expect(trigger).toHaveFocus();
	}}
/>

<Story
	name="Tooltip on hover"
	args={{ age: CURRENT }}
	{template}
	play={async ({ canvas }) => {
		const trigger = canvas.getByRole('button', { name: /2H 14M/ });
		const tooltip = canvas.getByRole('tooltip', { hidden: true });
		await hover(trigger);
		await expect(tooltip).toBeVisible();
		await unhover(trigger);
		await expect(tooltip).not.toBeVisible();
	}}
/>

<Story
	name="Previous Cycle"
	args={{ age: PREVIOUS }}
	{template}
	play={async ({ canvas }) => {
		const trigger = canvas.getByRole('button', { name: /4D 1H/ });
		await expect(trigger).toHaveTextContent(/Prev\. Cycle/i);
		await unhover(trigger);
		await tab();
		const hotspot = canvas.getByText('Hotspot').closest('.input')!;
		const state = canvas.getByText('Powerplay state').closest('.input')!;
		await expect(hotspot).toHaveTextContent(/Prev\. Cycle/i);
		await expect(state).not.toHaveTextContent(/Prev\. Cycle/i);
	}}
/>
