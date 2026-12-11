<script lang="ts">
	import type { MeritRange } from '@punya/domain';
	import { formatEstimate } from '../format.ts';

	interface Props {
		range: MeritRange;
		/** What one estimate counts, such as "per kill". */
		unit?: string;
	}

	let { range, unit }: Props = $props();
</script>

<span class="estimate">
	<span class="value">{formatEstimate(range)}</span>{#if unit}
		<span class="unit">{unit}</span>{/if}
</span>

<style>
	.value {
		font-family: var(--font-readout);
		font-size: var(--text-readout);
		color: var(--color-accent);
		font-variant-numeric: tabular-nums;
	}
	.unit {
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}
</style>
