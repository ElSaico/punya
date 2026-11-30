<script lang="ts">
	interface Props {
		/** Optional line shown under the name. */
		tagline?: string;
	}

	let { tagline }: Props = $props();
</script>

<div class="wordmark">
	<span class="name">Punya</span>
	{#if tagline}<span class="tagline">{tagline}</span>{/if}
</div>

<style>
	.wordmark {
		display: inline-flex;
		flex-direction: column;
		text-transform: uppercase;
	}
	.name {
		font-size: 2rem;
		letter-spacing: 0.1em;
	}
</style>
