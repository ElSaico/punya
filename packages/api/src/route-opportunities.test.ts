import {
	recordUnknownSystemName,
	writeObservations,
	type MarketObservation,
	type StationObservation,
	type SystemObservation
} from '@punya/db';
import { startTestDatabase, type TestDatabase } from '@punya/db/testing';
import type { Power } from '@punya/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';

const NOW = new Date('2026-12-02T18:00:00Z');
const OBSERVED = new Date('2026-12-02T17:00:00Z');
/** Older than the default maximum Data Age of 7 days. */
const STALE = new Date('2026-11-22T17:00:00Z');

let nextId64 = 5000n;

/** A system at `at`, Unoccupied unless `controlledBy` names its State and Power. */
function system(
	name: string,
	at: [number, number, number],
	controlledBy?: [SystemObservation['powerplayState'], Power]
): SystemObservation {
	const [x, y, z] = at;
	const [powerplayState, controllingPower] = controlledBy ?? ['Unoccupied', null];
	return {
		id64: nextId64++,
		name,
		x,
		y,
		z,
		powerplayState,
		controllingPower,
		powers: controllingPower === null ? [] : [controllingPower],
		observedAt: OBSERVED
	};
}

let nextStationId = 9000;

interface StationOptions {
	type?: string;
	pad?: 'S' | 'M' | 'L' | null;
	observedAt?: Date;
	marketObservedAt?: Date;
	/** `[commodity, buy price, stock]` lines the market sells. */
	sells?: [string, number, number?][];
	/** `[commodity, sale price, demand]` lines the market buys. */
	buys?: [string, number, number?][];
}

/** A station with a market in `where`, and that market. */
function market(
	where: SystemObservation,
	name: string,
	{
		type = 'Coriolis',
		pad = 'L',
		observedAt = OBSERVED,
		marketObservedAt = OBSERVED,
		sells = [],
		buys = []
	}: StationOptions
): { station: StationObservation; market: MarketObservation } {
	const id = nextStationId++;
	return {
		station: {
			id,
			systemId64: where.id64,
			name,
			type,
			landingPad: pad,
			services: ['dock', 'commodities'],
			observedAt
		},
		market: {
			stationId: id,
			observedAt: marketObservedAt,
			commodities: [
				...sells.map(([commodity, buyPrice, stock = 1000]) => ({
					commodity,
					buyPrice,
					sellPrice: Math.floor(buyPrice * 0.9),
					stock,
					demand: 0
				})),
				...buys.map(([commodity, sellPrice, demand = 1000]) => ({
					commodity,
					buyPrice: 0,
					sellPrice,
					stock: 0,
					demand
				}))
			]
		}
	};
}

const SOL = system('Sol', [0, 0, 0]);
/** Fortified by Denton Patreus: a Supporting System of systems within 20 ly. */
const PATREUS_FORT = system('Patreus Fort', [10, 0, 0], ['Fortified', 'Denton Patreus']);
/** Unoccupied, 15 ly from Patreus Fort: Acquisition for Patreus. */
const FRONTIER = system('Frontier', [25, 0, 0]);
/** Exploited by Patreus: Reinforcement, but no Supporting System. */
const PATREUS_HOME = system('Patreus Home', [0, 10, 0], ['Exploited', 'Denton Patreus']);
/** Another Exploited Patreus system, for a destination with many origins. */
const PATREUS_HUB = system('Patreus Hub', [0, 0, 10], ['Exploited', 'Denton Patreus']);
/** Exploited by Yuri Grom: Undermining for Patreus, which Trade cannot do. */
const GROM_HOLD = system('Grom Hold', [0, -10, 0], ['Exploited', 'Yuri Grom']);
/** Exploited by Patreus, 60 ly from Sol: beyond the 50 ly searched. */
const BEYOND = system('Beyond', [60, 0, 0], ['Exploited', 'Denton Patreus']);

const ENDS = [
	// Reinforcement destination; its origins span the 40% threshold, landing pads and range.
	market(PATREUS_HOME, 'Home Market', { buys: [['gold', 140]] }),
	market(SOL, 'Cheap Gold', { sells: [['gold', 100]] }),
	market(SOL, 'Pricey Gold', { sells: [['gold', 101]] }),
	market(SOL, 'Medium Pad Gold', { pad: 'M', sells: [['gold', 94]] }),
	market(SOL, 'Unknown Pad Gold', { pad: null, sells: [['gold', 96]] }),
	market(BEYOND, 'Beyond Gold', { sells: [['gold', 10]] }),
	market(SOL, 'Carrier Gold', { type: 'FleetCarrier', sells: [['gold', 20]] }),
	market(PATREUS_HOME, 'Carrier Buyer', { type: 'FleetCarrier', buys: [['gold', 1000]] }),
	market(PATREUS_HOME, 'Stale Buyer', { marketObservedAt: STALE, buys: [['gold', 900]] }),
	// Two qualifying commodities between two markets: the one with the most profit per ton, coffee
	// at 300 (75%), is returned rather than the one with the higher ratio, tea at 200 (200%).
	market(PATREUS_HOME, 'Spice Market', {
		buys: [
			['tea', 300],
			['coffee', 700]
		]
	}),
	market(SOL, 'Spice Source', {
		sells: [
			['tea', 100],
			['coffee', 400]
		]
	}),
	// Four origins for one destination: the three most profitable are kept.
	market(PATREUS_HUB, 'Hub Market', { buys: [['silver', 200]] }),
	...[110, 100, 90, 80].map((price) =>
		market(SOL, `Silver ${price}`, { sells: [['silver', price]] })
	),
	// Acquisition destination: only Supporting System origins count, however profitable the others.
	market(FRONTIER, 'Frontier Market', { buys: [['platinum', 400]] }),
	market(PATREUS_HOME, 'Unsupported Platinum', { sells: [['platinum', 10]] }),
	...[100, 110, 120].map((price) =>
		market(PATREUS_FORT, `Fort Platinum ${price}`, { sells: [['platinum', price]] })
	),
	// Undermining destination.
	market(GROM_HOLD, 'Grom Market', { buys: [['gold', 1000]] })
];

describe('GET /activities/trade/opportunities', () => {
	let testDb: TestDatabase;

	beforeAll(async () => {
		testDb = await startTestDatabase();
		await writeObservations(testDb.db, {
			systems: [SOL, PATREUS_FORT, FRONTIER, PATREUS_HOME, PATREUS_HUB, GROM_HOLD, BEYOND],
			stations: ENDS.map(({ station }) => station),
			markets: ENDS.map(({ market }) => market)
		});
		await recordUnknownSystemName(testDb.db, 'Nowhere', NOW);
	});

	afterAll(() => testDb?.stop());

	async function opportunities(query: Record<string, string>, activity = 'trade') {
		const app = createApp({
			db: testDb.db,
			now: () => NOW,
			fetch: () => Promise.reject(new Error('offline'))
		});
		return app.request(
			`/activities/${activity}/opportunities?${new URLSearchParams(query).toString()}`
		);
	}

	const patreus = { ref: 'Sol', power: 'Denton Patreus', maxDistance: '50' };

	interface Candidate {
		origin: { kind: string; name: string; system: { name: string }; distanceLy: number };
		destination: { name: string; system: { name: string }; distanceLy: number };
		distanceLy: number;
		commodity: string;
		creditsPerTon: number;
		profitRatio: number;
		observedAt: Record<string, string>;
	}

	async function candidates(query: Record<string, string> = patreus): Promise<Candidate[]> {
		const response = await opportunities(query);
		expect(response.status).toBe(200);
		return ((await response.json()) as { candidates: Candidate[] }).candidates;
	}

	/** `origin → destination` for each candidate, in order. */
	async function pairs(query: Record<string, string> = patreus): Promise<string[]> {
		return (await candidates(query)).map(
			({ origin, destination }) => `${origin.name} → ${destination.name}`
		);
	}

	/** The origins returned for `destination`, in order. */
	async function originsOf(
		destination: string,
		query: Record<string, string> = patreus
	): Promise<string[]> {
		return (await candidates(query))
			.filter((candidate) => candidate.destination.name === destination)
			.map(({ origin }) => origin.name);
	}

	it('returns both ends with their systems and distances, the commodity, its profit and when each input was observed', async () => {
		const found = (await candidates()).find(
			({ origin, destination }) =>
				origin.name === 'Cheap Gold' && destination.name === 'Home Market'
		);

		expect(found).toMatchObject({
			origin: {
				kind: 'station',
				name: 'Cheap Gold',
				system: { name: 'Sol', state: 'Unoccupied' },
				distanceLy: 0
			},
			destination: {
				name: 'Home Market',
				system: { name: 'Patreus Home', state: 'Exploited', controllingPower: 'Denton Patreus' },
				distanceLy: 10
			},
			distanceLy: 10,
			commodity: 'gold',
			creditsPerTon: 40,
			profitRatio: 0.4
		});
		expect(Object.keys(found ?? {}).sort()).toEqual([
			'commodity',
			'creditsPerTon',
			'destination',
			'distanceLy',
			'observedAt',
			'origin',
			'profitRatio'
		]);
		expect(found?.observedAt).toEqual({
			originSystem: OBSERVED.toISOString(),
			destinationSystem: OBSERVED.toISOString(),
			origin: OBSERVED.toISOString(),
			destination: OBSERVED.toISOString(),
			originMarket: OBSERVED.toISOString(),
			destinationMarket: OBSERVED.toISOString()
		});
	});

	it('returns a pairing at 40% profit but not one at 39%', async () => {
		const origins = await originsOf('Home Market');

		expect(origins).toContain('Cheap Gold');
		expect(origins).not.toContain('Pricey Gold');
	});

	it('returns the commodity with the most profit per ton between two markets', async () => {
		const found = (await candidates()).filter(
			({ destination }) => destination.name === 'Spice Market'
		);

		expect(found.map(({ commodity, creditsPerTon }) => [commodity, creditsPerTon])).toEqual([
			['coffee', 300]
		]);
	});

	it('leaves out origins beyond maxDistance, even the most profitable', async () => {
		expect(await originsOf('Home Market')).not.toContain('Beyond Gold');
	});

	it('never uses a fleet carrier as either end', async () => {
		const found = await pairs();

		expect(found.filter((pair) => pair.includes('Carrier'))).toEqual([]);
	});

	it('keeps the three most profitable origins of a destination, best first', async () => {
		expect(await originsOf('Hub Market')).toEqual(['Silver 80', 'Silver 90', 'Silver 100']);
	});

	it('returns an Acquisition destination only from Supporting System origins, which fill its three places', async () => {
		const found = (await candidates()).filter(
			({ destination }) => destination.name === 'Frontier Market'
		);

		expect(found.map(({ origin }) => origin.name)).toEqual([
			'Fort Platinum 100',
			'Fort Platinum 110',
			'Fort Platinum 120'
		]);
		expect(found[0]?.observedAt.supportingSystem).toBe(OBSERVED.toISOString());
	});

	it('returns nothing for a destination where Trade earns no Merits: Undermining', async () => {
		expect(await originsOf('Grom Market')).toEqual([]);
	});

	it('excludes stations with a smaller or unknown landing pad when a pad is given', async () => {
		expect(await originsOf('Home Market')).toEqual(
			expect.arrayContaining(['Medium Pad Gold', 'Unknown Pad Gold'])
		);

		const large = await originsOf('Home Market', { ...patreus, pad: 'L' });

		expect(large).toContain('Cheap Gold');
		expect(large).not.toContain('Medium Pad Gold');
		expect(large).not.toContain('Unknown Pad Gold');
	});

	it('leaves out a pairing with a market older than the maximum Data Age', async () => {
		expect(await originsOf('Stale Buyer')).toEqual([]);
		expect(await originsOf('Stale Buyer', { ...patreus, maxAge: '30' })).not.toEqual([]);
	});

	it('orders by the destination’s distance from the Reference System, then by profit', async () => {
		const found = await candidates();
		const distances = found.map(({ destination }) => destination.distanceLy);

		expect(distances).toEqual([...distances].sort((a, b) => a - b));
		expect(await originsOf('Home Market')).toEqual([
			'Medium Pad Gold',
			'Unknown Pad Gold',
			'Cheap Gold'
		]);
	});

	it('returns at most 500 candidates, keeping the nearest destinations', async () => {
		const near = system('Crowded Near', [1000, 0, 0], ['Exploited', 'Denton Patreus']);
		const far = system('Crowded Far', [1020, 0, 0], ['Exploited', 'Denton Patreus']);
		const ends = [
			...Array.from({ length: 100 }, (_, i) =>
				market(near, `Near ${i}`, { buys: [['gold', 500]] })
			),
			...Array.from({ length: 100 }, (_, i) => market(far, `Far ${i}`, { buys: [['gold', 500]] })),
			...[100, 110, 120].map((price) =>
				market(near, `Source ${price}`, { sells: [['gold', price]] })
			)
		];
		await writeObservations(testDb.db, {
			systems: [near, far],
			stations: ends.map(({ station }) => station),
			markets: ends.map(({ market }) => market)
		});

		const found = await candidates({ ...patreus, ref: 'Crowded Near', maxDistance: '30' });

		expect(found).toHaveLength(500);
		expect(found.filter(({ destination }) => destination.name.startsWith('Near'))).toHaveLength(
			300
		);
	});

	it('lets Cloudflare cache results for about 2 minutes', async () => {
		const response = await opportunities(patreus);

		expect(response.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=120');
	});

	it.each([
		['an unknown Power', { ...patreus, power: 'Jameson' }],
		['a maximum distance that is not a positive number', { ...patreus, maxDistance: '0' }],
		['a maximum Data Age that is not a positive number', { ...patreus, maxAge: '-1' }],
		['an unknown landing pad', { ...patreus, pad: 'XL' }],
		['no Reference System', { power: 'Denton Patreus', maxDistance: '50' }]
	])('rejects a search with %s', async (_, query) => {
		const response = await opportunities(query);

		expect(response.status).toBe(400);
	});

	it('answers 404 for a Reference System no source knows', async () => {
		expect((await opportunities({ ...patreus, ref: 'Nowhere' })).status).toBe(404);
	});

	it('answers 502 when the Reference System must be resolved and EDSM and Spansh cannot be reached', async () => {
		const response = await opportunities({ ...patreus, ref: 'Colonia' });

		expect(response.status).toBe(502);
		expect(response.headers.get('cache-control')).toBe('no-store');
	});
});

describe('GET /activities/power-commodities/opportunities', () => {
	let testDb: TestDatabase;

	/** A station in `where`, with a Power Contact unless `contact` is false. */
	function contact(
		where: SystemObservation,
		name: string,
		{ contact = true }: { contact?: boolean } = {}
	): StationObservation {
		return {
			id: nextStationId++,
			systemId64: where.id64,
			name,
			type: 'Orbis',
			landingPad: 'L',
			services: contact ? ['dock', 'powerplay'] : ['dock'],
			observedAt: OBSERVED
		};
	}

	const SOL = system('Sol', [0, 0, 0]);
	/** Strongholds of Denton Patreus: origins for Reinforcement and Undermining. */
	const STRONG = system('Patreus Stronghold', [0, 0, 20], ['Stronghold', 'Denton Patreus']);
	const STRONG_TWO = system('Patreus Keep', [0, 0, -25], ['Stronghold', 'Denton Patreus']);
	/** A third Stronghold, 25 ly from Patreus Stronghold, with three Power Contacts of its own. */
	const CITADEL = system('Patreus Citadel', [0, 0, 45], ['Stronghold', 'Denton Patreus']);
	/** Fortified, 15 ly from Frontier: its Supporting System. */
	const FORT = system('Patreus Fort', [10, 0, 0], ['Fortified', 'Denton Patreus']);
	/** Unoccupied, supported only by Patreus Fort: both Strongholds are over 30 ly away. */
	const FRONTIER = system('Frontier', [25, 0, 0]);
	const HOME = system('Patreus Home', [0, 10, 0], ['Exploited', 'Denton Patreus']);
	const GROM = system('Grom Hold', [0, -10, 0], ['Exploited', 'Yuri Grom']);
	/** A Stronghold of Yuri Grom with a Stronghold Carrier, which blocks Power Commodities. */
	const GROM_GUARDED = system('Grom Bastion', [0, -20, 0], ['Stronghold', 'Yuri Grom']);
	/** A Stronghold of Yuri Grom seen without a Stronghold Carrier. */
	const GROM_OPEN = system('Grom Open', [0, -15, 5], ['Stronghold', 'Yuri Grom']);

	const STATIONS = [
		contact(STRONG, 'Strong Contact'),
		contact(STRONG, 'Strong Annex'),
		contact(STRONG, 'Strong Port', { contact: false }),
		contact(STRONG_TWO, 'Keep Contact'),
		contact(FORT, 'Fort Contact'),
		contact(FRONTIER, 'Frontier Contact'),
		contact(HOME, 'Home Contact'),
		contact(HOME, 'Home Port', { contact: false }),
		contact(GROM, 'Grom Contact'),
		contact(GROM_GUARDED, 'Bastion Contact'),
		contact(GROM_OPEN, 'Open Contact'),
		contact(CITADEL, 'Citadel Gate'),
		...['North', 'South', 'East'].map((wing) => contact(CITADEL, `Citadel ${wing}`))
	];
	const CARRIER_CHECKED = new Date('2026-12-01T12:00:00Z');

	beforeAll(async () => {
		testDb = await startTestDatabase();
		await writeObservations(testDb.db, {
			systems: [
				SOL,
				STRONG,
				STRONG_TWO,
				CITADEL,
				FORT,
				FRONTIER,
				HOME,
				GROM,
				GROM_GUARDED,
				GROM_OPEN
			],
			stations: STATIONS
		});
		await writeObservations(testDb.db, {
			strongholdCarriers: [
				{ systemId64: GROM_GUARDED.id64, present: true, observedAt: CARRIER_CHECKED },
				{ systemId64: GROM_OPEN.id64, present: false, observedAt: CARRIER_CHECKED }
			]
		});
	});

	afterAll(() => testDb?.stop());

	interface Candidate {
		origin: { kind: string; name: string };
		destination: { name: string };
		observedAt: Record<string, string>;
	}

	async function candidates(): Promise<Candidate[]> {
		const app = createApp({
			db: testDb.db,
			now: () => NOW,
			fetch: () => Promise.reject(new Error('offline'))
		});
		const query = new URLSearchParams({ ref: 'Sol', power: 'Denton Patreus', maxDistance: '50' });
		const response = await app.request(
			`/activities/power-commodities/opportunities?${query.toString()}`
		);
		expect(response.status).toBe(200);
		return ((await response.json()) as { candidates: Candidate[] }).candidates;
	}

	async function originsOf(destination: string): Promise<string[]> {
		return (await candidates())
			.filter((candidate) => candidate.destination.name === destination)
			.map(({ origin }) => origin.name);
	}

	it('returns Acquisition Routes only from a Supporting System, with when it was observed', async () => {
		const found = (await candidates()).filter(
			({ destination }) => destination.name === 'Frontier Contact'
		);

		expect(found.map(({ origin }) => origin.name)).toEqual(['Fort Contact']);
		expect(found[0]).toMatchObject({ origin: { kind: 'station' } });
		expect(Object.keys(found[0] ?? {}).sort()).toEqual([
			'destination',
			'distanceLy',
			'observedAt',
			'origin'
		]);
		expect(found[0]?.observedAt).toEqual({
			originSystem: OBSERVED.toISOString(),
			destinationSystem: OBSERVED.toISOString(),
			origin: OBSERVED.toISOString(),
			destination: OBSERVED.toISOString(),
			supportingSystem: OBSERVED.toISOString()
		});
	});

	it('returns Reinforcement Routes from the Pledged Power’s Strongholds, nearest first', async () => {
		expect(await originsOf('Home Contact')).toEqual([
			'Strong Contact',
			'Strong Annex',
			'Keep Contact'
		]);
	});

	it('never returns a Reinforcement Route within one Stronghold, even when its own contacts are nearest', async () => {
		expect(await originsOf('Citadel Gate')).toEqual([
			'Strong Contact',
			'Strong Annex',
			'Keep Contact'
		]);
	});

	it('returns Undermining Routes from the Pledged Power’s Strongholds', async () => {
		expect(await originsOf('Grom Contact')).toEqual([
			'Strong Contact',
			'Strong Annex',
			'Keep Contact'
		]);
	});

	it('never uses a station without a Power Contact as either end', async () => {
		const found = await candidates();
		const names = found.flatMap(({ origin, destination }) => [origin.name, destination.name]);

		expect(names).not.toContain('Strong Port');
		expect(names).not.toContain('Home Port');
	});

	it('returns no Undermining Route into a Stronghold Carrier’s system, and dates the absence of one', async () => {
		expect(await originsOf('Bastion Contact')).toEqual([]);

		const open = (await candidates()).find(
			({ destination }) => destination.name === 'Open Contact'
		);

		expect(open?.observedAt.strongholdCarrier).toBe(CARRIER_CHECKED.toISOString());
	});
});

describe('GET /activities/mining/opportunities', () => {
	let testDb: TestDatabase;

	const SOL = system('Sol', [0, 0, 0]);
	/** Fortified by Patreus: a Supporting System of Frontier, 15 ly away. */
	const FORT = system('Patreus Fort', [10, 0, 0], ['Fortified', 'Denton Patreus']);
	const FRONTIER = system('Frontier', [25, 0, 0]);
	const HOME = system('Patreus Home', [0, 10, 0], ['Exploited', 'Denton Patreus']);
	/** Another Patreus system, 10 ly from Home, with a ring of its own. */
	const NEIGHBOUR = system('Patreus Neighbour', [0, 20, 0], ['Exploited', 'Denton Patreus']);
	const GROM = system('Grom Hold', [0, -10, 0], ['Exploited', 'Yuri Grom']);
	/** Unoccupied, contested by Patreus and Zemina Torval, supported by West Fort, which has no ring. */
	const TORVAL_CONTESTED = system('Torval Contest', [-40, 0, 0]);
	const WEST_FORT = system('Patreus West Fort', [-30, 0, 0], ['Fortified', 'Denton Patreus']);
	/** Unoccupied, contested by Patreus and Yuri Grom, who is not vulnerable to Mining. */
	const GROM_CONTESTED = system('Grom Contest', [0, 0, -40]);
	const SOUTH_FORT = system('Patreus South Fort', [0, 0, -30], ['Fortified', 'Denton Patreus']);

	/** A ring in `where` with a hotspot for each commodity. */
	function ring(where: SystemObservation, name: string, commodities: string[]) {
		return {
			ring: { systemId64: where.id64, name, type: 'Metal Rich', observedAt: OBSERVED },
			hotspots: commodities.map((commodity) => ({
				systemId64: where.id64,
				ringName: name,
				commodity,
				count: 1,
				observedAt: OBSERVED
			}))
		};
	}

	const RINGS = [
		ring(HOME, 'Patreus Home A Ring', ['platinum', 'painite']),
		// Musgravite pays most at Home Refinery, but these rings are in another system.
		...['A', 'B', 'C'].map((letter) =>
			ring(NEIGHBOUR, `Patreus Neighbour ${letter} Ring`, ['musgravite'])
		),
		ring(FORT, 'Patreus Fort A Ring', ['platinum']),
		ring(FRONTIER, 'Frontier A Ring', ['platinum']),
		ring(GROM, 'Grom Hold A Ring', ['painite']),
		ring(TORVAL_CONTESTED, 'Torval Contest A Ring', ['platinum']),
		ring(GROM_CONTESTED, 'Grom Contest A Ring', ['platinum'])
	];
	const MARKETS = [
		// Pays more for painite than platinum, so the Home ring is sold as painite here.
		market(HOME, 'Home Refinery', {
			buys: [
				['platinum', 200000],
				['painite', 300000],
				['musgravite', 500000]
			]
		}),
		market(FRONTIER, 'Frontier Refinery', { buys: [['platinum', 200000]] }),
		market(GROM, 'Grom Refinery', { buys: [['painite', 300000]] }),
		market(TORVAL_CONTESTED, 'Torval Refinery', { buys: [['platinum', 200000]] }),
		market(GROM_CONTESTED, 'Grom Contest Refinery', { buys: [['platinum', 200000]] })
	];

	beforeAll(async () => {
		testDb = await startTestDatabase();
		const contested = (rival: Power): Pick<SystemObservation, 'powers' | 'conflictProgress'> => ({
			powers: ['Denton Patreus', rival],
			conflictProgress: [
				{ power: 'Denton Patreus', progress: 0.5 },
				{ power: rival, progress: 0.4 }
			]
		});
		await writeObservations(testDb.db, {
			systems: [
				SOL,
				FORT,
				FRONTIER,
				HOME,
				NEIGHBOUR,
				GROM,
				WEST_FORT,
				SOUTH_FORT,
				{ ...TORVAL_CONTESTED, ...contested('Zemina Torval') },
				{ ...GROM_CONTESTED, ...contested('Yuri Grom') }
			],
			stations: MARKETS.map(({ station }) => station),
			markets: MARKETS.map(({ market }) => market),
			rings: RINGS.map(({ ring }) => ring),
			hotspots: RINGS.flatMap(({ hotspots }) => hotspots)
		});
	});

	afterAll(() => testDb?.stop());

	interface Candidate {
		origin: { kind: string; name: string; system: { name: string } };
		destination: { name: string };
		commodity: string;
		creditsPerTon: number;
		observedAt: Record<string, string>;
	}

	async function candidates(): Promise<Candidate[]> {
		const app = createApp({
			db: testDb.db,
			now: () => NOW,
			fetch: () => Promise.reject(new Error('offline'))
		});
		const query = new URLSearchParams({ ref: 'Sol', power: 'Denton Patreus', maxDistance: '50' });
		const response = await app.request(`/activities/mining/opportunities?${query.toString()}`);
		expect(response.status).toBe(200);
		return ((await response.json()) as { candidates: Candidate[] }).candidates;
	}

	async function ringsFor(destination: string): Promise<string[]> {
		return (await candidates())
			.filter((candidate) => candidate.destination.name === destination)
			.map(({ origin }) => origin.name);
	}

	it('returns Reinforcement Routes only from a ring in the same system, however well other rings’ commodities pay, as the commodity the market pays most for', async () => {
		const found = (await candidates()).filter(
			({ destination }) => destination.name === 'Home Refinery'
		);

		expect(found).toHaveLength(1);
		expect(found[0]).toMatchObject({
			origin: { kind: 'ring', name: 'Patreus Home A Ring', system: { name: 'Patreus Home' } },
			commodity: 'painite',
			creditsPerTon: 300000
		});
		expect(found[0]?.observedAt).toEqual({
			originSystem: OBSERVED.toISOString(),
			destinationSystem: OBSERVED.toISOString(),
			origin: OBSERVED.toISOString(),
			destination: OBSERVED.toISOString(),
			hotspot: OBSERVED.toISOString(),
			destinationMarket: OBSERVED.toISOString()
		});
	});

	it('returns Undermining Routes from a ring in the same system', async () => {
		expect(await ringsFor('Grom Refinery')).toEqual(['Grom Hold A Ring']);
	});

	it('returns Acquisition Routes from a ring in a Supporting System, not one in the destination’s own system', async () => {
		expect(await ringsFor('Frontier Refinery')).toEqual(['Patreus Fort A Ring']);
	});

	it('returns a ring in a Contested System’s own system when a rival there is vulnerable to Mining', async () => {
		expect(await ringsFor('Torval Refinery')).toEqual(['Torval Contest A Ring']);
		expect(await ringsFor('Grom Contest Refinery')).toEqual([]);
	});
});
