<!--
	The Reference System field (V1-11-01): a combobox suggesting stored systems by prefix (REF-01).
	A choice, or a typed name confirmed with Enter, is resolved by the API (REF-02) and only then
	passed on; when it cannot be resolved, the field says why and the saved value stays.
-->
<script lang="ts">
	import { getSystemLookup } from '../api/context.ts';
	import type { SystemLookup } from '../api/client.ts';
	import type { ReferenceSystem } from '../commander/settings.ts';
	import TextInput from './TextInput.svelte';

	interface Props {
		value?: ReferenceSystem | undefined;
		onchange: (system: ReferenceSystem) => void;
		/** Defaults to the client a parent set in context. */
		api?: SystemLookup;
		/** How long typing must pause before suggestions are fetched. */
		debounceMs?: number;
	}

	let { value, onchange, api = getSystemLookup(), debounceMs = 200 }: Props = $props();

	const id = $props.id();
	const listId = `${id}-suggestions`;
	const optionId = (index: number) => `${id}-option-${index}`;

	// Shows the saved system, including when it changes elsewhere (an import); typing overrides it.
	let text = $derived(value?.name ?? '');
	let suggestions: ReferenceSystem[] = $state([]);
	let open = $state(false);
	let active = $state(-1);
	let message = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;
	let request: AbortController | undefined;

	function cancelSuggestions() {
		clearTimeout(timer);
		request?.abort();
	}

	function oninput() {
		message = '';
		active = -1;
		cancelSuggestions();
		const prefix = text.trim();
		if (prefix.length < 2) {
			suggestions = [];
			open = false;
			return;
		}
		timer = setTimeout(() => void suggest(prefix), debounceMs);
	}

	async function suggest(prefix: string) {
		const controller = new AbortController();
		request = controller;
		const found = await api.suggestSystems(prefix, controller.signal);
		if (controller.signal.aborted) return;
		suggestions = found;
		open = found.length > 0;
	}

	async function choose(name: string) {
		cancelSuggestions();
		open = false;
		active = -1;
		message = '';
		const resolution = await api.resolveSystem(name);
		if (resolution.ok) {
			text = resolution.system.name;
			onchange(resolution.system);
		} else {
			message =
				resolution.reason === 'not-found'
					? `No system named ${name} was found.`
					: 'Punya could not be reached. Try again in a moment.';
		}
	}

	function onkeydown(event: KeyboardEvent) {
		const count = suggestions.length;
		if (event.key === 'ArrowDown' && count > 0) {
			event.preventDefault();
			open = true;
			active = (active + 1) % count;
		} else if (event.key === 'ArrowUp' && count > 0) {
			event.preventDefault();
			open = true;
			active = (active - 1 + count) % count;
		} else if (event.key === 'Enter') {
			event.preventDefault();
			const picked = open && active >= 0 ? suggestions[active]?.name : text.trim();
			if (picked) void choose(picked);
		} else if (event.key === 'Escape' && open) {
			event.preventDefault();
			open = false;
			active = -1;
		}
	}
</script>

<div class="combobox">
	<TextInput
		label="Reference System"
		bind:value={text}
		role="combobox"
		autocomplete="off"
		spellcheck="false"
		aria-autocomplete="list"
		aria-expanded={open}
		aria-controls={listId}
		aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
		{oninput}
		{onkeydown}
		onblur={() => (open = false)}
	/>
	<ul id={listId} role="listbox" aria-label="Suggested systems" hidden={!open}>
		{#each suggestions as system, index (system.name)}
			<!-- The combobox handles the keyboard for its options, as the ARIA pattern asks. -->
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<li
				id={optionId(index)}
				role="option"
				aria-selected={index === active}
				onmousedown={(event) => event.preventDefault()}
				onclick={() => choose(system.name)}
			>
				{system.name}
			</li>
		{/each}
	</ul>
	<p class="message" role="status">{message}</p>
</div>

<style>
	.combobox {
		position: relative;
		display: grid;
		gap: 0.25rem;
	}
	[role='listbox'] {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		z-index: 1;
		margin: 0;
		padding: 0;
		list-style: none;
		background: var(--color-surface-raised);
		border: 1px solid var(--color-accent);
		border-top: none;
		max-height: 16rem;
		overflow-y: auto;
	}
	[role='listbox'][hidden] {
		display: none;
	}
	[role='option'] {
		padding: 0.375rem 0.75rem;
		color: var(--color-text-strong);
		cursor: pointer;
	}
	[role='option'][aria-selected='true'] {
		background: var(--color-active-fill);
		box-shadow: inset var(--active-bar) 0 0 var(--color-accent);
	}
	[role='option']:hover {
		background: var(--color-accent);
		color: var(--color-on-accent);
	}
	.message {
		margin: 0;
		min-height: 1lh;
		color: var(--color-text-muted);
	}
</style>
