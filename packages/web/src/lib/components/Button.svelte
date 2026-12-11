<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLButtonAttributes, 'class'> {
		/** Marks the button as the current one in its group, in the active style. */
		current?: boolean;
		children: Snippet;
	}

	let { current = false, type = 'button', children, ...rest }: Props = $props();
</script>

<button class="button" class:current {type} aria-current={current || undefined} {...rest}>
	{@render children()}
</button>

<style>
	.button {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		background: var(--color-surface-raised);
		color: var(--color-accent);
		border: 1px solid var(--color-accent);
		border-radius: 0;
		padding: 0.5rem 1.25rem;
		cursor: pointer;
		transition:
			background-color 0.2s ease-in,
			box-shadow 0.2s ease-in,
			color 0.2s ease-in;
	}
	.button:hover {
		background: var(--color-accent);
		color: var(--color-on-accent);
		box-shadow: var(--glow) var(--color-accent);
	}
	.button:active,
	.button.current {
		background: var(--color-active-fill);
		color: var(--color-accent);
		box-shadow: inset calc(-1 * var(--active-bar)) 0 0 var(--color-accent);
	}
	.button:focus-visible {
		outline: none;
		border-color: var(--color-accent);
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent);
	}
	/* Focus keeps the active bar of a selected or current control. */
	.button.current:focus-visible {
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent),
			inset calc(-1 * var(--active-bar)) 0 0 var(--color-accent);
	}
	.button:disabled {
		background: var(--color-disabled);
		color: var(--color-disabled-text);
		border-color: var(--color-disabled);
		box-shadow: none;
		cursor: not-allowed;
	}
	.button:disabled:hover {
		background: var(--color-disabled-text);
		color: var(--color-disabled);
		border-color: var(--color-disabled-text);
	}
</style>
