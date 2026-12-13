/** Hands the API client down the component tree, so stories can stand in a fake one. */
import { getContext, setContext } from 'svelte';
import type { SystemLookup } from './client.ts';

const KEY = Symbol('punya.api');

export function setSystemLookup(api: SystemLookup): void {
	setContext(KEY, api);
}

export function getSystemLookup(): SystemLookup {
	const api = getContext<SystemLookup | undefined>(KEY);
	if (api === undefined) throw new Error('No API client: call setSystemLookup in a parent');
	return api;
}
