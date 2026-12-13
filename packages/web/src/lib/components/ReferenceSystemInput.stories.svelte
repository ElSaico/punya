<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, fn, waitFor } from 'storybook/test';
	import type { Resolution, SystemLookup } from '../api/client.ts';
	import type { ReferenceSystem } from '../commander/settings.ts';
	import { keyboard, tab } from '../testing/pointer.ts';
	import ReferenceSystemInput from './ReferenceSystemInput.svelte';

	const { Story } = defineMeta({
		title: 'Commander/Reference System',
		component: ReferenceSystemInput
	});

	const KNOWN: ReferenceSystem[] = [
		{ name: 'Sol', x: 0, y: 0, z: 0 },
		{ name: 'Sothis', x: -352.8, y: 10.5, z: -346.3 },
		{ name: 'Colonia', x: -9530.5, y: -910.3, z: 19808.1 }
	];

	/** Stands in for Punya's API: suggests and resolves from `KNOWN`, or is down. */
	function fakeApi(down = false): SystemLookup & { prefixes: string[] } {
		const prefixes: string[] = [];
		return {
			prefixes,
			suggestSystems(prefix) {
				prefixes.push(prefix);
				if (down) return Promise.resolve([]);
				const lower = prefix.toLowerCase();
				return Promise.resolve(KNOWN.filter(({ name }) => name.toLowerCase().startsWith(lower)));
			},
			resolveSystem(name): Promise<Resolution> {
				if (down) return Promise.resolve({ ok: false, reason: 'unreachable' });
				const system = KNOWN.find((known) => known.name.toLowerCase() === name.toLowerCase());
				return Promise.resolve(system ? { ok: true, system } : { ok: false, reason: 'not-found' });
			}
		};
	}

	/** Kept apart, so its story can check which prefixes it was asked about. */
	const QUIET_API = fakeApi();
</script>

<Story
	name="Suggestions by keyboard"
	args={{ api: fakeApi(), onchange: fn() }}
	play={async ({ canvas, args }) => {
		const input = canvas.getByRole('combobox', { name: 'Reference System' });
		await tab();
		await expect(input).toHaveFocus();
		await keyboard('So');
		const list = await canvas.findByRole('listbox', { name: 'Suggested systems' });
		await expect(input).toHaveAttribute('aria-expanded', 'true');
		const options = canvas.getAllByRole('option');
		await expect(options.map((option) => option.textContent?.trim())).toEqual(['Sol', 'Sothis']);

		await keyboard('{ArrowDown}{ArrowDown}');
		await expect(options[1]).toHaveAttribute('aria-selected', 'true');
		await expect(input).toHaveAttribute('aria-activedescendant', options[1]!.id);
		await keyboard('{Enter}');
		await waitFor(() => expect(args.onchange).toHaveBeenCalledWith(KNOWN[1]));
		await expect(input).toHaveValue('Sothis');
		await expect(list).not.toBeVisible();
	}}
/>

<Story
	name="Choosing with the pointer"
	args={{ api: fakeApi(), onchange: fn() }}
	play={async ({ canvas, args }) => {
		await tab();
		await keyboard('Col');
		const option = await canvas.findByRole('option', { name: 'Colonia' });
		option.click();
		await waitFor(() => expect(args.onchange).toHaveBeenCalledWith(KNOWN[2]));
	}}
/>

<Story
	name="Escape closes the suggestions"
	args={{ api: fakeApi(), onchange: fn() }}
	play={async ({ canvas }) => {
		const input = canvas.getByRole('combobox');
		await tab();
		await keyboard('So');
		await canvas.findByRole('listbox');
		await keyboard('{Escape}');
		await expect(input).toHaveAttribute('aria-expanded', 'false');
		await expect(input).toHaveValue('So');
	}}
/>

<Story
	name="One letter asks for nothing"
	args={{ api: QUIET_API, onchange: fn() }}
	play={async ({ canvas }) => {
		await tab();
		await keyboard('S');
		await new Promise((done) => setTimeout(done, 400));
		await expect(QUIET_API.prefixes).toEqual([]);
		await expect(canvas.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
	}}
/>

<Story
	name="An unknown system is not saved"
	args={{ api: fakeApi(), value: KNOWN[0], onchange: fn() }}
	play={async ({ canvas, args }) => {
		const input = canvas.getByRole('combobox');
		await expect(input).toHaveValue('Sol');
		await tab();
		await keyboard('{Control>}a{/Control}Nowhere{Enter}');
		await expect(await canvas.findByRole('status')).toHaveTextContent(
			'No system named Nowhere was found.'
		);
		await expect(args.onchange).not.toHaveBeenCalled();
		await expect(input).toHaveValue('Nowhere');
	}}
/>

<Story
	name="The API cannot be reached"
	args={{ api: fakeApi(true), value: KNOWN[0], onchange: fn() }}
	play={async ({ canvas, args }) => {
		await tab();
		await keyboard('{Control>}a{/Control}Sothis{Enter}');
		await waitFor(() =>
			expect(canvas.getByRole('status')).toHaveTextContent('Punya could not be reached.')
		);
		await expect(args.onchange).not.toHaveBeenCalled();
	}}
/>
