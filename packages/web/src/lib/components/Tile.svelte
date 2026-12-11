<script lang="ts">
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLButtonAttributes, 'class' | 'title' | 'children'> {
		title: string;
		subtitle?: string;
		/** Shown in the active style and reported as pressed. */
		selected?: boolean;
	}

	let { title, subtitle, selected = false, type = 'button', ...rest }: Props = $props();
</script>

<button class="tile" class:selected {type} aria-pressed={selected} {...rest}>
	<span class="title">{title}</span>
	{#if subtitle}<span class="subtitle">{subtitle}</span>{/if}
</button>

<style>
	.tile {
		display: grid;
		gap: 0.25rem;
		align-content: start;
		min-height: 6rem;
		padding: 1rem;
		text-align: left;
		background: var(--color-surface-raised);
		color: var(--color-accent);
		border: 1px solid transparent;
		border-radius: 0;
		cursor: pointer;
		transition:
			background-color 0.2s ease-in,
			box-shadow 0.2s ease-in,
			color 0.2s ease-in;
	}
	.title {
		font-family: var(--font-display);
		font-size: var(--text-heading);
		text-transform: uppercase;
	}
	.subtitle {
		font-family: var(--font-body);
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}
	.tile:hover {
		background: var(--color-accent);
		color: var(--color-on-accent);
		box-shadow: var(--glow) var(--color-accent);
	}
	.tile:hover .subtitle {
		color: var(--color-on-accent);
	}
	.tile.selected {
		background: var(--color-active-fill);
		color: var(--color-accent);
		box-shadow: inset calc(-1 * var(--active-bar)) 0 0 var(--color-accent);
	}
	.tile.selected .subtitle {
		color: var(--color-text);
	}
	.tile:focus-visible {
		outline: none;
		border-color: var(--color-accent);
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent);
	}
	/* Focus keeps the active bar of a selected or current control. */
	.tile.selected:focus-visible {
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent),
			inset calc(-1 * var(--active-bar)) 0 0 var(--color-accent);
	}
	.tile:disabled {
		background: var(--color-disabled);
		color: var(--color-disabled-text);
		box-shadow: none;
		cursor: not-allowed;
	}
	.tile:disabled .subtitle {
		color: var(--color-disabled-text);
	}
	.tile:disabled:hover {
		background: var(--color-disabled-text);
		color: var(--color-disabled);
	}
	.tile:disabled:hover .subtitle {
		color: var(--color-disabled);
	}
</style>
