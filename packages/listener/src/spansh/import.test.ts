import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { gzipSync } from 'node:zlib';
import {
	hotspots,
	marketCommodities,
	marketSnapshots,
	rings,
	stations,
	systems,
	type Database
} from '@punya/db';
import { startTestDatabase, type TestDatabase } from '@punya/db/testing';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { importSpanshDump } from './import.ts';

const FIXTURE = new URL('fixtures/galaxy-excerpt.json', import.meta.url);

/** A gzipped Spansh dump holding `lines`, one system each, laid out as Spansh writes them. */
function dump(lines: readonly string[]): Readable {
	const text = `[\n${lines.map((line) => `\t${line}`).join(',\n')}\n]\n`;
	return Readable.from([gzipSync(text)]);
}

async function fixtureLines(): Promise<string[]> {
	const text = await readFile(FIXTURE, 'utf8');
	return text
		.split('\n')
		.map((line) => line.trim().replace(/,$/, ''))
		.filter((line) => line.startsWith('{'));
}

describe('importSpanshDump', () => {
	let testDb: TestDatabase;
	let db: Database;
	let lines: string[];

	beforeAll(async () => {
		testDb = await startTestDatabase();
		db = testDb.db;
		lines = await fixtureLines();
		await importSpanshDump(db, dump(lines));
	});

	afterAll(() => testDb?.stop());

	async function system(name: string) {
		const [row] = await db.select().from(systems).where(eq(systems.name, name));
		return row;
	}

	it('stores a controlled system with its Powerplay State and normalised Power names', async () => {
		expect(await system('Achenar')).toMatchObject({
			id64: 164098653n,
			x: 67.5,
			y: -119.46875,
			z: 24.84375,
			powerplayState: 'Stronghold',
			controllingPower: 'Arissa Lavigny-Duval',
			powers: ['Arissa Lavigny-Duval', 'Aisling Duval', 'Denton Patreus', 'Zemina Torval'],
			stateProgress: 0.315581,
			reinforcement: 4147,
			undermining: 16166,
			conflictProgress: [],
			strongholdCarrier: false,
			observedAt: new Date('2026-11-30T21:42:40Z')
		});
	});

	it("stores an Unoccupied system with each Power's conflict progress", async () => {
		expect(await system('HR 517')).toMatchObject({
			powerplayState: 'Unoccupied',
			controllingPower: null,
			powers: ['Denton Patreus', 'Li Yong-Rui'],
			stateProgress: null,
			conflictProgress: [
				{ power: 'Denton Patreus', progress: 0.019458 },
				{ power: 'Li Yong-Rui', progress: 0 }
			],
			observedAt: new Date('2026-11-30T16:45:39Z')
		});
	});

	it('stores a populated system without Powerplay data as Unoccupied with no Powers', async () => {
		expect(await system('HIP 82691')).toMatchObject({
			powerplayState: 'Unoccupied',
			controllingPower: null,
			powers: [],
			observedAt: new Date('2026-11-30T04:04:53Z')
		});
	});

	it("stores a system's stations, with their journal type and largest landing pad", async () => {
		const stored = await db
			.select()
			.from(stations)
			.where(eq(stations.systemId64, 10494118243n))
			.orderBy(stations.id);

		expect(stored).toEqual([
			{
				id: 4259171587,
				systemId64: 10494118243n,
				name: 'Hun Point',
				type: 'Outpost',
				landingPad: 'M',
				services: ['dock', 'commodities', 'contacts', 'powerplay'],
				distanceToArrivalLs: 5.110376,
				observedAt: new Date('2026-11-29T15:18:25Z')
			},
			expect.objectContaining({ id: 4393047555, name: 'Meade Reach' })
		]);
	});

	it('stores a Stronghold Carrier as one, not as the planetary port Spansh calls it', async () => {
		const [carrier] = await db
			.select({ name: stations.name, type: stations.type })
			.from(stations)
			.where(eq(stations.id, 3930437889));

		expect(carrier).toEqual({ name: 'Stronghold Carrier', type: 'StrongholdCarrier' });
	});

	it('stores stations listed under bodies, skipping those Spansh gives no type', async () => {
		const stored = await db
			.select({ name: stations.name, type: stations.type, landingPad: stations.landingPad })
			.from(stations)
			.where(eq(stations.systemId64, 1774711381n))
			.orderBy(stations.name);

		// Metis Breach and Andraste's Point have no type in the dump.
		expect(stored).toEqual([
			{ name: 'Ceres Tarn', type: 'CraterOutpost', landingPad: 'L' },
			{ name: 'JLB-62T', type: 'FleetCarrier', landingPad: 'L' },
			{ name: 'QLM-61B', type: 'FleetCarrier', landingPad: 'L' },
			{ name: 'T4H-L8L', type: 'FleetCarrier', landingPad: 'L' }
		]);
	});

	it("stores each station's market snapshot, observed when the market was", async () => {
		const [snapshot] = await db
			.select()
			.from(marketSnapshots)
			.where(eq(marketSnapshots.stationId, 128759852));
		const commodities = await db
			.select()
			.from(marketCommodities)
			.where(eq(marketCommodities.stationId, 128759852))
			.orderBy(marketCommodities.commodity);

		// Ceres Tarn's market is a little older than the station record itself.
		expect(snapshot).toEqual({
			stationId: 128759852,
			observedAt: new Date('2026-11-27T19:58:58Z')
		});
		expect(commodities).toEqual([
			{
				stationId: 128759852,
				commodity: 'advancedmedicines',
				buyPrice: 0,
				sellPrice: 1794,
				stock: 0,
				demand: 2355
			},
			expect.objectContaining({ commodity: 'agronomictreatment' })
		]);
	});

	it('stores rings with their hotspots, observed when the hotspots were', async () => {
		const storedRings = await db
			.select()
			.from(rings)
			.where(eq(rings.systemId64, 1774711381n))
			.orderBy(rings.name);
		const storedHotspots = await db
			.select({ ringName: hotspots.ringName, commodity: hotspots.commodity, count: hotspots.count })
			.from(hotspots)
			.where(eq(hotspots.systemId64, 1774711381n))
			.orderBy(hotspots.ringName, hotspots.commodity);

		expect(storedRings).toEqual([
			{
				systemId64: 1774711381n,
				name: 'HR 1185 A 3 A Ring',
				type: 'Rocky',
				distanceToArrivalLs: 254.816293,
				observedAt: new Date('2026-10-21T20:02:28Z')
			},
			expect.objectContaining({
				name: 'HR 1185 A 4 A Ring',
				observedAt: new Date('2026-11-27T17:10:13Z')
			})
		]);
		expect(storedHotspots).toEqual([
			{ ringName: 'HR 1185 A 3 A Ring', commodity: 'alexandrite', count: 2 },
			{ ringName: 'HR 1185 A 3 A Ring', commodity: 'benitoite', count: 1 },
			{ ringName: 'HR 1185 A 3 A Ring', commodity: 'monazite', count: 1 },
			{ ringName: 'HR 1185 A 3 A Ring', commodity: 'serendibite', count: 2 },
			{ ringName: 'HR 1185 A 4 A Ring', commodity: 'musgravite', count: 1 }
		]);
	});

	it('skips unpopulated systems, along with the fleet carriers in them', async () => {
		expect(await system('HIP 118066')).toBeUndefined();
		expect(await db.select().from(stations).where(eq(stations.id, 3715378944))).toEqual([]);
	});
});

describe('importSpanshDump as the nightly reconcile', () => {
	let testDb: TestDatabase;
	let db: Database;
	let hr517: Record<string, unknown>;

	/** HR 517's fixture line with `changes` applied. */
	function hr517With(changes: Record<string, unknown>): string {
		return JSON.stringify({ ...hr517, ...changes });
	}

	async function storedHr517() {
		const [row] = await db.select().from(systems).where(eq(systems.id64, 10494118243n));
		return row;
	}

	async function hunPointMarket() {
		const [snapshot] = await db
			.select()
			.from(marketSnapshots)
			.where(eq(marketSnapshots.stationId, 4259171587));
		const lines = await db
			.select({ commodity: marketCommodities.commodity, sellPrice: marketCommodities.sellPrice })
			.from(marketCommodities)
			.where(eq(marketCommodities.stationId, 4259171587))
			.orderBy(marketCommodities.commodity);
		return { observedAt: snapshot?.observedAt, lines };
	}

	/** Hun Point, HR 517's first station, with a market of one commodity observed at `updateTime`. */
	function withHunPointMarket(updateTime: string, sellPrice: number) {
		const [hunPoint, ...others] = hr517.stations as Record<string, unknown>[];
		const market = {
			commodities: [
				{
					name: 'Gold',
					symbol: 'Gold',
					category: 'Metals',
					commodityId: 128049202,
					demand: 100,
					supply: 0,
					buyPrice: 0,
					sellPrice
				}
			],
			prohibitedCommodities: [],
			updateTime
		};
		return { stations: [{ ...hunPoint, market }, ...others] };
	}

	beforeAll(async () => {
		testDb = await startTestDatabase();
		db = testDb.db;
		const line = (await fixtureLines()).find((l) => l.includes('"name":"HR 517"'));
		hr517 = JSON.parse(line!) as Record<string, unknown>;
		await importSpanshDump(db, dump([line!]));
	});

	afterAll(() => testDb?.stop());

	it('keeps a stored system when the dump observed it earlier', async () => {
		await importSpanshDump(
			db,
			dump([
				hr517With({
					powerState: 'Exploited',
					controllingPower: 'Denton Patreus',
					timestamps: { powerState: '2026-11-30T10:00:00Z' }
				})
			])
		);

		expect(await storedHr517()).toMatchObject({
			powerplayState: 'Unoccupied',
			controllingPower: null,
			observedAt: new Date('2026-11-30T16:45:39Z')
		});
	});

	it('replaces a stored system observed earlier, keeping its Stronghold Carrier', async () => {
		// Only EDDN can tell a Stronghold Carrier is present, so Spansh never clears it.
		await db.update(systems).set({ strongholdCarrier: true }).where(eq(systems.id64, 10494118243n));

		await importSpanshDump(
			db,
			dump([
				hr517With({
					powerState: 'Exploited',
					controllingPower: 'Denton Patreus',
					powerStateControlProgress: 0.05,
					powerConflictProgress: [],
					timestamps: { powerState: '2026-12-01T06:00:00Z' }
				})
			])
		);

		expect(await storedHr517()).toMatchObject({
			powerplayState: 'Exploited',
			controllingPower: 'Denton Patreus',
			stateProgress: 0.05,
			conflictProgress: [],
			strongholdCarrier: true,
			observedAt: new Date('2026-12-01T06:00:00Z')
		});
	});

	it('replaces a market as a whole only when the dump observed it later', async () => {
		await importSpanshDump(db, dump([hr517With(withHunPointMarket('2026-11-28T00:00:00Z', 1))]));
		expect(await hunPointMarket()).toEqual({
			observedAt: new Date('2026-11-29T15:18:25Z'),
			lines: [
				{ commodity: 'advancedmedicines', sellPrice: 1890 },
				{ commodity: 'agriculturalmedicines', sellPrice: 1740 },
				{ commodity: 'agronomictreatment', sellPrice: 3681 }
			]
		});

		await importSpanshDump(db, dump([hr517With(withHunPointMarket('2026-12-01T06:00:00Z', 9400))]));
		expect(await hunPointMarket()).toEqual({
			observedAt: new Date('2026-12-01T06:00:00Z'),
			lines: [{ commodity: 'gold', sellPrice: 9400 }]
		});
	});

	it('skips a malformed line and imports the rest', async () => {
		const summary = await importSpanshDump(db, dump(['{"id64":42,"name":"Trunc', hr517With({})]));

		expect(summary).toEqual({ systems: 1, skipped: 1 });
	});

	it('skips a controlled system whose controlling Power it cannot name', async () => {
		const summary = await importSpanshDump(
			db,
			dump([
				hr517With({
					powerState: 'Fortified',
					controllingPower: 'Unknown Power',
					timestamps: { powerState: '2026-12-02T06:00:00Z' }
				})
			])
		);

		expect(summary).toEqual({ systems: 0, skipped: 1 });
		expect(await storedHr517()).toMatchObject({ powerplayState: 'Exploited' });
	});

	it('keeps system IDs beyond 2^53 exact', async () => {
		const line = hr517With({ name: 'Distant Test System' }).replace(
			'"id64":10494118243',
			'"id64":9007199254740993'
		);
		// Without the stations, which belong to HR 517.
		const withoutStations = line.replace(/"stations":\[.*\]\}$/, '"stations":[]}');

		await importSpanshDump(db, dump([withoutStations]));

		const [row] = await db
			.select({ id64: systems.id64 })
			.from(systems)
			.where(eq(systems.name, 'Distant Test System'));
		expect(row).toEqual({ id64: 9007199254740993n });
	});
});
