<!--
	One Ship Profile in the Commander panel (V1-11-01). Each field saves as soon as it holds a valid
	value; an invalid one shows why beside it, and the last valid value stays saved.
-->
<script lang="ts">
	import {
		LANDING_PADS,
		cargoError,
		jumpRangeError,
		profileNameError,
		type NamedShipProfile
	} from '../commander/settings.ts';
	import { Draft } from '../commander/draft.svelte.ts';
	import Button from './Button.svelte';
	import FieldError from './FieldError.svelte';
	import TextInput from './TextInput.svelte';

	interface Props {
		profile: NamedShipProfile;
		active: boolean;
		onchange: (profile: NamedShipProfile) => void;
		onactivate: () => void;
		ondelete: () => void;
	}

	let { profile, active, onchange, onactivate, ondelete }: Props = $props();
	const id = $props.id();

	const name = new Draft(
		() => profile.name,
		(value) => value
	);
	const cargo = new Draft(() => profile.cargoCapacity, String);
	const jumpRange = new Draft(() => profile.jumpRangeLy, String);

	const nameError = $derived(profileNameError(name.text));
	const cargoProblem = $derived(cargoError(cargo.text));
	const jumpRangeProblem = $derived(jumpRangeError(jumpRange.text));

	/** Handles typed `text`, saving `value(text)` when `problem(text)` finds nothing wrong. */
	function typer<T>(
		draft: Draft<T>,
		problem: (text: string) => string | undefined,
		value: (text: string) => T,
		change: (value: T) => Partial<NamedShipProfile>
	) {
		return (text: string) => {
			if (problem(text) !== undefined) {
				draft.type(text, draft.saved);
				return;
			}
			draft.type(text, value(text));
			onchange({ ...profile, ...change(value(text)) });
		};
	}

	const typeName = typer(
		name,
		profileNameError,
		(text) => text.trim(),
		(value) => ({ name: value })
	);
	const typeCargo = typer(cargo, cargoError, Number, (value) => ({ cargoCapacity: value }));
	const typeJumpRange = typer(jumpRange, jumpRangeError, Number, (value) => ({
		jumpRangeLy: value
	}));
</script>

<fieldset class="profile" class:active>
	<legend>{profile.name}{active ? ' · active' : ''}</legend>
	<div class="fields">
		<div>
			<TextInput
				label="Ship name"
				bind:value={() => name.text, typeName}
				aria-invalid={nameError !== undefined}
				aria-describedby="{id}-name-error"
			/>
			<FieldError id="{id}-name-error" message={nameError} />
		</div>
		<div role="group" aria-labelledby="{id}-pad" class="pads">
			<span id="{id}-pad" class="label">Landing pad</span>
			<div class="pad-buttons">
				{#each LANDING_PADS as pad (pad)}
					<Button
						current={profile.landingPad === pad}
						aria-pressed={profile.landingPad === pad}
						onclick={() => onchange({ ...profile, landingPad: pad })}
					>
						{pad}
					</Button>
				{/each}
			</div>
		</div>
		<div>
			<TextInput
				label="Cargo capacity (t)"
				width="7rem"
				bind:value={() => cargo.text, typeCargo}
				inputmode="numeric"
				aria-invalid={cargoProblem !== undefined}
				aria-describedby="{id}-cargo-error"
			/>
			<FieldError id="{id}-cargo-error" message={cargoProblem} />
		</div>
		<div>
			<TextInput
				label="Jump range (ly)"
				width="7rem"
				bind:value={() => jumpRange.text, typeJumpRange}
				inputmode="decimal"
				aria-invalid={jumpRangeProblem !== undefined}
				aria-describedby="{id}-jump-error"
			/>
			<FieldError id="{id}-jump-error" message={jumpRangeProblem} />
		</div>
	</div>
	<div class="actions">
		<Button current={active} aria-pressed={active} onclick={onactivate}>Active</Button>
		<Button onclick={ondelete}>Delete</Button>
	</div>
</fieldset>

<style>
	.profile {
		border: 1px solid var(--color-line);
		border-radius: 0;
		margin: 0;
		padding: 0.75rem 1rem 1rem;
		display: grid;
		gap: 0.75rem;
	}
	.profile.active {
		border-color: var(--color-accent);
	}
	legend {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-accent);
		padding: 0 0.375rem;
	}
	.fields {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 2rem;
		align-items: start;
	}
	.fields > :first-child {
		flex: 0 1 20rem;
	}
	.pads {
		display: grid;
		gap: 0.25rem;
	}
	.label {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.pad-buttons,
	.actions {
		display: flex;
		gap: 0.5rem;
	}
</style>
