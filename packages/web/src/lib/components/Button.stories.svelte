<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { hover, realPointer, unhover, tab, keyboard } from '../testing/pointer.ts';
	import { expect, fn, userEvent } from 'storybook/test';
	import { colourOf, settle, tokenColour } from '../theme/testing.ts';
	import Button from './Button.svelte';

	const { Story } = defineMeta({
		title: 'Primitives/Button',
		component: Button,
		args: { onclick: fn() }
	});
</script>

<Story
	name="From the keyboard"
	play={async ({ args, canvas }) => {
		const button = canvas.getByRole('button', { name: 'Search' });
		await tab();
		await expect(button).toHaveFocus();
		await settle();
		await expect(colourOf(button, 'borderTopColor')).toBe(tokenColour('accent'));
		await expect(getComputedStyle(button).boxShadow).toContain('inset');

		await keyboard('{Enter}');
		await expect(args.onclick).toHaveBeenCalledTimes(1);
		await keyboard('{Space}');
		await expect(args.onclick).toHaveBeenCalledTimes(2);
	}}
>
	{#snippet template(args)}<Button onclick={args.onclick}>Search</Button>{/snippet}
</Story>

<Story
	name="Hover inverts and glows"
	play={async ({ canvas }) => {
		const button = canvas.getByRole('button', { name: 'Search' });
		if (!realPointer) return; // CSS :hover needs the real pointer of the test runner.
		await hover(button);
		await settle();
		await expect(colourOf(button, 'backgroundColor')).toBe(tokenColour('accent'));
		await expect(colourOf(button)).toBe(tokenColour('on-accent'));
		await expect(getComputedStyle(button).boxShadow).not.toBe('none');
		await unhover(button);
	}}
>
	{#snippet template(args)}<Button onclick={args.onclick}>Search</Button>{/snippet}
</Story>

<Story
	name="Current"
	play={async ({ canvas }) => {
		const button = canvas.getByRole('button', { name: 'Buy' });
		await expect(button).toHaveAttribute('aria-current', 'true');
		await expect(colourOf(button, 'backgroundColor')).toBe(tokenColour('active-fill'));
		await expect(getComputedStyle(button).boxShadow).toMatch(/-3px 0px 0px 0px inset/);

		// Hover inverts the current button too.
		if (!realPointer) return;
		await hover(button);
		await expect(colourOf(button, 'backgroundColor')).toBe(tokenColour('accent'));
		await expect(colourOf(button)).toBe(tokenColour('on-accent'));
		await unhover(button);
	}}
>
	{#snippet template(args)}
		<Button onclick={args.onclick} current>Buy</Button>
		<Button onclick={args.onclick}>Sell</Button>
	{/snippet}
</Story>

<Story
	name="Unavailable"
	play={async ({ args, canvas }) => {
		const button = canvas.getByRole('button', { name: 'Secure trading' });
		await expect(button).toBeDisabled();
		await unhover(button);
		await settle();
		await expect(colourOf(button, 'backgroundColor')).toBe(tokenColour('disabled'));
		await expect(colourOf(button)).toBe(tokenColour('disabled-text'));

		if (realPointer) {
			await hover(button);
			await settle();
			await expect(colourOf(button, 'backgroundColor')).toBe(tokenColour('disabled-text'));
			await expect(colourOf(button)).toBe(tokenColour('disabled'));
		}

		await userEvent.click(button, { pointerEventsCheck: 0 });
		await expect(args.onclick).not.toHaveBeenCalled();
		await unhover(button);
	}}
>
	{#snippet template(args)}
		<Button onclick={args.onclick} disabled>Secure trading</Button>
	{/snippet}
</Story>
