<script module lang="ts">
	import { nextCycleTick } from '@punya/domain';
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { expect, waitFor } from 'storybook/test';
	import type { CommanderSettings } from '../commander/settings.ts';
	import { storeWith } from '../testing/fakes.ts';
	import { selectOption } from '../testing/pointer.ts';
	import HeaderStrip from './HeaderStrip.svelte';

	const { Story } = defineMeta({
		title: 'Commander/Header strip',
		component: HeaderStrip,
		beforeEach: () => {
			moving.time = new Date(TICK.getTime() - 2000);
			for (const store of [CONTEXT, TICKING, SWITCHING, INCOMPLETE]) store.reset();
		}
	});

	const SET_UP: CommanderSettings = {
		version: 1,
		pledgedPower: 'Archon Delaine',
		referenceSystem: { name: 'Harma', x: -99.3, y: -100.9, z: 20.4 },
		shipProfiles: [
			{ id: 'a', name: 'Fer-de-Lance', landingPad: 'M', cargoCapacity: 4, jumpRangeLy: 14 },
			{ id: 'b', name: 'Python Mk II', landingPad: 'M', cargoCapacity: 64, jumpRangeLy: 19 }
		],
		activeShipProfileId: 'b'
	};

	/** 6 days, 4 hours, 12 minutes and 9 seconds before a Cycle tick. */
	const TICK = nextCycleTick(new Date('2026-12-13T12:00:00Z'));
	const FIXED = new Date(TICK.getTime() - ((6 * 24 + 4) * 3600 + 12 * 60 + 9) * 1000);

	/** A clock the story moves by hand. */
	const moving = { time: new Date(TICK.getTime() - 2000) };

	/** A colour as the browser resolves it, such as `var(--power-yuri-grom)`. */
	function resolved(colour: string) {
		const probe = document.createElement('span');
		probe.style.color = colour;
		document.body.appendChild(probe);
		const value = getComputedStyle(probe).color;
		probe.remove();
		return value;
	}

	const CONTEXT = storeWith(SET_UP);
	const TICKING = storeWith(SET_UP);
	const SWITCHING = storeWith(SET_UP);
	const INCOMPLETE = storeWith({ version: 1, shipProfiles: [] });
</script>

<Story
	name="The commander's context"
	args={{ store: CONTEXT, now: () => FIXED }}
	play={async ({ canvas }) => {
		const header = canvas.getByRole('banner');
		await expect(canvas.getByRole('combobox', { name: 'Pledged Power' })).toHaveValue(
			'Archon Delaine'
		);
		await expect(canvas.getByRole('img', { name: 'Archon Delaine insignia' })).toBeVisible();
		await expect(getComputedStyle(header).borderBottomColor).toBe(
			resolved('var(--power-archon-delaine)')
		);
		await expect(header).toHaveTextContent('Harma');
		await expect(header).toHaveTextContent('Python Mk II');
		const countdown = header.querySelector('time')!;
		await expect(countdown).toHaveTextContent('6D 04:12:09');
		await expect(countdown).toHaveAttribute('datetime', TICK.toISOString());
	}}
/>

<Story
	name="The countdown passes the tick"
	args={{ store: TICKING, now: () => moving.time, refreshMs: 10 }}
	play={async ({ canvas }) => {
		const countdown = canvas.getByRole('banner').querySelector('time')!;
		await expect(countdown).toHaveTextContent('00:00:02');
		moving.time = new Date(TICK.getTime() + 1000);
		await waitFor(() => expect(countdown).toHaveTextContent('6D 23:59:59'));
		await expect(countdown).toHaveAttribute(
			'datetime',
			new Date(TICK.getTime() + 7 * 86_400_000).toISOString()
		);
	}}
/>

<Story
	name="Switching Power from the header"
	args={{ store: SWITCHING, now: () => FIXED }}
	play={async ({ canvas }) => {
		await selectOption(canvas.getByRole('combobox', { name: 'Pledged Power' }), 'Yuri Grom');
		await expect(SWITCHING.settings.pledgedPower).toBe('Yuri Grom');
		await expect(canvas.getByRole('img', { name: 'Yuri Grom insignia' })).toBeVisible();
		await expect(getComputedStyle(canvas.getByRole('banner')).borderBottomColor).toBe(
			resolved('var(--power-yuri-grom)')
		);
	}}
/>

<Story
	name="Incomplete settings"
	args={{ store: INCOMPLETE, now: () => FIXED }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('combobox', { name: 'Pledged Power' })).toHaveValue('');
		await expect(canvas.queryByRole('img')).toBeNull();
		await expect(canvas.getByRole('link', { name: 'Set Reference System' })).toHaveAttribute(
			'href',
			'/#commander'
		);
		await expect(canvas.getByRole('link', { name: 'Add a ship' })).toHaveAttribute(
			'href',
			'/#commander'
		);
	}}
/>
