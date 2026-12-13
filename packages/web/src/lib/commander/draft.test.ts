import { describe, expect, it } from 'vitest';
import { Draft } from './draft.svelte.ts';

describe('Draft', () => {
	function field(initial: number | undefined) {
		const state = { saved: initial };
		const draft = new Draft(
			() => state.saved,
			(value) => (value === undefined ? '' : String(value))
		);
		return { state, draft };
	}

	it('shows the saved value before anything is typed', () => {
		expect(field(12).draft.text).toBe('12');
		expect(field(undefined).draft.text).toBe('');
	});

	it('keeps partly typed text that saves the same value', () => {
		const { state, draft } = field(2);
		draft.type('2.', 2);
		state.saved = 2;
		expect(draft.text).toBe('2.');
	});

	it('keeps invalid text while the saved value stays', () => {
		const { draft } = field(3);
		draft.type('2.x', 3);
		expect(draft.text).toBe('2.x');
	});

	it('shows the saved value once it changes for another reason', () => {
		const { state, draft } = field(3);
		draft.type('-1', 3);
		state.saved = 7;
		expect(draft.text).toBe('7');
	});
});
