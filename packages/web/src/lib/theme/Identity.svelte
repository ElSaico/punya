<script lang="ts">
	import { POWERS, type Power } from '@punya/domain';
	import './fonts.css';
	import './tokens.css';
	import { elementContrast } from './contrast.ts';

	const insignia = import.meta.glob<string>('../assets/insignia/*.svg', {
		eager: true,
		query: '?url',
		import: 'default'
	});

	const slug = (power: Power) => power.toLowerCase().replaceAll(' ', '-');
	const insigniaUrl = (power: Power) => insignia[`../assets/insignia/${slug(power)}.svg`];

	/** Each Power's colour bar in the galaxy map's Powerplay mode, sampled 11 December 2026. */
	const GAME_COLOUR: Record<Power, string> = {
		'Aisling Duval': '#01B2FD',
		'Archon Delaine': '#FF0000',
		'Arissa Lavigny-Duval': '#9E01FC',
		'Denton Patreus': '#1DD3D4',
		'Edmund Mahon': '#00960C',
		'Felicia Winters': '#FF9E00',
		'Jerome Archer': '#FF01FE',
		'Li Yong-Rui': '#00FE77',
		'Nakato Kaine': '#9CFF01',
		'Pranav Antal': '#FFF600',
		'Yuri Grom': '#FF6301',
		'Zemina Torval': '#0062FE'
	};
	const LIGHTENED = new Set<Power>([
		'Archon Delaine',
		'Arissa Lavigny-Duval',
		'Edmund Mahon',
		'Zemina Torval'
	]);

	const SURFACES = ['bg', 'surface', 'surface-raised'] as const;
	const TEXT = ['text', 'text-strong', 'text-muted', 'accent'] as const;

	interface Pair {
		id: string;
		fg: string;
		bg: string;
		min: number;
		use: string;
	}

	const tokenPairs: Pair[] = [
		...TEXT.flatMap((fg) =>
			SURFACES.map((bg) => ({
				id: `${fg}/${bg}`,
				fg: `var(--color-${fg})`,
				bg: `var(--color-${bg})`,
				min: 4.5,
				use: 'text'
			}))
		),
		{
			id: 'on-accent/accent',
			fg: 'var(--color-on-accent)',
			bg: 'var(--color-accent)',
			min: 4.5,
			use: 'text on a hovered control'
		},
		{
			id: 'accent/active-fill',
			fg: 'var(--color-accent)',
			bg: 'var(--color-active-fill)',
			min: 4.5,
			use: 'text and bar of an active control'
		},
		{
			id: 'text/active-fill',
			fg: 'var(--color-text)',
			bg: 'var(--color-active-fill)',
			min: 4.5,
			use: 'subtitle of a selected tile'
		},
		{
			id: 'disabled-text/disabled',
			fg: 'var(--color-disabled-text)',
			bg: 'var(--color-disabled)',
			min: 4.5,
			use: 'unavailable control'
		},
		{
			id: 'disabled/disabled-text',
			fg: 'var(--color-disabled)',
			bg: 'var(--color-disabled-text)',
			min: 4.5,
			use: 'unavailable control, hovered'
		},
		...SURFACES.map((bg) => ({
			id: `accent/${bg} border`,
			fg: 'var(--color-accent)',
			bg: `var(--color-${bg})`,
			min: 3,
			use: 'control and focus border'
		}))
	];

	const powerPairs: Pair[] = POWERS.flatMap((power) =>
		SURFACES.map((bg) => ({
			id: `${slug(power)}/${bg}`,
			fg: `var(--power-${slug(power)})`,
			bg: `var(--color-${bg})`,
			min: 4.5,
			use: power
		}))
	);

	let page: HTMLElement;
	let ratios = $state<Record<string, number>>({});

	$effect(() => {
		const measured: Record<string, number> = {};
		for (const element of page.querySelectorAll<HTMLElement>('[data-pair]')) {
			measured[element.dataset.pair!] = elementContrast(element);
		}
		ratios = measured;
	});

	const ratio = (id: string) => (ratios[id] ? `${ratios[id].toFixed(2)}:1` : '…');
</script>

<main class="identity" bind:this={page}>
	<header class="masthead">
		<p class="eyebrow">Design system · proposal for approval</p>
		<h1>Punya identity</h1>
		<p class="lede">
			Orange on near-black from one hue, after the game's station services, Powerplay and
			commodities screens. Panels have hard edges. Hover inverts to the accent and glows; the active
			control takes a raised fill with an accent bar; focus glows along the border. Power colours
			appear only as accents.
		</p>
	</header>

	<section aria-labelledby="palette">
		<h2 id="palette">Palette</h2>
		<p>
			Every colour is <code>oklch(L C var(--hue))</code> with <code>--hue: 46</code>, the game's
			interface orange. Only lightness and chroma vary.
		</p>
		<ul class="swatches">
			{#each ['bg', 'surface', 'surface-raised', 'line', 'accent', 'on-accent', 'active-fill', 'disabled', 'disabled-text', 'text', 'text-strong', 'text-muted'] as token (token)}
				<li>
					<span class="swatch" style:background="var(--color-{token})"></span>
					<code>--color-{token}</code>
				</li>
			{/each}
		</ul>
	</section>

	<section aria-labelledby="type">
		<h2 id="type">Type</h2>
		<dl class="type-scale">
			<dt>Display · Euro Caps 2.25rem</dt>
			<dd class="t-display">Powerplay opportunities</dd>
			<dt>Title · Euro Caps 1.5rem</dt>
			<dd class="t-title">Acquisition near Sol</dd>
			<dt>Heading · Euro Caps 1.375rem</dt>
			<dd class="t-heading">Bounty hunting</dd>
			<dt>Label · Euro Caps 1.125rem, spaced capitals</dt>
			<dd class="t-label">Merits per kill</dd>
			<dt>Body · Sintony 1rem</dt>
			<dd class="t-body">
				Kill wanted ships in the system. Bounty vouchers do not need to be handed in; Merits are
				awarded with each kill.
			</dd>
			<dt>Small · Sintony 0.875rem</dt>
			<dd class="t-small">Estimated from the Powerplay 2.0 formulas, 11 December 2026.</dd>
			<dt>Readout · Telegrama 0.875rem</dt>
			<dd class="t-readout">~80–120 · 2H 14M AGO · CYCLE ENDS IN 4D 11H 55M · 19:17:55</dd>
		</dl>
		<p>
			<strong>Telegrama's roles:</strong> readouts only: the Data Age, the Cycle countdown, timestamps
			and Merit estimates. The game draws its clock and date apart from the panel text, and DW3 keeps
			the face for countdowns and counters. Everything else is Euro Caps for headings and controls, and
			Sintony for running text.
		</p>
	</section>

	<section aria-labelledby="estimates">
		<h2 id="estimates">Estimates</h2>
		<p>
			Estimates read as <code>~120</code> or <code>~80–120</code>. Sintony's tilde is flat enough to
			read as a minus sign, and Euro Caps raises it like an accent. Telegrama draws it plainly, so
			Merit estimates are readouts in Telegrama.
		</p>
		<dl class="type-scale estimates">
			<dt>Sintony</dt>
			<dd style:font-family="var(--font-body)">~120 · ~80–120</dd>
			<dt>Euro Caps</dt>
			<dd style:font-family="var(--font-display)">~120 · ~80–120</dd>
			<dt>Telegrama</dt>
			<dd style:font-family="var(--font-readout)">~120 · ~80–120</dd>
		</dl>
	</section>

	<section aria-labelledby="components">
		<h2 id="components">Panel, button and tile</h2>
		<div class="panel">
			<div class="panel-head">Search</div>
			<div class="panel-body">
				<p>
					A panel: hard corners, a thin line border, and a title in white capitals over a dim rule,
					like the game's Filters dialog. Fields glow at the border on hover; only buttons and tiles
					fill with the accent.
				</p>
				<div class="buttons">
					<button class="button" type="button">Default</button>
					<button class="button is-hover" type="button">Hover</button>
					<button class="button is-active" type="button">Active</button>
					<button class="button is-focus" type="button">Focus</button>
					<button class="button" type="button" disabled>Unavailable</button>
					<button class="button is-hover" type="button" disabled>Unavailable, hover</button>
				</div>
			</div>
		</div>
		<div class="tiles">
			<button class="tile" type="button">
				<span class="tile-title">Commodities market</span>
				<span class="tile-sub">Private enterprise</span>
			</button>
			<button class="tile is-selected" type="button" aria-pressed="true">
				<span class="tile-title">Universal cartographics</span>
				<span class="tile-sub">Selected</span>
			</button>
			<button class="tile is-hover" type="button">
				<span class="tile-title">Crew lounge</span>
				<span class="tile-sub">Hovered</span>
			</button>
			<button class="tile is-focus" type="button">
				<span class="tile-title">Redemption office</span>
				<span class="tile-sub">Focused</span>
			</button>
			<button class="tile" type="button" disabled>
				<span class="tile-title">Secure trading</span>
				<span class="tile-sub">Unavailable</span>
			</button>
		</div>
	</section>

	<section aria-labelledby="opportunity">
		<h2 id="opportunity">Opportunity row and card</h2>
		<table class="opportunities">
			<thead>
				<tr>
					<th scope="col">Site</th>
					<th scope="col">Operation</th>
					<th scope="col">Merits</th>
					<th scope="col">Jumps</th>
					<th scope="col">Data age</th>
				</tr>
			</thead>
			<tbody>
				<tr>
					<td>
						<span class="site">HIP 8762</span><span class="where">Resource extraction site</span>
					</td>
					<td>Reinforcement</td>
					<td><span class="t-readout">~80–120</span> <span class="unit">per kill</span></td>
					<td class="num">4</td>
					<td class="t-readout">2H 14M</td>
				</tr>
			</tbody>
		</table>
		<article class="card">
			<header>
				<span class="site">HIP 8762</span><span class="where">Resource extraction site</span>
			</header>
			<dl>
				<dt>Operation</dt>
				<dd>Reinforcement</dd>
				<dt>Merits</dt>
				<dd><span class="t-readout">~80–120</span> <span class="unit">per kill</span></dd>
				<dt>Jumps</dt>
				<dd class="num">4</dd>
				<dt>Data age</dt>
				<dd class="t-readout">2H 14M</dd>
			</dl>
		</article>
	</section>

	<section aria-labelledby="powers">
		<h2 id="powers">Power accents and insignia</h2>
		<p>
			Each accent starts from the Power's colour bar in the galaxy map. Four were lightened, keeping
			hue and chroma, so that every accent meets 4.5:1 on every surface. Yuri Grom's orange sits
			close to the interface orange; his insignia beside it tells the two apart.
		</p>
		<ul class="powers">
			{#each POWERS as power (power)}
				<li class="power" style:--accent="var(--power-{slug(power)})">
					<span
						class="insignia"
						role="img"
						aria-label="{power} insignia"
						style:--src={`url("${insigniaUrl(power)}")`}
					></span>
					<span class="power-name">{power}</span>
					<span class="power-colours">
						<span class="chip" style:background={GAME_COLOUR[power]} title="In-game colour"></span>
						<code>{GAME_COLOUR[power]}</code>
						{#if LIGHTENED.has(power)}<span class="note">lightened</span>{/if}
					</span>
					<span class="badge">Pledged</span>
				</li>
			{/each}
		</ul>
		<p>
			Jerome Archer's insignia is Zachary Hudson's EDAssets artwork. Nakato Kaine's is the vector
			insignia from the Elite Dangerous Wiki, shown large here:
		</p>
		<span
			class="insignia kaine-large"
			role="img"
			aria-label="Nakato Kaine insignia, large"
			style:--src={`url("${insigniaUrl('Nakato Kaine')}")`}
			style:--accent="var(--power-nakato-kaine)"
		></span>
	</section>

	<section aria-labelledby="contrast">
		<h2 id="contrast">Contrast</h2>
		<p>Measured on the rendered colours. WCAG 2.2 AA: 4.5:1 for text, 3:1 for non-text.</p>
		<table class="contrast">
			<thead>
				<tr>
					<th scope="col">Pair</th>
					<th scope="col">Use</th>
					<th scope="col">Sample</th>
					<th scope="col">Ratio</th>
					<th scope="col">Needs</th>
				</tr>
			</thead>
			<tbody>
				{#each [...tokenPairs, ...powerPairs] as pair (pair.id)}
					<tr>
						<td><code>{pair.id}</code></td>
						<td>{pair.use}</td>
						<td>
							<span
								class="sample"
								data-pair={pair.id}
								data-min={pair.min}
								style:color={pair.fg}
								style:background-color={pair.bg}
							>
								Aa ■
							</span>
						</td>
						<td class="num">{ratio(pair.id)}</td>
						<td class="num">{pair.min}:1</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
</main>

<style>
	.identity {
		background: var(--color-bg);
		color: var(--color-text);
		font-family: var(--font-body);
		font-size: var(--text-body);
		line-height: 1.5;
		padding: 2rem;
		display: grid;
		gap: 2.5rem;
		min-height: 100vh;
	}
	h1,
	h2,
	.eyebrow,
	.t-display,
	.t-title,
	.t-heading,
	.t-label,
	th,
	dt,
	.button,
	.tile-title,
	.badge {
		font-family: var(--font-display);
		font-weight: 400;
		text-transform: uppercase;
	}
	h1 {
		font-size: var(--text-display);
		color: var(--color-text-strong);
		margin: 0;
	}
	h2 {
		font-size: var(--text-title);
		color: var(--color-accent);
		border-bottom: 1px solid var(--color-line);
		padding-bottom: 0.25rem;
		margin: 0 0 1rem;
	}
	.eyebrow {
		color: var(--color-accent);
		letter-spacing: var(--tracking-caps);
		margin: 0;
	}
	.lede {
		max-width: 48rem;
	}
	code {
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}

	.swatches {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
		gap: 0.75rem;
	}
	.swatches li {
		display: grid;
		gap: 0.25rem;
	}
	.swatch {
		height: 3rem;
		border: 1px solid var(--color-line);
	}

	.type-scale {
		display: grid;
		grid-template-columns: 16rem 1fr;
		gap: 0.75rem 1.5rem;
		align-items: baseline;
	}
	.type-scale dt {
		font-size: var(--text-small);
		color: var(--color-text-muted);
		letter-spacing: var(--tracking-caps);
	}
	.type-scale dd {
		margin: 0;
	}
	.estimates dd {
		font-size: 1.5rem;
		color: var(--color-text-strong);
	}
	.t-display {
		font-size: var(--text-display);
		color: var(--color-text-strong);
	}
	.t-title {
		font-size: var(--text-title);
		color: var(--color-accent);
	}
	.t-heading {
		font-size: var(--text-heading);
		color: var(--color-text-strong);
	}
	.t-label {
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		color: var(--color-accent);
	}
	.t-small {
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}
	.t-readout {
		font-family: var(--font-readout);
		font-size: var(--text-readout);
		color: var(--color-accent);
	}

	.panel {
		border: 1px solid var(--color-line);
		background: var(--color-surface);
		margin-bottom: 1rem;
	}
	.panel-head {
		margin: 0 1rem;
		padding: 0.75rem 0 0.375rem;
		border-bottom: 1px solid var(--color-line);
		color: var(--color-text-strong);
		font-family: var(--font-display);
		font-size: var(--text-title);
		letter-spacing: var(--tracking-caps);
		text-transform: uppercase;
	}
	.panel-body {
		padding: 1rem;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.button {
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		background: var(--color-surface-raised);
		color: var(--color-accent);
		border: 1px solid var(--color-accent);
		border-radius: 0;
		padding: 0.5rem 1.25rem;
		cursor: pointer;
	}
	.button:active,
	.button.is-active {
		background: var(--color-active-fill);
		color: var(--color-accent);
		box-shadow: inset calc(-1 * var(--active-bar)) 0 0 var(--color-accent);
	}
	.button:hover,
	.button.is-hover {
		background: var(--color-accent);
		color: var(--color-on-accent);
		box-shadow: var(--glow) var(--color-accent);
	}
	.button:focus-visible,
	.button.is-focus {
		outline: none;
		border-color: var(--color-accent);
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent);
	}
	.button:disabled {
		background: var(--color-disabled);
		color: var(--color-disabled-text);
		border-color: var(--color-disabled);
		box-shadow: none;
		cursor: not-allowed;
	}
	.button:disabled:hover,
	.button.is-hover:disabled {
		background: var(--color-disabled-text);
		color: var(--color-disabled);
		border-color: var(--color-disabled-text);
		box-shadow: none;
	}

	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: 0.5rem;
	}
	.tile {
		display: grid;
		gap: 0.25rem;
		text-align: left;
		min-height: 6rem;
		align-content: start;
		padding: 1rem;
		background: var(--color-surface-raised);
		color: var(--color-accent);
		border: 1px solid transparent;
		border-radius: 0;
		cursor: pointer;
	}
	.tile-title {
		font-size: var(--text-heading);
	}
	.tile-sub {
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}
	.tile:focus-visible,
	.tile.is-focus {
		outline: none;
		border-color: var(--color-accent);
		box-shadow:
			var(--glow) var(--color-accent),
			inset var(--glow) var(--color-accent);
	}
	.tile.is-selected {
		background: var(--color-active-fill);
		box-shadow: inset calc(-1 * var(--active-bar)) 0 0 var(--color-accent);
	}
	.tile.is-selected .tile-sub {
		color: var(--color-text);
	}
	.tile:hover,
	.tile.is-hover {
		background: var(--color-accent);
		color: var(--color-on-accent);
		box-shadow: var(--glow) var(--color-accent);
	}
	.tile:hover .tile-sub,
	.tile.is-hover .tile-sub {
		color: var(--color-on-accent);
	}
	.tile:disabled {
		background: var(--color-disabled);
		color: var(--color-disabled-text);
		box-shadow: none;
		cursor: not-allowed;
	}
	.tile:disabled .tile-sub {
		color: var(--color-disabled-text);
	}
	.tile:disabled:hover {
		background: var(--color-disabled-text);
		color: var(--color-disabled);
	}
	.tile:disabled:hover .tile-sub {
		color: var(--color-disabled);
	}

	.opportunities,
	.contrast {
		width: 100%;
		border-collapse: collapse;
		margin-bottom: 1rem;
	}
	th {
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		color: var(--color-text-muted);
		text-align: left;
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--color-accent);
	}
	td {
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--color-line);
	}
	.opportunities tbody tr {
		background: var(--color-surface);
	}
	.opportunities tbody tr:hover {
		background: var(--color-surface-raised);
	}
	.site {
		display: block;
		color: var(--color-text-strong);
		font-family: var(--font-display);
		text-transform: uppercase;
	}
	.where,
	.unit {
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}
	.num {
		font-variant-numeric: tabular-nums;
	}
	.card {
		max-width: 22rem;
		background: var(--color-surface);
		border: 1px solid var(--color-line);
		border-left: 3px solid var(--color-accent);
		padding: 0.75rem 1rem;
	}
	.card dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.25rem 1rem;
		margin: 0.5rem 0 0;
	}
	.card dt {
		font-size: var(--text-label);
		letter-spacing: var(--tracking-caps);
		color: var(--color-text-muted);
	}
	.card dd {
		margin: 0;
	}

	.powers {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
		gap: 0.5rem;
	}
	.power {
		display: grid;
		grid-template-columns: 3rem 1fr;
		grid-template-areas: 'icon name' 'icon colours' 'icon badge';
		gap: 0.125rem 0.75rem;
		padding: 0.75rem;
		background: var(--color-surface);
		border: 1px solid var(--accent);
	}
	.insignia {
		grid-area: icon;
		display: block;
		width: 3rem;
		height: 3rem;
		background: var(--accent);
		mask: var(--src) center / contain no-repeat;
	}
	.kaine-large {
		width: 12rem;
		height: 12rem;
	}
	.power-name {
		grid-area: name;
		color: var(--accent);
		font-family: var(--font-display);
		text-transform: uppercase;
	}
	.power-colours {
		grid-area: colours;
		display: flex;
		gap: 0.375rem;
		align-items: center;
	}
	.chip {
		width: 0.875rem;
		height: 0.875rem;
		display: inline-block;
	}
	.note {
		font-size: var(--text-small);
		color: var(--color-text-muted);
	}
	.badge {
		grid-area: badge;
		justify-self: start;
		font-size: 0.75rem;
		letter-spacing: var(--tracking-caps);
		color: var(--accent);
		border: 1px solid var(--accent);
		padding: 0 0.375rem;
	}

	.sample {
		display: inline-block;
		padding: 0.125rem 0.5rem;
		border: 1px solid var(--color-line);
	}
</style>
