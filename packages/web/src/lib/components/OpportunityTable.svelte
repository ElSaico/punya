<script lang="ts">
	import type { MeritUnit, RouteOpportunity, SiteOpportunity } from '@punya/domain';
	import Badge from './Badge.svelte';
	import DataAge from './DataAge.svelte';
	import Estimate from './Estimate.svelte';

	type AnyOpportunity = SiteOpportunity | RouteOpportunity;

	interface Props {
		opportunities: AnyOpportunity[];
		/** Names the table for assistive technology. */
		label: string;
	}

	let { opportunities, label }: Props = $props();

	const UNIT: Record<MeritUnit, string> = {
		ton: 'per ton',
		hack: 'per hack',
		scan: 'per scan',
		'ship-scan': 'per ship scan',
		'million-credits-bounties': 'per million credits of bounties',
		'million-credits-profit': 'per million credits of profit',
		'million-credits-sold': 'per million credits sold',
		'million-credits-donated': 'per million credits donated',
		'million-credits-data': 'per million credits of data'
	};

	const isRoute = (o: AnyOpportunity): o is RouteOpportunity => 'origin' in o.candidate;
	const ly = (distance: number) => `${distance.toFixed(1)} ly`;
	const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

	function key(o: AnyOpportunity): string {
		return isRoute(o)
			? `${o.candidate.origin.system.name}/${o.candidate.origin.name}→${o.candidate.destination.system.name}/${o.candidate.destination.name}`
			: `${o.candidate.system.name}/${o.candidate.name}`;
	}
</script>

{#snippet where(o: AnyOpportunity)}
	{#if isRoute(o)}
		<span class="name">{o.candidate.origin.name}</span>
		<span class="arrow" aria-label="to">→</span>
		<span class="name">{o.candidate.destination.name}</span>
	{:else}
		<span class="name">{o.candidate.name}</span>
	{/if}
{/snippet}

{#snippet system(o: AnyOpportunity)}
	{#if isRoute(o)}
		{o.candidate.origin.system.name} <span aria-label="to">→</span>
		{o.candidate.destination.system.name}
	{:else}
		{o.candidate.system.name}
	{/if}
{/snippet}

{#snippet operation(o: AnyOpportunity)}
	{o.operation}
	{#if o.contested}<Badge>Contested</Badge>{/if}
{/snippet}

{#snippet distance(o: AnyOpportunity)}
	{#if isRoute(o)}
		{ly(o.candidate.origin.distanceLy)} · {plural(o.jumps, 'jump')}
		<span class="secondary">
			route {ly(o.candidate.distanceLy)} · {plural(o.routeJumps ?? 0, 'jump')}
		</span>
	{:else}
		{ly(o.candidate.distanceLy)} · {plural(o.jumps, 'jump')}
	{/if}
{/snippet}

{#snippet merits(o: AnyOpportunity)}
	<Estimate range={o.meritRate} unit={UNIT[o.rateUnit]} />
	{#if o.meritProjection}
		<span class="secondary">projected <Estimate range={o.meritProjection} /></span>
	{/if}
{/snippet}

{#snippet confidence(o: AnyOpportunity)}
	{o.confidence === 'high' ? 'High' : 'Low'}
{/snippet}

<div class="opportunities">
	<table class="as-table" aria-label={label}>
		<thead>
			<tr>
				<th scope="col">Site or route</th>
				<th scope="col">System</th>
				<th scope="col">Operation</th>
				<th scope="col">Distance</th>
				<th scope="col">Merits</th>
				<th scope="col">Confidence</th>
				<th scope="col">Data age</th>
			</tr>
		</thead>
		<tbody>
			{#each opportunities as o (key(o))}
				<tr>
					<td class="where">{@render where(o)}</td>
					<td>{@render system(o)}</td>
					<td>{@render operation(o)}</td>
					<td>{@render distance(o)}</td>
					<td>{@render merits(o)}</td>
					<td>{@render confidence(o)}</td>
					<td><DataAge age={o.dataAge} /></td>
				</tr>
			{/each}
		</tbody>
	</table>

	<ul class="as-cards" aria-label={label}>
		{#each opportunities as o (key(o))}
			<li class="card">
				<div class="where">{@render where(o)}</div>
				<dl>
					<dt>System</dt>
					<dd>{@render system(o)}</dd>
					<dt>Operation</dt>
					<dd>{@render operation(o)}</dd>
					<dt>Distance</dt>
					<dd>{@render distance(o)}</dd>
					<dt>Merits</dt>
					<dd>{@render merits(o)}</dd>
					<dt>Confidence</dt>
					<dd>{@render confidence(o)}</dd>
					<dt>Data age</dt>
					<dd><DataAge age={o.dataAge} /></dd>
				</dl>
			</li>
		{/each}
	</ul>
</div>

<style>
	.opportunities {
		container-type: inline-size;
		color: var(--color-text);
		overflow-wrap: break-word;
	}
	.as-table {
		display: none;
		width: 100%;
		border-collapse: collapse;
	}
	.as-cards {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}
	@container (min-width: 600px) {
		.as-table {
			display: table;
		}
		.as-cards {
			display: none;
		}
	}
	th {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-text-muted);
		text-align: left;
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--color-accent);
	}
	td {
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--color-line);
		vertical-align: top;
		background: var(--color-surface);
	}
	tbody tr:hover td {
		background: var(--color-surface-raised);
	}
	.where .name {
		color: var(--color-text-strong);
		font-family: var(--font-display);
		text-transform: uppercase;
	}
	.arrow {
		color: var(--color-accent);
	}
	.secondary {
		display: block;
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}
	.card {
		background: var(--color-surface);
		border: 1px solid var(--color-line);
		border-left: 3px solid var(--color-accent);
		padding: 0.75rem 1rem;
		min-width: 0;
	}
	.card dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.25rem 1rem;
		margin: 0.5rem 0 0;
	}
	.card dt {
		font-family: var(--font-display);
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
		color: var(--color-text-muted);
	}
	.card dd {
		margin: 0;
		min-width: 0;
	}
</style>
