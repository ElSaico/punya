<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import { POWERS } from '@punya/domain';
	import { powerSlug } from '../powers.ts';
	import { elementContrast } from '../theme/contrast.ts';
	import { colourOf, variableColour } from '../theme/testing.ts';
	import Badge from './Badge.svelte';
	import Insignia from './Insignia.svelte';

	const { Story } = defineMeta({ title: 'Powers/Insignia and badges' });

	/** The URL inside a computed `mask-image: url("…")`. */
	function maskUrl(element: Element): string {
		const match = /url\("?([^")]+)"?\)/.exec(getComputedStyle(element).maskImage);
		return match?.[1] ?? '';
	}
</script>

<Story
	name="Every Power"
	play={async ({ canvas }) => {
		for (const power of POWERS) {
			const insignia = canvas.getByRole('img', { name: `${power} insignia` });
			await expect(insignia).toBeVisible();
			const accent = variableColour(`--power-${powerSlug(power)}`);
			await expect(colourOf(insignia, 'borderTopColor')).toBe(accent);

			const artwork = insignia.firstElementChild!;
			await expect(colourOf(artwork, 'backgroundColor')).toBe(accent);
			const url = new URL(maskUrl(artwork), location.href);
			await expect(url.origin).toBe(location.origin);
			await expect(url.pathname).toContain(powerSlug(power));
			const response = await fetch(url);
			await expect(response.ok).toBe(true);
			await expect(await response.text()).toMatch(/<svg[\s>]/);
		}
	}}
>
	{#snippet template()}
		<div style="display: flex; flex-wrap: wrap; gap: 1rem">
			{#each POWERS as power (power)}
				<Insignia {power} framed />
			{/each}
		</div>
	{/snippet}
</Story>

<Story
	name="Power badge"
	play={async ({ canvas }) => {
		const badge = canvas.getByText('Denton Patreus');
		const accent = variableColour('--power-denton-patreus');
		await expect(colourOf(badge)).toBe(accent);
		await expect(colourOf(badge, 'borderTopColor')).toBe(accent);
		await expect(elementContrast(badge)).toBeGreaterThanOrEqual(4.5);
	}}
>
	{#snippet template()}<Badge power="Denton Patreus">Denton Patreus</Badge>{/snippet}
</Story>
