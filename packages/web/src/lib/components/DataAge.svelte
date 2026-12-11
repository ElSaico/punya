<script lang="ts">
	import type { DataAge } from '@punya/domain';
	import { formatAge, inputLabel, isoDuration } from '../format.ts';

	interface Props {
		age: DataAge;
	}

	let { age }: Props = $props();
	const id = $props.id();
	let open = $state(false);

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') open = false;
	}
</script>

<span class="data-age">
	<button
		type="button"
		class="trigger"
		aria-describedby="{id}-inputs"
		onfocus={() => (open = true)}
		onblur={() => (open = false)}
		onmouseenter={() => (open = true)}
		onmouseleave={() => (open = false)}
		{onkeydown}
	>
		<time datetime={isoDuration(age.ageMs)}>{formatAge(age.ageMs)}</time>
		{#if age.previousCycle}<span class="previous">Prev. Cycle</span>{/if}
	</button>
	<span id="{id}-inputs" role="tooltip" class="tooltip" hidden={!open}>
		<span class="tooltip-title">Data age by input</span>
		<span class="inputs">
			{#each age.inputs as input (input.input)}
				<span class="input">
					<span class="name">{inputLabel(input.input)}</span>
					<time datetime={isoDuration(input.ageMs)}>{formatAge(input.ageMs)}</time>
					{#if input.previousCycle}<span class="previous">Prev. Cycle</span>{/if}
				</span>
			{/each}
		</span>
	</span>
</span>

<style>
	.data-age {
		position: relative;
		display: inline-block;
	}
	.trigger {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		background: none;
		border: 1px solid transparent;
		border-radius: 0;
		padding: 0.125rem 0.25rem;
		color: var(--color-accent);
		cursor: help;
	}
	.trigger:hover {
		background: var(--color-accent);
		color: var(--color-on-accent);
		box-shadow: var(--glow) var(--color-accent);
	}
	.trigger:focus-visible {
		outline: none;
		border-color: var(--color-accent);
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent);
	}
	time {
		font-family: var(--font-readout);
		white-space: nowrap;
		font-size: var(--text-readout);
	}
	.previous {
		font-family: var(--font-display);
		font-size: 0.75rem;
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		border: 1px solid currentColor;
		padding: 0 0.25rem;
	}
	.tooltip {
		position: absolute;
		z-index: 10;
		top: calc(100% + 0.25rem);
		left: 0;
		min-width: 16rem;
		display: grid;
		gap: 0.375rem;
		padding: 0.5rem 0.75rem;
		background: var(--color-surface-raised);
		color: var(--color-text);
		border: 1px solid var(--color-accent);
		border-radius: 0;
	}
	.tooltip[hidden] {
		display: none;
	}
	.tooltip-title {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-accent);
	}
	.inputs {
		display: grid;
		gap: 0.25rem;
	}
	.input {
		display: grid;
		grid-template-columns: 1fr auto auto;
		gap: 0.75rem;
		align-items: center;
	}
	.input time {
		color: var(--color-accent);
	}
	.input .previous {
		color: var(--color-text-muted);
	}
</style>
