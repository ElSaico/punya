<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import { POWERS } from '@punya/domain';
	import Identity from './Identity.svelte';
	import { elementContrast } from './contrast.ts';

	const { Story } = defineMeta({
		title: 'Design system/Identity',
		component: Identity,
		parameters: { layout: 'fullscreen' }
	});
</script>

<Story
	name="Identity"
	play={async ({ canvas, canvasElement }) => {
		await expect(canvas.getByRole('heading', { level: 1, name: 'Punya identity' })).toBeVisible();

		for (const power of POWERS) {
			await expect(canvas.getByRole('img', { name: `${power} insignia` })).toBeVisible();
		}

		const samples = [...canvasElement.querySelectorAll<HTMLElement>('[data-pair]')];
		// 4 text tokens × 3 surfaces, hover, 2 active, 2 unavailable, 3 borders, 12 Powers × 3 surfaces.
		await expect(samples).toHaveLength(12 + 1 + 2 + 2 + 3 + 36);
		const failures = samples
			.map((sample) => ({
				pair: sample.dataset.pair,
				ratio: elementContrast(sample),
				min: Number(sample.dataset.min)
			}))
			.filter(({ ratio, min }) => !(ratio >= min));
		await expect(failures).toEqual([]);
	}}
/>
