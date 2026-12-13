<!--
	Export and import of the commander's settings (V1-11-02). An import replaces every setting, so
	it asks first; a file that is not valid settings changes nothing.
-->
<script lang="ts">
	import type { CommanderStore } from '../commander/commander.svelte.ts';
	import { getCommander } from '../commander/context.ts';
	import type { CommanderSettings } from '../commander/settings.ts';
	import {
		EXPORT_FILE_NAME,
		exportSettings,
		readSettingsFile,
		type ImportResult
	} from '../commander/transfer.ts';
	import Button from './Button.svelte';

	interface Props {
		/** Defaults to the store a parent set in context. */
		store?: CommanderStore;
		/** Hands the exported file to the commander; defaults to a browser download. */
		saveFile?: (file: Blob, name: string) => void;
	}

	let { store = getCommander(), saveFile = download }: Props = $props();
	const id = $props.id();

	let picker: HTMLInputElement | undefined = $state();
	let dialog: HTMLDialogElement | undefined = $state();
	let pending: CommanderSettings | undefined = $state();
	let message = $state('');

	const PROBLEMS: Record<Exclude<ImportResult, { ok: true }>['reason'], string> = {
		'too-large': 'That file is too large to be Punya settings. Nothing changed.',
		invalid: 'That file could not be read as Punya settings. Nothing changed.'
	};

	function download(file: Blob, name: string) {
		const url = URL.createObjectURL(file);
		const link = document.createElement('a');
		link.href = url;
		link.download = name;
		link.click();
		setTimeout(() => URL.revokeObjectURL(url));
	}

	async function onpick() {
		const file = picker?.files?.[0];
		if (picker) picker.value = ''; // So choosing the same file again still counts.
		if (file === undefined) return;
		message = '';
		const result = await readSettingsFile(file);
		if (!result.ok) {
			message = PROBLEMS[result.reason];
			return;
		}
		pending = result.settings;
		dialog?.showModal();
	}

	function confirm() {
		if (pending !== undefined) store.replace(pending);
		message = 'Settings imported.';
		dialog?.close();
	}

	// Cancel, Escape and confirming all end here.
	function onclose() {
		pending = undefined;
	}
</script>

<div class="transfer">
	<div class="actions">
		<Button onclick={() => saveFile(exportSettings(store.settings), EXPORT_FILE_NAME)}>
			Export settings
		</Button>
		<Button onclick={() => picker?.click()}>Import settings</Button>
		<input
			bind:this={picker}
			type="file"
			accept="application/json,.json"
			aria-label="Settings file to import"
			hidden
			onchange={onpick}
		/>
	</div>
	<p class="message" role="status">{message}</p>

	<dialog bind:this={dialog} aria-labelledby="{id}-title" {onclose}>
		<h2 id="{id}-title">Replace your settings?</h2>
		<p>
			Importing replaces your Pledged Power, Reference System, rank and every Ship Profile with the
			file's.
		</p>
		<div class="actions">
			<Button onclick={confirm}>Replace settings</Button>
			<Button onclick={() => dialog?.close()}>Cancel</Button>
		</div>
	</dialog>
</div>

<style>
	.transfer {
		display: grid;
		gap: 0.5rem;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.message {
		margin: 0;
		min-height: 1lh;
		color: var(--color-text-muted);
	}
	dialog {
		background: var(--color-surface);
		color: var(--color-text);
		border: 1px solid var(--color-accent);
		border-radius: 0;
		padding: 1.25rem;
		max-width: 28rem;
	}
	dialog::backdrop {
		background: oklch(0 0 0 / 0.6);
	}
	h2 {
		margin: 0 0 0.75rem;
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-accent);
	}
	p {
		margin: 0 0 1rem;
	}
</style>
