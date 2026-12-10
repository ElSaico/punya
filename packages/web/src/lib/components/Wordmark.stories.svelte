<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect } from 'storybook/test';
	import Wordmark from './Wordmark.svelte';

	const { Story } = defineMeta({
		title: 'Brand/Wordmark',
		component: Wordmark
	});
</script>

<Story
	name="Plain"
	play={async ({ canvas }) => {
		await expect(canvas.getByText('Punya')).toBeVisible();
	}}
/>
<Story
	name="With tagline"
	args={{ tagline: 'Powerplay opportunities' }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText('Punya')).toBeVisible();
		await expect(canvas.getByText('Powerplay opportunities')).toBeVisible();
	}}
/>
