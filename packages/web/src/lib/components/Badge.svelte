<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
	}

	let { children }: Props = $props();
</script>

<span class="badge">{@render children()}</span>

<style>
	.badge {
		display: inline-block;
		font-family: var(--font-display);
		font-size: 0.75rem;
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		background: var(--color-surface);
		color: var(--color-accent);
		border: 1px solid var(--color-accent);
		border-radius: 0;
		padding: 0 0.375rem;
	}
</style>
