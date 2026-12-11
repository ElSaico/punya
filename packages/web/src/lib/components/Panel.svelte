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
	.head {
		background: var(--color-surface-raised);
		color: var(--color-accent);
		border-bottom: 1px solid var(--color-line);
		padding: 0.5rem 1rem;
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
	}
	.body {
		padding: 1rem;
	}
</style>
