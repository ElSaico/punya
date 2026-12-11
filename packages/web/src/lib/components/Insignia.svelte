<script lang="ts">
	import type { Power } from '@punya/domain';
	import { powerSlug } from '../powers.ts';

	/**
	 * Each Power's insignia, kept as a same-origin file. Jerome Archer's file is Zachary Hudson's
	 * EDAssets artwork; Nakato Kaine's is the Elite Dangerous Wiki's vector.
	 */
	const FILES = import.meta.glob<string>('../assets/insignia/*.svg', {
		eager: true,
		query: '?no-inline',
		import: 'default'
	});

	interface Props {
		power: Power;
		/** Edge length, in any CSS length. */
		size?: string;
		/** Draws a frame in the Power's accent around the insignia. */
		framed?: boolean;
	}

	let { power, size = '3rem', framed = false }: Props = $props();
	const slug = $derived(powerSlug(power));
	const url = $derived(FILES[`../assets/insignia/${slug}.svg`]);
</script>

<span
	class="insignia"
	class:framed
	role="img"
	aria-label="{power} insignia"
	style:--accent="var(--power-{slug})"
	style:--size={size}
>
	<span class="artwork" style:--src={`url("${url}")`}></span>
</span>

<style>
	.insignia {
		display: inline-grid;
		place-items: center;
		width: var(--size);
		height: var(--size);
	}
	.framed {
		border: 1px solid var(--accent);
		background: var(--color-surface);
		padding: 0.25rem;
		box-sizing: content-box;
	}
	.artwork {
		width: 100%;
		height: 100%;
		background: var(--accent);
		mask: var(--src) center / contain no-repeat;
	}
</style>
