<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import Estimate from './Estimate.svelte';

	const { Story } = defineMeta({ title: 'Values/Estimate', component: Estimate });
</script>

<Story
	name="Equal bounds"
	args={{ range: { min: 120, max: 120 }, unit: 'per kill' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText('~120')).toBeVisible();
	}}
/>

<Story
	name="Range"
	args={{ range: { min: 80, max: 120 }, unit: 'per kill' }}
	play={async ({ canvas }) => {
		const value = canvas.getByText('~80–120');
		await expect(value).toBeVisible();
		await expect(getComputedStyle(value).fontFamily.replaceAll('"', '')).toMatch(/^Telegrama/);
	}}
/>
