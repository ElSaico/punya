<!--
	The home page's tile board (V1-11-03): one tile per v1 Activity, listing the Operations it serves
	for the Pledged Power. Shown unavailable until the Activity pages exist.
-->
<script lang="ts">
	import { ACTIVITY_NAMES, V1_ACTIVITIES, operationsFor } from '@punya/domain';
	import type { CommanderStore } from '../commander/commander.svelte.ts';
	import { getCommander } from '../commander/context.ts';
	import Tile from './Tile.svelte';

	interface Props {
		/** Defaults to the store a parent set in context. */
		store?: CommanderStore;
	}

	let { store = getCommander() }: Props = $props();
	const id = $props.id();
	const power = $derived(store.settings.pledgedPower);
</script>

{#if power}
	<section class="board" aria-labelledby="{id}-title">
		<h2 id="{id}-title">Activities</h2>
		<p class="note">Opportunity pages for each Activity are on their way.</p>
		<div class="tiles">
			{#each V1_ACTIVITIES as activity (activity)}
				<Tile
					title={ACTIVITY_NAMES[activity]}
					subtitle={operationsFor(activity, power).join(' · ')}
					disabled
				/>
			{/each}
		</div>
	</section>
{/if}

<style>
	.board {
		display: grid;
		gap: 0.75rem;
	}
	h2 {
		margin: 0;
		font-family: var(--font-display);
		font-size: var(--text-label);
		font-weight: normal;
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.note {
		margin: 0;
		color: var(--color-text-muted);
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: 0.75rem;
	}
</style>
