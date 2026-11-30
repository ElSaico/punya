<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import Wordmark from './Wordmark.svelte';

	const { Story } = defineMeta({
		title: 'Brand/Wordmark',
		component: Wordmark
	});
</script>

<Story name="Plain" />
<Story name="With tagline" args={{ tagline: 'Powerplay opportunities' }} />
