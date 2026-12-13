<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		/** Shown in the header strip and naming the panel's region. */
		title?: string;
		children: Snippet;
	}

	let { title, children }: Props = $props();
</script>

<section class="panel" aria-label={title}>
	{#if title}<header class="head">{title}</header>{/if}
	<div class="body">{@render children()}</div>
</section>

<style>
	.panel {
		/* No fill: in the game, panels sit on the dark screen; only rows, tiles and buttons are filled. */
		background: none;
		color: var(--color-text);
		border: 1px solid var(--color-line);
		border-radius: 0;
	}
	/* Like the game's dialog titles, such as "Filters": white capitals over a dim rule. */
	.head {
		color: var(--color-text-strong);
		border-bottom: 1px solid var(--color-line);
		margin: 0 1rem;
		padding: 0.75rem 0 0.5rem;
		font-family: var(--font-display);
		font-size: var(--text-title);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
	}
	.body {
		padding: 1rem;
	}
</style>
