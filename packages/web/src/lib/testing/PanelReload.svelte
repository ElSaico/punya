<!--
	The Commander panel over storage that outlives it: "Reload page" builds a fresh store and panel
	from what was stored, as reloading the site does.
-->
<script lang="ts">
	import type { SystemLookup } from '../api/client.ts';
	import { CommanderStore, type SettingsStorage } from '../commander/commander.svelte.ts';
	import Button from '../components/Button.svelte';
	import CommanderPanel from '../components/CommanderPanel.svelte';

	interface Props {
		storage: SettingsStorage;
		api: SystemLookup;
		newId: () => string;
	}

	let { storage, api, newId }: Props = $props();
	// Storage outlives the panel by design: each reload reads it afresh.
	const load = () => new CommanderStore(storage);
	let store = $state.raw(load());
</script>

<Button onclick={() => (store = load())}>Reload page</Button>
{#key store}
	<CommanderPanel {store} {api} {newId} />
{/key}
