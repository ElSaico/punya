<!--
	The header on every page (V1-11-04): the Pledged Power, which can be switched here, with its
	insignia and accent; the Reference System; the active Ship Profile; and the countdown to the
	next Cycle tick. A missing setting links to the Commander panel.
-->
<script lang="ts">
	import { POWERS, nextCycleTick, type Power } from '@punya/domain';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import type { CommanderStore } from '../commander/commander.svelte.ts';
	import { getCommander } from '../commander/context.ts';
	import { formatCountdown } from '../format.ts';
	import { powerSlug } from '../powers.ts';
	import Insignia from './Insignia.svelte';

	interface Props {
		/** Defaults to the store a parent set in context. */
		store?: CommanderStore;
		/** The clock; stories pass one they can move. */
		now?: () => Date;
		/** How often the countdown reads the clock. */
		refreshMs?: number;
	}

	let { store = getCommander(), now = () => new Date(), refreshMs = 1000 }: Props = $props();
	const id = $props.id();

	const settings = $derived(store.settings);
	const power = $derived(settings.pledgedPower);

	// Read once here; the timer reads the clock from then on.
	let current = $state(untrack(() => now()));
	$effect(() => {
		const timer = setInterval(() => (current = now()), refreshMs);
		return () => clearInterval(timer);
	});
	const tick = $derived(nextCycleTick(current));

	function choosePower(value: string) {
		const chosen = POWERS.find((known) => known === value);
		if (chosen !== undefined) store.replace({ ...settings, pledgedPower: chosen });
	}

	const accent = (chosen: Power | undefined) =>
		chosen ? `var(--power-${powerSlug(chosen)})` : undefined;
</script>

<header class="strip" style:--accent={accent(power)}>
	<div class="item power">
		{#if power}<Insignia {power} size="2rem" />{/if}
		<div class="stack">
			<label class="label" for="{id}-power">Pledged Power</label>
			<select
				id="{id}-power"
				value={power ?? ''}
				onchange={(event) => choosePower(event.currentTarget.value)}
			>
				{#if !power}<option value="" disabled>Pick a Power</option>{/if}
				{#each POWERS as known (known)}
					<option value={known}>{known}</option>
				{/each}
			</select>
		</div>
	</div>

	<div class="item stack">
		<span class="label">Reference System</span>
		{#if settings.referenceSystem}
			<span class="value">{settings.referenceSystem.name}</span>
		{:else}
			<span class="unset">
				Not set · <a href="{resolve('/')}#commander">Set Reference System</a>
			</span>
		{/if}
	</div>

	<div class="item stack">
		<span class="label">Ship</span>
		{#if store.activeShipProfile}
			<span class="value">{store.activeShipProfile.name}</span>
		{:else}
			<span class="unset">Not set · <a href="{resolve('/')}#commander">Add a ship</a></span>
		{/if}
	</div>

	<div class="item stack">
		<span class="label">Next Cycle tick</span>
		<time class="countdown" datetime={tick.toISOString()}>
			{formatCountdown(tick.getTime() - current.getTime())}
		</time>
	</div>
</header>

<style>
	.strip {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem 2rem;
		padding: 0.75rem 1rem;
		background: var(--color-surface);
		border-bottom: 2px solid var(--accent, var(--color-line));
	}
	.item {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.stack {
		display: grid;
		gap: 0.125rem;
		justify-items: start;
	}
	.label {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.value {
		color: var(--color-text-strong);
	}
	.unset {
		color: var(--color-text-muted);
	}
	a {
		color: var(--accent, var(--color-accent));
	}
	select {
		font-family: var(--font-body);
		font-size: var(--text-body);
		background: var(--color-surface-raised);
		color: var(--color-text-strong);
		border: 1px solid var(--accent, var(--color-accent));
		border-radius: 0;
		padding: 0.25rem 0.5rem;
	}
	select:focus-visible {
		outline: none;
		box-shadow: var(--glow) var(--accent, var(--color-accent));
	}
	.countdown {
		font-family: var(--font-readout);
		color: var(--color-text-strong);
	}
</style>
