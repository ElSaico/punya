import { readFileSync } from 'node:fs';
import {
	cycles,
	hotspots,
	marketCommodities,
	marketSnapshots,
	signals,
	stations,
	systems,
	lastEddnMessageAt,
	type Database,
	type SystemObservation,
	writeObservations
} from '@punya/db';
import { startTestDatabase, type TestDatabase } from '@punya/db/testing';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eddnMessageHandler, ingestEddnMessage } from './ingest.ts';

/** Messages recorded from the live EDDN relay, one per line, with their uploader IDs replaced. */
const RECORDED = readFileSync(new URL('fixtures/messages.jsonl', import.meta.url), 'utf8')
	.split('\n')
	.filter((line) => line.trim() !== '');

/** The first recorded message, as received, that contains every one of `fragments`. */
function recorded(...fragments: string[]): string {
	const line = RECORDED.find((l) => fragments.every((f) => l.includes(f)));
	if (line === undefined) throw new Error(`No recorded message contains ${fragments.join(', ')}`);
	return line;
}

/**
 * `line` with `edit` applied to its parsed envelope, received by the relay when the edited message
 * is dated unless the edit says otherwise. The fixtures' system addresses are below 2^53.
 */
function edited(line: string, edit: (envelope: Envelope) => void): string {
	const envelope = JSON.parse(line) as Envelope;
	const { timestamp } = envelope.message;
	const { gatewayTimestamp } = envelope.header;
	edit(envelope);
	if (
		envelope.message.timestamp !== timestamp &&
		envelope.header.gatewayTimestamp === gatewayTimestamp
	) {
		envelope.header.gatewayTimestamp = envelope.message.timestamp;
	}
	return JSON.stringify(envelope);
}

interface Envelope {
	$schemaRef: string;
	header: Record<string, unknown>;
	message: Record<string, unknown>;
}

describe('ingestEddnMessage', () => {
	let testDb: TestDatabase;
	let db: Database;

	beforeAll(async () => {
		testDb = await startTestDatabase();
		db = testDb.db;
	});

	afterAll(() => testDb?.stop());

	async function system(name: string) {
		const [row] = await db.select().from(systems).where(eq(systems.name, name));
		return row;
	}

	it("stores a system's Powerplay standing from an FSDJump", async () => {
		await ingestEddnMessage(db, recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"'));

		expect(await system('LHS 1228')).toMatchObject({
			id64: 7267755566497n,
			x: -10.0625,
			y: -69.375,
			z: -17.21875,
			powerplayState: 'Stronghold',
			controllingPower: 'Pranav Antal',
			powers: ['Archon Delaine', 'Denton Patreus', 'Li Yong-Rui', 'Pranav Antal', 'Zemina Torval'],
			stateProgress: 0.269766,
			reinforcement: 5991,
			undermining: 3625,
			conflictProgress: [],
			observedAt: new Date('2026-12-02T17:19:56Z')
		});
	});

	it('ignores messages from Legacy game clients', async () => {
		const legacy = edited(recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"'), (e) => {
			e.header.gameversion = '3.8.0.407';
			e.message.StarSystem = 'Legacy LHS 1228';
			e.message.SystemAddress = 1;
		});

		await ingestEddnMessage(db, legacy);

		expect(await system('Legacy LHS 1228')).toBeUndefined();
	});

	it('keeps system addresses beyond 2^53 exact', async () => {
		const distant = recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"')
			.replace('"SystemAddress":7267755566497', '"SystemAddress":9007199254740993')
			.replace('"StarSystem":"LHS 1228"', '"StarSystem":"Distant Test System"');

		await ingestEddnMessage(db, distant);

		expect(await system('Distant Test System')).toMatchObject({ id64: 9007199254740993n });
	});

	it('ignores a message dated after the relay received it, so a wrong clock blocks no update', async () => {
		const fromTheFuture = edited(recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"'), (e) => {
			e.message.timestamp = '2026-12-02T18:00:00Z';
			e.header.gatewayTimestamp = '2026-12-02T17:20:02Z';
			e.message.StarSystem = 'Future LHS 1228';
			e.message.SystemAddress = 2;
		});

		await ingestEddnMessage(db, fromTheFuture);

		expect(await system('Future LHS 1228')).toBeUndefined();
	});

	it("stores an Unoccupied system with each Power's conflict progress", async () => {
		await ingestEddnMessage(db, recorded('"event":"FSDJump"', '"StarSystem":"ICZ EB-X b1-3"'));

		expect(await system('ICZ EB-X b1-3')).toMatchObject({
			powerplayState: 'Unoccupied',
			controllingPower: null,
			powers: ['Archon Delaine', 'Denton Patreus', 'Zemina Torval'],
			stateProgress: null,
			reinforcement: null,
			undermining: null,
			conflictProgress: [
				{ power: 'Archon Delaine', progress: 0 },
				{ power: 'Denton Patreus', progress: 0.000317 },
				{ power: 'Zemina Torval', progress: 0.000283 }
			]
		});
	});

	it('keeps a stored system when a message observed it earlier', async () => {
		const earlier = edited(recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"'), (e) => {
			e.message.timestamp = '2026-12-02T17:00:00Z';
			e.message.PowerplayState = 'Fortified';
		});

		await ingestEddnMessage(db, earlier);

		expect(await system('LHS 1228')).toMatchObject({
			powerplayState: 'Stronghold',
			observedAt: new Date('2026-12-02T17:19:56Z')
		});
	});

	it('stores a station from Docked, with its journal type, largest pad and services', async () => {
		await ingestEddnMessage(db, recorded('"event":"FSDJump"', '"StarSystem":"Selebegua"'));
		await ingestEddnMessage(db, recorded('"event":"Docked"', 'Sarafanov Dock'));

		const [stored] = await db.select().from(stations).where(eq(stations.id, 3229373696));
		expect(stored).toEqual({
			id: 3229373696,
			systemId64: 3274669312363n,
			name: 'Sarafanov Dock',
			type: 'Orbis',
			landingPad: 'L',
			services: expect.arrayContaining([
				'dock',
				'commodities',
				'contacts',
				'powerplay',
				'searchrescue',
				'stationmenu'
			]) as string[],
			distanceToArrivalLs: 1055.419801,
			observedAt: new Date('2026-12-02T17:24:14Z')
		});
	});

	it('skips a station docked at in a system it does not store', async () => {
		await ingestEddnMessage(db, recorded('"event":"Docked"', 'B6J-48J'));

		expect(await db.select().from(stations).where(eq(stations.name, 'B6J-48J'))).toEqual([]);
	});

	it("stores a station's market from commodity messages, with lowercased symbols", async () => {
		// Sarafanov Dock, stored by the Docked test above.
		await ingestEddnMessage(db, recorded('commodity/3', 'Sarafanov Dock'));

		const [snapshot] = await db
			.select()
			.from(marketSnapshots)
			.where(eq(marketSnapshots.stationId, 3229373696));
		const lines = await db
			.select()
			.from(marketCommodities)
			.where(eq(marketCommodities.stationId, 3229373696))
			.orderBy(marketCommodities.commodity);
		expect(snapshot).toEqual({
			stationId: 3229373696,
			observedAt: new Date('2026-12-02T17:24:21Z')
		});
		expect(lines).toHaveLength(45);
		expect(lines[0]).toEqual({
			stationId: 3229373696,
			commodity: 'advancedmedicines',
			buyPrice: 0,
			sellPrice: 1727,
			stock: 0,
			demand: 333705
		});
	});

	it("stores a stored ring's hotspots from SAASignalsFound, with lowercased symbols", async () => {
		// Rings come from Spansh, which knows their type; the journal event only counts hotspots.
		await writeObservations(db, {
			systems: [omicronCapricorniB('2026-12-01T00:00:00Z')],
			rings: [
				{
					systemId64: 220354045116n,
					name: 'Omicron Capricorni B B 1 A Ring',
					type: 'Metal Rich',
					distanceToArrivalLs: 1200,
					observedAt: new Date('2026-11-01T00:00:00Z')
				}
			]
		});

		await ingestEddnMessage(db, recorded('"event":"SAASignalsFound"', 'Omicron Capricorni B'));

		const stored = await db
			.select()
			.from(hotspots)
			.where(eq(hotspots.systemId64, 220354045116n))
			.orderBy(hotspots.commodity);
		const observedAt = new Date('2026-12-02T17:25:08Z');
		const ringName = 'Omicron Capricorni B B 1 A Ring';
		expect(stored).toEqual([
			{ systemId64: 220354045116n, ringName, commodity: 'monazite', count: 6, observedAt },
			{ systemId64: 220354045116n, ringName, commodity: 'painite', count: 2, observedAt },
			{ systemId64: 220354045116n, ringName, commodity: 'platinum', count: 4, observedAt },
			{ systemId64: 220354045116n, ringName, commodity: 'rhodplumsite', count: 1, observedAt },
			{ systemId64: 220354045116n, ringName, commodity: 'serendibite', count: 3, observedAt }
		]);
	});

	it('skips hotspots in a ring it does not store', async () => {
		await ingestEddnMessage(db, recorded('"event":"SAASignalsFound"', 'Greae Phoea'));

		expect(await db.select().from(hotspots).where(eq(hotspots.systemId64, 3378755047403n))).toEqual(
			[]
		);
	});

	it('stores megaships, Resource Extraction Sites and conflict zones from FSSSignalDiscovered', async () => {
		// LHS 1228 is stored by the first test.
		await ingestEddnMessage(db, recorded('fsssignaldiscovered/1', '"StarSystem":"LHS 1228"'));

		const stored = await db
			.select({ kind: signals.kind, name: signals.name, observedAt: signals.observedAt })
			.from(signals)
			.where(eq(signals.systemId64, 7267755566497n))
			.orderBy(signals.kind, signals.name);
		const observedAt = new Date('2026-12-02T17:19:56Z');
		expect(stored).toEqual([
			{ kind: 'megaship', name: '19 PHI-2 CETI II  Samson-class Hauler', observedAt },
			{ kind: 'megaship', name: 'GHI-772 Thomas-class Hauler', observedAt },
			{ kind: 'megaship', name: 'LHS 1228 Henry-class Hauler', observedAt },
			{ kind: 'resource-extraction-site', name: '$MULTIPLAYER_SCENARIO77_TITLE;', observedAt },
			{ kind: 'resource-extraction-site', name: '$MULTIPLAYER_SCENARIO78_TITLE;', observedAt },
			{ kind: 'resource-extraction-site', name: '$MULTIPLAYER_SCENARIO79_TITLE;', observedAt },
			// One row per intensity: the index only tells apart zones of the same intensity.
			{ kind: 'conflict-zone', name: '$Warzone_PointRace_Low;', observedAt },
			{ kind: 'conflict-zone', name: '$Warzone_PointRace_Med;', observedAt }
		]);
	});

	it('removes signals that a later arrival list leaves out', async () => {
		const timestamp = '2026-12-02T18:00:00Z';
		const later = edited(recorded('fsssignaldiscovered/1', '"StarSystem":"LHS 1228"'), (e) => {
			e.message.timestamp = timestamp;
			e.message.signals = (e.message.signals as Record<string, unknown>[])
				.filter((s) => s.SignalType !== 'Combat' && s.SignalName !== 'GHI-772 Thomas-class Hauler')
				.map((s) => ({ ...s, timestamp }));
		});

		await ingestEddnMessage(db, later);

		const stored = await db
			.select({ kind: signals.kind, name: signals.name })
			.from(signals)
			.where(eq(signals.systemId64, 7267755566497n))
			.orderBy(signals.kind, signals.name);
		expect(stored).toEqual([
			{ kind: 'megaship', name: '19 PHI-2 CETI II  Samson-class Hauler' },
			{ kind: 'megaship', name: 'LHS 1228 Henry-class Hauler' },
			{ kind: 'resource-extraction-site', name: '$MULTIPLAYER_SCENARIO77_TITLE;' },
			{ kind: 'resource-extraction-site', name: '$MULTIPLAYER_SCENARIO78_TITLE;' },
			{ kind: 'resource-extraction-site', name: '$MULTIPLAYER_SCENARIO79_TITLE;' }
		]);
	});

	it('removes no signals for signals that are not the arrival list', async () => {
		const scannedOne = edited(recorded('fsssignaldiscovered/1', '"StarSystem":"LHS 1228"'), (e) => {
			e.message.timestamp = '2026-12-02T18:30:00Z';
			e.message.signals = [
				{
					timestamp: '2026-12-02T18:30:00Z',
					SignalName: '$USS_HighGradeEmissions;',
					SignalType: 'USS'
				}
			];
		});

		await ingestEddnMessage(db, scannedOne);

		expect(
			await db.select().from(signals).where(eq(signals.systemId64, 7267755566497n))
		).toHaveLength(5);
	});
});

describe('eddnMessageHandler for the silence alert', () => {
	let testDb: TestDatabase;

	beforeAll(async () => {
		testDb = await startTestDatabase();
	});

	afterAll(() => testDb?.stop());

	it('records when the last message was received, even one it ignores, at most every few seconds', async () => {
		const { db } = testDb;
		const handle = eddnMessageHandler(db);
		expect(await lastEddnMessageAt(db)).toBeUndefined();

		await handle('{"not":"an EDDN message"}', new Date('2026-12-02T17:40:00Z'));
		expect(await lastEddnMessageAt(db)).toEqual(new Date('2026-12-02T17:40:00Z'));

		await handle(recorded('"event":"FSDJump"'), new Date('2026-12-02T17:40:01Z'));
		expect(await lastEddnMessageAt(db)).toEqual(new Date('2026-12-02T17:40:00Z'));

		await handle(recorded('"event":"FSDJump"'), new Date('2026-12-02T17:41:00Z'));
		expect(await lastEddnMessageAt(db)).toEqual(new Date('2026-12-02T17:41:00Z'));
	});
});

describe('ingestEddnMessage for Stronghold Carriers', () => {
	let testDb: TestDatabase;
	let db: Database;

	const siriusJump = () => recorded('"event":"FSDJump"', '"StarSystem":"Sirius"');
	const siriusSignals = () => recorded('fsssignaldiscovered/1', '"StarSystem":"Sirius"');

	beforeAll(async () => {
		testDb = await startTestDatabase();
		db = testDb.db;
		await ingestEddnMessage(db, siriusJump());
		await ingestEddnMessage(db, recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"'));
		await ingestEddnMessage(db, recorded('"event":"FSDJump"', '"StarSystem":"HIP 55189"'));
	});

	afterAll(() => testDb?.stop());

	async function carrier(name: string) {
		const [row] = await db
			.select({
				present: systems.strongholdCarrier,
				observedAt: systems.strongholdCarrierObservedAt
			})
			.from(systems)
			.where(eq(systems.name, name));
		return row;
	}

	/** Sirius's arrival signals at `timestamp`, without its Stronghold Carrier. */
	function siriusSignalsWithoutCarrier(timestamp: string): string {
		return edited(siriusSignals(), (e) => {
			e.message.timestamp = timestamp;
			e.message.signals = (e.message.signals as Record<string, unknown>[])
				.filter((signal) => signal.SignalName !== 'Stronghold Carrier')
				.map((signal) => ({ ...signal, timestamp }));
		});
	}

	it('starts with no Stronghold Carrier known in a system', async () => {
		expect(await carrier('Sirius')).toEqual({ present: false, observedAt: null });
	});

	it('records a Stronghold Carrier from the signals found on arrival', async () => {
		await ingestEddnMessage(db, siriusSignals());

		expect(await carrier('Sirius')).toEqual({
			present: true,
			observedAt: new Date('2026-12-02T17:20:49Z')
		});
	});

	it('recognises a Stronghold Carrier by its name in other game languages', async () => {
		// Sent by a German client, which names it "Hochburg-Carrier".
		await ingestEddnMessage(db, recorded('fsssignaldiscovered/1', 'Hochburg-Carrier'));

		expect(await carrier('LHS 1228')).toEqual({
			present: true,
			observedAt: new Date('2026-12-02T17:19:56Z')
		});
	});

	it("records no Stronghold Carrier when a system's arrival signals list none", async () => {
		await ingestEddnMessage(db, recorded('fsssignaldiscovered/1', '"StarSystem":"HIP 55189"'));

		expect(await carrier('HIP 55189')).toEqual({
			present: false,
			observedAt: new Date('2026-12-02T17:25:19Z')
		});
	});

	it('keeps a Stronghold Carrier when arrival signals from the same moment leave it out', async () => {
		// The game can split one arrival's signals over several messages.
		await ingestEddnMessage(db, siriusSignalsWithoutCarrier('2026-12-02T17:20:49Z'));

		expect(await carrier('Sirius')).toMatchObject({ present: true });
	});

	it('ignores signals that are not the list of stations on arrival', async () => {
		const scannedOne = edited(siriusSignals(), (e) => {
			e.message.timestamp = '2026-12-02T17:30:00Z';
			e.message.signals = [
				{
					timestamp: '2026-12-02T17:30:00Z',
					SignalName: '$USS_HighGradeEmissions;',
					SignalType: 'USS'
				}
			];
		});

		await ingestEddnMessage(db, scannedOne);

		expect(await carrier('Sirius')).toMatchObject({ present: true });
	});

	it('records a Stronghold Carrier gone when later arrival signals list none', async () => {
		await ingestEddnMessage(db, siriusSignalsWithoutCarrier('2026-12-02T18:00:00Z'));

		expect(await carrier('Sirius')).toEqual({
			present: false,
			observedAt: new Date('2026-12-02T18:00:00Z')
		});
	});

	it('records a Stronghold Carrier docked at, storing it as one rather than a planetary port', async () => {
		await ingestEddnMessage(db, recorded('"event":"FSDJump"', '"StarSystem":"Tiraon"'));
		await ingestEddnMessage(db, recorded('"event":"Docked"', '"StationName":"Stronghold Carrier"'));

		expect(await carrier('Tiraon')).toEqual({
			present: true,
			observedAt: new Date('2026-12-02T17:32:20Z')
		});
		const [station] = await db
			.select({ type: stations.type, landingPad: stations.landingPad })
			.from(stations)
			.where(eq(stations.id, 3930511105));
		expect(station).toEqual({ type: 'StrongholdCarrier', landingPad: 'L' });
	});

	it('records no Stronghold Carrier once a system is seen to be no longer a Stronghold', async () => {
		const fortified = edited(recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"'), (e) => {
			e.message.timestamp = '2026-12-03T08:00:00Z';
			e.message.PowerplayState = 'Fortified';
		});

		await ingestEddnMessage(db, fortified);

		expect(await carrier('LHS 1228')).toEqual({
			present: false,
			observedAt: new Date('2026-12-03T08:00:00Z')
		});
	});
});

describe('ingestEddnMessage for Cycle starts', () => {
	let testDb: TestDatabase;
	let db: Database;

	// Observed on Wednesday 2 December, in the Cycle that ends at Thursday's 07:00 tick.
	const lhs1228 = () => recorded('"event":"FSDJump"', '"StarSystem":"LHS 1228"');
	const selebegua = () => recorded('"event":"FSDJump"', '"StarSystem":"Selebegua"');

	/** `jump` observed at `timestamp`, showing these per-Cycle totals. */
	function jumpAt(
		jump: string,
		timestamp: string,
		totals: { reinforcement: number; undermining: number }
	): string {
		return edited(jump, (e) => {
			e.message.timestamp = timestamp;
			e.message.PowerplayStateReinforcement = totals.reinforcement;
			e.message.PowerplayStateUndermining = totals.undermining;
		});
	}

	async function cycleStarts() {
		return db.select().from(cycles).orderBy(cycles.startedAt);
	}

	beforeAll(async () => {
		testDb = await startTestDatabase();
		db = testDb.db;
		await ingestEddnMessage(db, lhs1228()); // 5991 reinforcement, 3625 undermining
		await ingestEddnMessage(db, selebegua()); // 340 reinforcement, 905 undermining
	});

	afterAll(() => testDb?.stop());

	it('records no Cycle start while per-Cycle totals keep growing after the scheduled tick', async () => {
		// Thursday maintenance can run past 07:00.
		await ingestEddnMessage(
			db,
			jumpAt(lhs1228(), '2026-12-03T07:20:00Z', { reinforcement: 6100, undermining: 3700 })
		);

		expect(await cycleStarts()).toEqual([]);
	});

	it('records a Cycle start from the first observation showing per-Cycle totals reset', async () => {
		await ingestEddnMessage(
			db,
			jumpAt(selebegua(), '2026-12-03T09:12:00Z', { reinforcement: 12, undermining: 0 })
		);

		expect(await cycleStarts()).toEqual([
			{
				startedAt: new Date('2026-12-03T09:12:00Z'),
				observedAt: new Date('2026-12-03T09:12:00Z')
			}
		]);
	});

	it('records one Cycle start per Cycle', async () => {
		await ingestEddnMessage(
			db,
			jumpAt(lhs1228(), '2026-12-03T10:00:00Z', { reinforcement: 0, undermining: 40 })
		);

		expect(await cycleStarts()).toHaveLength(1);
	});

	it('takes no reset from totals stored before the previous Cycle', async () => {
		// LHS 1228's totals were stored on 3 December, two Cycles before 17 December.
		await ingestEddnMessage(
			db,
			jumpAt(lhs1228(), '2026-12-17T08:00:00Z', { reinforcement: 0, undermining: 0 })
		);

		expect(await cycleStarts()).toHaveLength(1);
	});

	it('records a late Cycle start from a system last seen after the scheduled tick but before the reset', async () => {
		// The tick of 24 December runs two hours late; LHS 1228 is seen in between, not yet reset.
		await ingestEddnMessage(
			db,
			jumpAt(lhs1228(), '2026-12-17T12:00:00Z', { reinforcement: 500, undermining: 300 })
		);
		await ingestEddnMessage(
			db,
			jumpAt(selebegua(), '2026-12-24T08:00:00Z', { reinforcement: 2000, undermining: 2000 })
		);
		await ingestEddnMessage(
			db,
			jumpAt(lhs1228(), '2026-12-24T07:30:00Z', { reinforcement: 900, undermining: 600 })
		);
		await ingestEddnMessage(
			db,
			jumpAt(lhs1228(), '2026-12-24T09:00:00Z', { reinforcement: 10, undermining: 0 })
		);

		expect((await cycleStarts()).map((c) => c.startedAt)).toEqual([
			new Date('2026-12-03T09:12:00Z'),
			new Date('2026-12-24T09:00:00Z')
		]);
	});

	it('takes no reset from totals stored before the previous Cycle started late', async () => {
		// Selebegua's totals were stored at 08:00 on 24 December, before that Cycle's late start, so
		// a drop by 31 December's late tick is that earlier reset, not a new one.
		await ingestEddnMessage(
			db,
			jumpAt(selebegua(), '2026-12-31T07:30:00Z', { reinforcement: 1500, undermining: 1500 })
		);

		expect(await cycleStarts()).toHaveLength(2);
	});
});

/** Omicron Capricorni B, a Stronghold, as a source observed it at `observedAt`. */
function omicronCapricorniB(observedAt: string): SystemObservation {
	return {
		id64: 220354045116n,
		name: 'Omicron Capricorni B',
		x: -52.65625,
		y: -69,
		z: 105.40625,
		powerplayState: 'Stronghold',
		controllingPower: 'Felicia Winters',
		powers: ['Felicia Winters'],
		stateProgress: 0.5,
		reinforcement: 100,
		undermining: 50,
		conflictProgress: [],
		observedAt: new Date(observedAt)
	};
}
