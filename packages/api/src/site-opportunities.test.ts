import { startTestDatabase, type TestDatabase } from '@punya/db/testing';
import { ingestEddnMessage } from '@punya/listener';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.ts';

const NOW = new Date('2026-12-02T18:00:00Z');
const OBSERVED = '2026-12-02T17:00:00Z';

type Coordinates = [number, number, number];

interface Envelope {
	schema: 'journal' | 'fsssignaldiscovered';
	message: Record<string, unknown>;
}

/** An EDDN message as a Live client sends it, received when it was dated. */
function eddn({ schema, message }: Envelope): string {
	return JSON.stringify({
		$schemaRef: `https://eddn.edcd.io/schemas/${schema}/1`,
		header: { uploaderID: 'test', gameversion: '4.4.2.1', gatewayTimestamp: message.timestamp },
		message
	});
}

interface SystemFixture {
	name: string;
	id64: number;
	at: Coordinates;
}

interface Standing {
	state?: 'Exploited' | 'Fortified' | 'Stronghold';
	controllingPower?: string;
	powers?: string[];
	conflictProgress?: [string, number][];
	timestamp?: string;
}

/** An FSDJump into `system`, with its Powerplay standing; Unoccupied unless a state is given. */
function fsdJump(system: SystemFixture, standing: Standing = {}): string {
	const { state, controllingPower, powers = [], conflictProgress, timestamp = OBSERVED } = standing;
	return eddn({
		schema: 'journal',
		message: {
			timestamp,
			event: 'FSDJump',
			StarSystem: system.name,
			SystemAddress: system.id64,
			StarPos: system.at,
			Population: 1000,
			...(state === undefined
				? {}
				: {
						PowerplayState: state,
						ControllingPower: controllingPower,
						PowerplayStateControlProgress: 0.5
					}),
			Powers: powers,
			...(conflictProgress === undefined
				? {}
				: {
						PowerplayConflictProgress: conflictProgress.map(([power, progress]) => ({
							Power: power,
							ConflictProgress: progress
						}))
					})
		}
	});
}

/** FSS signals discovered in `system`, each a `[SignalType, SignalName]` pair. */
function fssSignals(
	system: SystemFixture,
	signals: [string, string][],
	timestamp = OBSERVED
): string {
	return eddn({
		schema: 'fsssignaldiscovered',
		message: {
			event: 'FSSSignalDiscovered',
			timestamp,
			SystemAddress: system.id64,
			StarSystem: system.name,
			StarPos: system.at,
			signals: signals.map(([type, name]) => ({
				timestamp,
				SignalName: name,
				SignalType: type
			}))
		}
	});
}

/** A commander docking at a station in `system`. */
function docked(
	system: SystemFixture,
	station: { id: number; name: string; type: string },
	timestamp = OBSERVED
): string {
	return eddn({
		schema: 'journal',
		message: {
			timestamp,
			event: 'Docked',
			StarSystem: system.name,
			SystemAddress: system.id64,
			StarPos: system.at,
			MarketID: station.id,
			StationName: station.name,
			StationType: station.type,
			LandingPads: { Small: 4, Medium: 4, Large: 2 }
		}
	});
}

const SOL: SystemFixture = { name: 'Sol', id64: 10477373803, at: [0, 0, 0] };
/** A Fortified system of Denton Patreus, 10 ly from Sol. */
const PATREUS_FORTIFIED: SystemFixture = { name: 'Patreus Fort', id64: 1001, at: [10, 0, 0] };
/** Unoccupied, 15 ly from Patreus Fort: within its 20 ly Supporting System range. */
const IN_PATREUS_RANGE: SystemFixture = { name: 'Supported Void', id64: 1002, at: [25, 0, 0] };
/** Unoccupied, 25 ly from Patreus Fort: beyond its range. */
const OUT_OF_RANGE: SystemFixture = { name: 'Lonely Void', id64: 1003, at: [-15, 0, 0] };
/** Controlled by Yuri Grom, so Undermining for Patreus; 5 ly from Sol. */
const GROM_EXPLOITED: SystemFixture = { name: 'Grom Hold', id64: 1004, at: [0, 5, 0] };
/** Controlled by Archon Delaine, who is vulnerable to Bounty Hunting; 5 ly from Sol. */
const DELAINE_EXPLOITED: SystemFixture = { name: 'Delaine Hold', id64: 1005, at: [0, -5, 0] };
/** Denton Patreus's Capital, 45 ly from Sol and over 30 ly from every Unoccupied system here. */
const PATREUS_CAPITAL: SystemFixture = { name: 'Eotienses', id64: 1006, at: [0, 0, 45] };
/** Unoccupied, within Patreus Fort's range, with Patreus and Grom past the conflict threshold. */
const CONTESTED: SystemFixture = { name: 'Contested Void', id64: 1007, at: [20, 5, 0] };
/** A Stronghold of Yuri Grom with a Stronghold Carrier; 45 ly from Sol, out of range of the Unoccupied systems. */
const GROM_STRONGHOLD: SystemFixture = { name: 'Grom Bastion', id64: 1008, at: [0, -45, 0] };
/** A Stronghold of Yuri Grom that an arrival list showed without a Stronghold Carrier; 45 ly from Sol. */
const GROM_UNGUARDED: SystemFixture = { name: 'Grom Open', id64: 1009, at: [0, 45, 0] };

describe('GET /activities/{site activity}/opportunities', () => {
	let testDb: TestDatabase;

	beforeAll(async () => {
		testDb = await startTestDatabase();
		for (const message of [
			fsdJump(SOL),
			fsdJump(PATREUS_FORTIFIED, {
				state: 'Fortified',
				controllingPower: 'Denton Patreus',
				powers: ['Denton Patreus']
			}),
			fssSignals(
				PATREUS_FORTIFIED,
				[['Megaship', 'Hydra-Class Cargo Ship']],
				'2026-12-02T16:00:00Z'
			),
			fsdJump(IN_PATREUS_RANGE, { timestamp: '2026-12-02T15:00:00Z' }),
			fssSignals(IN_PATREUS_RANGE, [['Megaship', 'Lowell-Class Science Vessel']]),
			fsdJump(OUT_OF_RANGE),
			fssSignals(OUT_OF_RANGE, [['Megaship', 'Demeter-Class Agricultural Vessel']]),
			fsdJump(GROM_EXPLOITED, {
				state: 'Exploited',
				controllingPower: 'Yuri Grom',
				powers: ['Yuri Grom']
			}),
			// Seen 10 days ago: it may have moved on since.
			fssSignals(GROM_EXPLOITED, [['Megaship', 'Long-Gone Hauler']], '2026-11-22T17:00:00Z'),
			fssSignals(GROM_EXPLOITED, [['ResourceExtraction', 'Grom RES']]),
			fsdJump(DELAINE_EXPLOITED, {
				state: 'Exploited',
				controllingPower: 'Archon Delaine',
				powers: ['Archon Delaine']
			}),
			fssSignals(DELAINE_EXPLOITED, [['ResourceExtraction', 'Delaine RES']]),
			fssSignals(PATREUS_FORTIFIED, [['Combat', '$Warzone_PointRace_Low:#index=1;']]),
			fsdJump(PATREUS_CAPITAL, {
				state: 'Stronghold',
				controllingPower: 'Denton Patreus',
				powers: ['Denton Patreus']
			}),
			fssSignals(PATREUS_CAPITAL, [['Megaship', 'Capital Flagship']]),
			fsdJump(CONTESTED, {
				powers: ['Denton Patreus', 'Yuri Grom'],
				conflictProgress: [
					['Denton Patreus', 0.4],
					['Yuri Grom', 0.5]
				]
			}),
			fssSignals(CONTESTED, [['Megaship', 'Contested Cruiser']]),
			fsdJump(GROM_STRONGHOLD, {
				state: 'Stronghold',
				controllingPower: 'Yuri Grom',
				powers: ['Yuri Grom']
			}),
			fssSignals(
				GROM_STRONGHOLD,
				[
					['StationMegaShip', 'Stronghold Carrier'],
					['Megaship', 'Guarded Megaship']
				],
				'2026-12-02T16:30:00Z'
			),
			docked(GROM_STRONGHOLD, { id: 3001, name: 'Grom Ring', type: 'Orbis' }),
			fsdJump(GROM_UNGUARDED, {
				state: 'Stronghold',
				controllingPower: 'Yuri Grom',
				powers: ['Yuri Grom']
			}),
			fssSignals(
				GROM_UNGUARDED,
				[
					['NavBeacon', 'Nav Beacon'],
					['StationCoriolis', 'Grom Open Port']
				],
				'2026-11-30T17:00:00Z'
			),
			fssSignals(GROM_UNGUARDED, [['Megaship', 'Watched Megaship']]),
			docked(PATREUS_FORTIFIED, { id: 3002, name: 'Patreus Outpost', type: 'Outpost' }),
			docked(PATREUS_FORTIFIED, { id: 3003, name: 'Patreus Surface Port', type: 'CraterPort' }),
			docked(PATREUS_FORTIFIED, { id: 3004, name: 'X7Z-12B', type: 'FleetCarrier' })
		]) {
			await ingestEddnMessage(testDb.db, message);
		}
	});

	afterAll(() => testDb?.stop());

	async function opportunities(activity: string, query: Record<string, string>) {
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

	/** The names of the candidates `response` returned, in order. */
	async function names(response: Response): Promise<string[]> {
		const { candidates } = (await response.json()) as { candidates: { name: string }[] };
		return candidates.map(({ name }) => name);
	}

	it('returns megaships in a Friendly System, with their distance from the Reference System and when each input was observed', async () => {
		const response = await opportunities('megaship-scanning', patreus);

		expect(response.status).toBe(200);
		const body = (await response.json()) as { referenceSystem: unknown; candidates: unknown[] };
		expect(body.referenceSystem).toEqual({ name: 'Sol', x: 0, y: 0, z: 0 });
		expect(body.candidates).toContainEqual({
			kind: 'megaship',
			name: 'Hydra-Class Cargo Ship',
			distanceLy: 10,
			system: {
				name: 'Patreus Fort',
				state: 'Fortified',
				controllingPower: 'Denton Patreus',
				stateProgress: 0.5,
				supportedBy: [],
				conflictProgress: [],
				strongholdCarrier: false
			},
			observedAt: { system: '2026-12-02T17:00:00.000Z', signal: '2026-12-02T16:00:00.000Z' }
		});
	});

	it('returns Sites in an Unoccupied system only where a Supporting System of the Pledged Power covers it, observed when that system was', async () => {
		const response = await opportunities('megaship-scanning', patreus);
		const { candidates } = (await response.json()) as { candidates: unknown[] };

		expect(candidates).toContainEqual({
			kind: 'megaship',
			name: 'Lowell-Class Science Vessel',
			distanceLy: 25,
			system: {
				name: 'Supported Void',
				state: 'Unoccupied',
				supportedBy: ['Denton Patreus'],
				conflictProgress: [],
				strongholdCarrier: false
			},
			observedAt: {
				system: '2026-12-02T15:00:00.000Z',
				signal: '2026-12-02T17:00:00.000Z',
				supportingSystem: '2026-12-02T17:00:00.000Z'
			}
		});
		expect(await names(await opportunities('megaship-scanning', patreus))).not.toContain(
			'Demeter-Class Agricultural Vessel'
		);
	});

	it('leaves out Sites with an input older than the maximum Data Age, 7 days unless given', async () => {
		expect(await names(await opportunities('megaship-scanning', patreus))).not.toContain(
			'Long-Gone Hauler'
		);
		expect(
			await names(await opportunities('megaship-scanning', { ...patreus, maxAge: '14' }))
		).toContain('Long-Gone Hauler');
		expect(
			await names(await opportunities('megaship-scanning', { ...patreus, maxAge: '0.1' }))
		).toEqual(['Hydra-Class Cargo Ship', 'Contested Cruiser']);
	});

	it('returns Bounty Hunting sites only where Bounty Hunting earns Merits: Undermining only against Archon Delaine', async () => {
		const response = await opportunities('bounty-hunting', patreus);

		expect(await names(response)).toEqual(['Delaine RES', '$Warzone_PointRace_Low;']);
	});

	it('never returns a Capital, which cannot be reinforced or undermined', async () => {
		expect(await names(await opportunities('megaship-scanning', patreus))).not.toContain(
			'Capital Flagship'
		);
	});

	it("returns Sites in a Contested System with every Power's conflict progress", async () => {
		const response = await opportunities('megaship-scanning', patreus);
		const { candidates } = (await response.json()) as { candidates: { name: string }[] };

		expect(candidates.find(({ name }) => name === 'Contested Cruiser')).toMatchObject({
			system: {
				state: 'Unoccupied',
				supportedBy: ['Denton Patreus'],
				conflictProgress: [
					{ power: 'Denton Patreus', progress: 0.4 },
					{ power: 'Yuri Grom', progress: 0.5 }
				]
			}
		});
	});

	it('returns orbital ports for Holoscreen Hacking, even where a Stronghold Carrier is present, whose Data Age leaves the carrier out', async () => {
		const response = await opportunities('holoscreen-hacking', patreus);
		const { candidates } = (await response.json()) as { candidates: { name: string }[] };

		expect(candidates.map(({ name }) => name)).toEqual(['Patreus Outpost', 'Grom Ring']);
		expect(candidates[1]).toMatchObject({
			kind: 'station',
			system: { name: 'Grom Bastion', strongholdCarrier: true }
		});
		// A Stronghold Carrier blocks no hacking, so its presence is not an input.
		expect(candidates[1]).toHaveProperty('observedAt', {
			system: '2026-12-02T17:00:00.000Z',
			station: '2026-12-02T17:00:00.000Z'
		});
	});

	it('leaves out megaships where a Stronghold Carrier blocks Undermining', async () => {
		expect(await names(await opportunities('megaship-scanning', patreus))).not.toContain(
			'Guarded Megaship'
		);
	});

	it('returns at most 500 Sites, keeping the nearest', async () => {
		const near: SystemFixture = { name: 'Crowded Near', id64: 2001, at: [1000, 0, 0] };
		const far: SystemFixture = { name: 'Crowded Far', id64: 2002, at: [1020, 0, 0] };
		const megaships = (prefix: string) =>
			Array.from({ length: 300 }, (_, i): [string, string] => ['Megaship', `${prefix} ${i}`]);
		for (const system of [near, far]) {
			await ingestEddnMessage(
				testDb.db,
				fsdJump(system, {
					state: 'Exploited',
					controllingPower: 'Denton Patreus',
					powers: ['Denton Patreus']
				})
			);
		}
		await ingestEddnMessage(testDb.db, fssSignals(near, megaships('Near')));
		await ingestEddnMessage(testDb.db, fssSignals(far, megaships('Far')));

		const response = await opportunities('megaship-scanning', { ...patreus, ref: 'Crowded Near' });
		const found = await names(response);

		expect(found).toHaveLength(500);
		expect(found.filter((name) => name.startsWith('Near'))).toHaveLength(300);
	});

	it('lets Cloudflare cache results for about 2 minutes', async () => {
		const response = await opportunities('megaship-scanning', patreus);

		expect(response.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=120');
	});

	it('accepts a Power as Spansh spells it, and a landing pad, which no Site needs', async () => {
		const response = await opportunities('megaship-scanning', {
			...patreus,
			power: 'A. Lavigny-Duval',
			pad: 'S'
		});

		expect(response.status).toBe(200);
	});

	it.each([
		['no Power', { ref: 'Sol', maxDistance: '50' }],
		['an unknown Power', { ...patreus, power: 'Jameson' }],
		['no maximum distance', { ref: 'Sol', power: 'Denton Patreus' }],
		['a maximum distance that is not a positive number', { ...patreus, maxDistance: '-5' }],
		['a maximum Data Age that is not a positive number', { ...patreus, maxAge: 'week' }],
		['no Reference System', { power: 'Denton Patreus', maxDistance: '50' }],
		['an unknown landing pad', { ...patreus, pad: 'XL' }]
	])('rejects a search with %s', async (_, query) => {
		expect((await opportunities('megaship-scanning', query)).status).toBe(400);
	});

	it('answers 404 for an Activity that has no Sites', async () => {
		expect((await opportunities('exploration', patreus)).status).toBe(404);
	});

	it('answers 502 when the Reference System must be resolved and EDSM and Spansh cannot be reached', async () => {
		const response = await opportunities('megaship-scanning', { ...patreus, ref: 'Colonia' });

		expect(response.status).toBe(502);
		expect(response.headers.get('cache-control')).toBe('no-store');
	});

	it('returns Undermining megaships in a Stronghold without a Stronghold Carrier, observed when its absence was', async () => {
		const response = await opportunities('megaship-scanning', patreus);
		const { candidates } = (await response.json()) as { candidates: { name: string }[] };

		expect(candidates.find(({ name }) => name === 'Watched Megaship')).toMatchObject({
			system: { name: 'Grom Open', strongholdCarrier: false },
			observedAt: {
				system: '2026-12-02T17:00:00.000Z',
				signal: '2026-12-02T17:00:00.000Z',
				strongholdCarrier: '2026-11-30T17:00:00.000Z'
			}
		});
		expect(
			await names(await opportunities('megaship-scanning', { ...patreus, maxAge: '1' }))
		).not.toContain('Watched Megaship');
	});

	it('returns the nearest Sites first', async () => {
		const response = await opportunities('megaship-scanning', patreus);

		expect(await names(response)).toEqual([
			'Hydra-Class Cargo Ship',
			'Contested Cruiser',
			'Lowell-Class Science Vessel',
			'Watched Megaship'
		]);
	});
});
