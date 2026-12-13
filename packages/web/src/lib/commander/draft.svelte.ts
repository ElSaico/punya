/**
 * A field's text over a saved value. What the commander types stays on screen, even while it is
 * invalid or only partly typed ("2." on the way to "2.5"), until the saved value changes for
 * another reason, such as an import; then the field shows the saved value.
 */
export class Draft<T> {
	#typed: { text: string; over: T } | undefined = $state();
	readonly #saved: () => T;
	readonly #format: (value: T) => string;

	constructor(saved: () => T, format: (value: T) => string) {
		this.#saved = saved;
		this.#format = format;
	}

	get saved(): T {
		return this.#saved();
	}

	get text(): string {
		const saved = this.saved;
		return this.#typed !== undefined && Object.is(this.#typed.over, saved)
			? this.#typed.text
			: this.#format(saved);
	}

	/** Records typed `text`; `saved` is the value the field holds once this input is handled. */
	type(text: string, saved: T): void {
		this.#typed = { text, over: saved };
	}
}
