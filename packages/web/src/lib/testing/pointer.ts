/**
 * Real input for story tests. Storybook's `userEvent` dispatches synthetic events, which never
 * apply CSS `:hover` or press real keys; under Vitest's browser runner, Playwright drives the real
 * mouse and keyboard instead. In the Storybook UI, the synthetic events stand in.
 */
import { userEvent as storybookEvents } from 'storybook/test';

/** True when a play function runs under Vitest's browser runner, not in the Storybook UI. */
const underVitest = '__vitest_browser_runner__' in globalThis;

/** Whether hover moves a real pointer, so CSS `:hover` styles can be checked. */
export const realPointer = underVitest;

/**
 * Whether keys are really pressed. The browser acts on some only when they are: a synthetic Escape
 * does not close a modal `<dialog>`.
 */
export const realKeyboard = underVitest;

async function realEvents() {
	return (await import('vitest/browser')).userEvent;
}

export async function hover(element: Element): Promise<void> {
	if (underVitest) await (await realEvents()).hover(element);
	else await storybookEvents.hover(element);
}

export async function unhover(element: Element): Promise<void> {
	if (underVitest) await (await realEvents()).unhover(element);
	else await storybookEvents.unhover(element);
}

export async function tab(): Promise<void> {
	if (underVitest) await (await realEvents()).tab();
	else await storybookEvents.tab();
}

/** Presses keys, in user-event syntax such as `{Enter}` or `{Escape}`. */
export async function keyboard(keys: string): Promise<void> {
	if (underVitest) await (await realEvents()).keyboard(keys);
	else await storybookEvents.keyboard(keys);
}

export async function click(element: Element): Promise<void> {
	if (underVitest) await (await realEvents()).click(element);
	else await storybookEvents.click(element);
}

/** Chooses `files` in a file input, as picking them in the browser's dialog does. */
export async function upload(input: HTMLElement, files: File[]): Promise<void> {
	if (underVitest) await (await realEvents()).upload(input, files);
	else await storybookEvents.upload(input, files);
}

/** Picks the option labelled `label` in a `<select>`. */
export async function selectOption(select: HTMLElement, label: string): Promise<void> {
	if (underVitest) await (await realEvents()).selectOptions(select, label);
	else await storybookEvents.selectOptions(select, label);
}
