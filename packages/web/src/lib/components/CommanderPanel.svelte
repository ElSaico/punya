<!--
	The Commander panel (V1-11-01): Pledged Power, Reference System, rank and Ship Profiles, kept in
	the commander's store. A field saves as soon as it holds a valid value. The settings can be
	exported and imported (V1-11-02).
-->
<script lang="ts">
	import { POWERS, type Power } from '@punya/domain';
	import type { SystemLookup } from '../api/client.ts';
	import { getSystemLookup } from '../api/context.ts';
	import type { CommanderStore } from '../commander/commander.svelte.ts';
	import { getCommander } from '../commander/context.ts';
	import { Draft } from '../commander/draft.svelte.ts';
	import {
		rankError,
		withoutShipProfile,
		type CommanderSettings,
		type NamedShipProfile,
		type ReferenceSystem
	} from '../commander/settings.ts';
	import Button from './Button.svelte';
	import FieldError from './FieldError.svelte';
	import Insignia from './Insignia.svelte';
	import Panel from './Panel.svelte';
	import ReferenceSystemInput from './ReferenceSystemInput.svelte';
	import SettingsTransfer from './SettingsTransfer.svelte';
	import ShipProfileEditor from './ShipProfileEditor.svelte';
	import TextInput from './TextInput.svelte';

	interface Props {
		/** Defaults to the store a parent set in context. */
		store?: CommanderStore;
		/** Defaults to the API client a parent set in context. */
		api?: SystemLookup;
		/** Names new Ship Profiles; stories pass a predictable one. */
		newId?: () => string;
	}

	let {
		store = getCommander(),
		api = getSystemLookup(),
		newId = () => crypto.randomUUID()
	}: Props = $props();
	const id = $props.id();
	const settings = $derived(store.settings);

	const rank = new Draft(
		() => store.settings.rank,
		(value) => (value === undefined ? '' : String(value))
	);
	const rankProblem = $derived(rankError(rank.text));

	function save(next: CommanderSettings) {
		store.replace(next);
	}

	function choosePower(power: Power) {
		save({ ...settings, pledgedPower: power });
	}

	function chooseReference(system: ReferenceSystem) {
		save({ ...settings, referenceSystem: system });
	}

	function typeRank(text: string) {
		if (rankError(text) !== undefined) {
			rank.type(text, rank.saved);
			return;
		}
		const { rank: _unset, ...rest } = settings;
		const value = text.trim() === '' ? undefined : Number(text);
		rank.type(text, value);
		save(value === undefined ? rest : { ...rest, rank: value });
	}

	function addShipProfile() {
		const profile: NamedShipProfile = {
			id: newId(),
			name: `Ship ${settings.shipProfiles.length + 1}`,
			landingPad: 'L',
			cargoCapacity: 0,
			jumpRangeLy: 10
		};
		save({
			...settings,
			shipProfiles: [...settings.shipProfiles, profile],
			activeShipProfileId: settings.activeShipProfileId ?? profile.id
		});
	}

	function updateShipProfile(profile: NamedShipProfile) {
		save({
			...settings,
			shipProfiles: settings.shipProfiles.map((old) => (old.id === profile.id ? profile : old))
		});
	}
</script>

<Panel title="Commander">
	<div class="panel">
		<fieldset class="powers">
			<legend class="label">Pledged Power</legend>
			{#if settings.pledgedPower === undefined}
				<p class="prompt">Pick the Power you are pledged to. Punya finds Merit for that Power.</p>
			{/if}
			<div class="power-list">
				{#each POWERS as power (power)}
					<Button
						current={settings.pledgedPower === power}
						aria-pressed={settings.pledgedPower === power}
						onclick={() => choosePower(power)}
					>
						<span class="power">
							<span aria-hidden="true"><Insignia {power} size="1.5rem" /></span>{power}
						</span>
					</Button>
				{/each}
			</div>
		</fieldset>

		<div class="row">
			<ReferenceSystemInput value={settings.referenceSystem} onchange={chooseReference} {api} />
			<div>
				<TextInput
					label="Rank"
					width="7rem"
					bind:value={() => rank.text, typeRank}
					inputmode="numeric"
					placeholder="Not given"
					aria-invalid={rankProblem !== undefined}
					aria-describedby="{id}-rank-error"
				/>
				<FieldError id="{id}-rank-error" message={rankProblem} />
			</div>
		</div>

		<section class="ships" aria-labelledby="{id}-ships">
			<h2 id="{id}-ships" class="label">Ship Profiles</h2>
			{#each settings.shipProfiles as profile (profile.id)}
				<ShipProfileEditor
					{profile}
					active={profile.id === settings.activeShipProfileId}
					onchange={updateShipProfile}
					onactivate={() => save({ ...settings, activeShipProfileId: profile.id })}
					ondelete={() => save(withoutShipProfile(settings, profile.id))}
				/>
			{:else}
				<p class="empty">
					No ships yet. Add the ship you fly, to size cargo runs and routes to it.
				</p>
			{/each}
			<div><Button onclick={addShipProfile}>Add ship</Button></div>
		</section>

		<SettingsTransfer {store} />
	</div>
</Panel>

<style>
	.panel {
		display: grid;
		gap: 1.5rem;
	}
	fieldset {
		border: none;
		margin: 0;
		padding: 0;
	}
	.label {
		margin: 0 0 0.5rem;
		padding: 0;
		font-family: var(--font-display);
		font-size: var(--text-label);
		font-weight: normal;
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.prompt {
		margin: 0 0 0.75rem;
		color: var(--color-text-strong);
	}
	/* Wide enough for "Arissa Lavigny-Duval" on one line; narrower screens get one column. */
	.power-list {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17.5rem), 1fr));
		gap: 0.5rem;
	}
	.power {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		text-align: left;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem 2rem;
		align-items: start;
	}
	.row > :global(:first-child) {
		flex: 1 1 20rem;
		max-width: 32rem;
	}
	.ships {
		display: grid;
		gap: 0.75rem;
	}
	.empty {
		margin: 0;
		color: var(--color-text-muted);
	}
</style>
