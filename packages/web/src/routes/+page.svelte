<script lang="ts">
	import CommanderPanel from '#lib/components/CommanderPanel.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
</script>

<main>
	<Wordmark tagline="Powerplay opportunities" />
	<div id="commander"><CommanderPanel /></div>
</main>

<style>
	main {
		display: grid;
		gap: 2rem;
		max-width: 72rem;
		margin: 0 auto;
		padding: 2rem 1rem;
	}
</style>
