/** Hands the commander's store down the component tree, so the panel, header and tiles share it. */
import { getContext, setContext } from 'svelte';
import type { CommanderStore } from './commander.svelte.ts';

const KEY = Symbol('punya.commander');

export function setCommander(store: CommanderStore): void {
	setContext(KEY, store);
}

export function getCommander(): CommanderStore {
	const store = getContext<CommanderStore | undefined>(KEY);
	if (store === undefined) throw new Error('No commander store: call setCommander in a parent');
	return store;
}
