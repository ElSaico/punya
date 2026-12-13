<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { createApiClient } from '#lib/api/client.ts';
	import { API_URL } from '#lib/api/config.ts';
	import { setSystemLookup } from '#lib/api/context.ts';
	import favicon from '#lib/assets/favicon.svg';
	import { CommanderStore } from '#lib/commander/commander.svelte.ts';
	import { setCommander } from '#lib/commander/context.ts';
	import { mustGoHome } from '#lib/commander/gate.ts';
	import HeaderStrip from '#lib/components/HeaderStrip.svelte';
	import '#lib/theme/theme.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// The server renders empty settings; the browser's stored ones arrive once the page is live.
	const commander = new CommanderStore();
	setCommander(commander);
	setSystemLookup(createApiClient(API_URL));

	// The gate waits for the stored settings, so a pledged commander is never turned away.
	let connected = $state(false);

	onMount(() => {
		try {
			commander.connect(localStorage);
		} catch {
			// Storage is blocked: the settings last for this visit only.
		}
		connected = true;
	});

	$effect(() => {
		if (!connected) return;
		if (mustGoHome(page.url.pathname, commander.settings)) {
			void goto(resolve('/'), { replaceState: true });
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<HeaderStrip />
{@render children()}
