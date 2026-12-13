<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'class' | 'value'> {
		label: string;
		value?: string;
		/** The input's width, in any CSS length, for values with a known size such as numbers. */
		width?: string;
	}

	let { label, value = $bindable(''), width, type = 'text', ...rest }: Props = $props();
	const id = $props.id();
</script>

<div class="field">
	<label for={id}>{label}</label>
	<input {id} class="input" style:width {type} bind:value {...rest} />
</div>

<style>
	.field {
		display: grid;
		gap: 0.25rem;
	}
	label {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.input {
		font-family: var(--font-body);
		font-size: var(--text-body);
		background: var(--color-surface-raised);
		color: var(--color-text-strong);
		border: 1px solid var(--color-accent);
		border-radius: 0;
		padding: 0.5rem 0.75rem;
	}
	.input::placeholder {
		color: var(--color-text-muted);
	}
	.input:hover {
		background: var(--color-accent);
		color: var(--color-on-accent);
		box-shadow: var(--glow) var(--color-accent);
	}
	.input:hover::placeholder {
		color: var(--color-on-accent);
	}
	/* While typing, focus wins over hover so the text stays readable. */
	.input:focus-visible,
	.input:focus-visible:hover {
		outline: none;
		background: var(--color-surface-raised);
		color: var(--color-text-strong);
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent);
	}
	.input:disabled {
		background: var(--color-disabled);
		color: var(--color-disabled-text);
		border-color: var(--color-disabled);
		box-shadow: none;
		cursor: not-allowed;
	}
	.input:disabled:hover {
		background: var(--color-disabled-text);
		color: var(--color-disabled);
	}
</style>
