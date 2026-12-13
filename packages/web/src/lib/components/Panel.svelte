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
		background: var(--color-surface);
		color: var(--color-text);
		border: 1px solid var(--color-line);
		border-radius: 0;
	}
	/* Like the game's panel titles: accent capitals over a rule, with no fill. */
	.head {
		color: var(--color-accent);
		border-bottom: 1px solid var(--color-accent);
		margin: 0 1rem;
		padding: 0.75rem 0 0.375rem;
		font-family: var(--font-display);
		font-size: var(--text-heading);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
	}
	.body {
		padding: 1rem;
	}
</style>
