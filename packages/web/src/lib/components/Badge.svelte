<script lang="ts">
	import type { Power } from '@punya/domain';
	import type { Snippet } from 'svelte';
	import { powerSlug } from '../powers.ts';

	interface Props {
		/** Colours the badge in this Power's accent instead of the theme's. */
		power?: Power;
		children: Snippet;
	}

	let { power, children }: Props = $props();
</script>

<span class="badge" style:--accent={power ? `var(--power-${powerSlug(power)})` : undefined}>
	{@render children()}
</span>

<style>
	.badge {
		display: inline-block;
		font-family: var(--font-display);
		font-size: 0.75rem;
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		background: var(--color-surface);
		color: var(--accent, var(--color-accent));
		border: 1px solid var(--accent, var(--color-accent));
		border-radius: 0;
		padding: 0 0.375rem;
	}
</style>
