import type { ConflictProgress, Power, PowerplayState } from '@punya/domain';
import { sql } from 'drizzle-orm';
import {
	bigint,
	check,
	boolean,
	doublePrecision,
	foreignKey,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	timestamp,
	unique,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import { pointZ } from './position.ts';

// Every record carries `observedAt`: when the game last reported it, not when we stored it. A write
// only replaces a record when it was observed later than the stored one.
const observedAt = () => timestamp({ withTimezone: true }).notNull();

/** Spansh `id64` and the journal's `SystemAddress`; can exceed 2^53. */
const systemId64 = () => bigint({ mode: 'bigint' });

/** The journal's `MarketID`; always below 2^53. */
const stationId = () => bigint({ mode: 'number' });

export const powerplayState = pgEnum('powerplay_state', [
	'Unoccupied',
	'Exploited',
	'Fortified',
	'Stronghold'
] as const satisfies readonly PowerplayState[]);

export const landingPad = pgEnum('landing_pad', ['S', 'M', 'L']);

export const signalKind = pgEnum('signal_kind', [
	/** Non-dockable megaships only: those whose datalinks can be scanned. */
	'megaship',
	'resource-extraction-site',
	'conflict-zone'
]);

/** Populated systems and their Powerplay standing. */
export const systems = pgTable(
	'systems',
	{
		id64: systemId64().primaryKey(),
		name: text().notNull(),
		/** Galactic coordinates in light years, on the game's 1/32 ly grid (exact as doubles). */
		x: doublePrecision().notNull(),
		y: doublePrecision().notNull(),
		z: doublePrecision().notNull(),
		/** The coordinates as a point, for the 3D spatial index and distance queries. */
		position: pointZ().generatedAlwaysAs(sql`ST_MakePoint(x, y, z)`),
		powerplayState: powerplayState().notNull(),
		/** Absent when the system is Unoccupied. */
		controllingPower: text().$type<Power>(),
		/** Every Power with a presence in the system. */
		powers: text().array().$type<Power[]>().notNull().default([]),
		/** How far a controlled system is through its Powerplay State; see `PowerplaySystem`. */
		stateProgress: doublePrecision(),
		/** Control Points from Reinforcement so far this Cycle. */
		reinforcement: integer(),
		/** Control Points from Undermining so far this Cycle. */
		undermining: integer(),
		/** Each Power's progress towards acquiring an Unoccupied system. */
		conflictProgress: jsonb().$type<ConflictProgress[]>().notNull().default([]),
		/** Whether a Stronghold Carrier is in the system; only EDDN tells it, so it has its own time. */
		strongholdCarrier: boolean().notNull().default(false),
		/** When `strongholdCarrier` was last observed; absent until EDDN reports on it. */
		strongholdCarrierObservedAt: timestamp({ withTimezone: true }),
		observedAt: observedAt()
	},
	(t) => [
		index('systems_position_idx').using('gist', t.position.op('gist_geometry_ops_nd')),
		// For name prefix searches in any case: `lower(name) LIKE 'prefix%'`.
		index('systems_name_prefix_idx').using('btree', sql`lower(${t.name}) text_pattern_ops`)
	]
);

/**
 * Our station type for a Stronghold Carrier. The journal has none and types it as a planetary
 * port; see docs/adr/0003-stronghold-carrier-presence-from-eddn.md.
 */
export const STRONGHOLD_CARRIER_STATION_TYPE = 'StrongholdCarrier';

/**
 * A station's type: the journal's `StationType`, such as "Coriolis" or "FleetCarrier", or ours for
 * a Stronghold Carrier.
 */
export type StationType = typeof STRONGHOLD_CARRIER_STATION_TYPE | (string & Record<never, never>);

export const stations = pgTable(
	'stations',
	{
		id: stationId().primaryKey(),
		systemId64: systemId64()
			.notNull()
			.references(() => systems.id64, { onDelete: 'cascade' }),
		name: text().notNull(),
		type: text().$type<StationType>().notNull(),
		/** The largest landing pad; absent when unknown. */
		landingPad: landingPad(),
		services: text().array().notNull().default([]),
		distanceToArrivalLs: doublePrecision(),
		observedAt: observedAt()
	},
	(t) => [index().on(t.systemId64)]
);

/** The latest market seen at each station; its commodities are replaced as a whole. */
export const marketSnapshots = pgTable('market_snapshots', {
	stationId: stationId()
		.primaryKey()
		.references(() => stations.id, { onDelete: 'cascade' }),
	observedAt: observedAt()
});

/** One commodity line of a market snapshot. Its `observedAt` is the snapshot's, as it is only ever replaced with it. */
export const marketCommodities = pgTable(
	'market_commodities',
	{
		stationId: stationId()
			.notNull()
			.references(() => marketSnapshots.stationId, { onDelete: 'cascade' }),
		/** The commodity's symbol, such as "gold". */
		commodity: text().notNull(),
		buyPrice: integer().notNull(),
		sellPrice: integer().notNull(),
		stock: integer().notNull(),
		demand: integer().notNull()
	},
	(t) => [primaryKey({ columns: [t.stationId, t.commodity] }), index().on(t.commodity)]
);

export const rings = pgTable(
	'rings',
	{
		systemId64: systemId64()
			.notNull()
			.references(() => systems.id64, { onDelete: 'cascade' }),
		/** Such as "Borann A 2 A Ring". */
		name: text().notNull(),
		/** Such as "Icy" or "Metal Rich". */
		type: text().notNull(),
		distanceToArrivalLs: doublePrecision(),
		observedAt: observedAt()
	},
	(t) => [primaryKey({ columns: [t.systemId64, t.name] })]
);

/** A ring's mining hotspots for one commodity, as SAASignalsFound reports them. */
export const hotspots = pgTable(
	'hotspots',
	{
		systemId64: systemId64().notNull(),
		ringName: text().notNull(),
		commodity: text().notNull(),
		count: integer().notNull(),
		observedAt: observedAt()
	},
	(t) => [
		primaryKey({ columns: [t.systemId64, t.ringName, t.commodity] }),
		foreignKey({
			columns: [t.systemId64, t.ringName],
			foreignColumns: [rings.systemId64, rings.name]
		}).onDelete('cascade'),
		index().on(t.commodity)
	]
);

/** Megaships, Resource Extraction Sites and conflict zones, from FSSSignalDiscovered. */
export const signals = pgTable(
	'signals',
	{
		id: integer().primaryKey().generatedAlwaysAsIdentity(),
		systemId64: systemId64()
			.notNull()
			.references(() => systems.id64, { onDelete: 'cascade' }),
		kind: signalKind().notNull(),
		/** The signal name as reported, which also tells a RES or conflict zone's intensity. */
		name: text().notNull(),
		observedAt: observedAt()
	},
	(t) => [unique().on(t.systemId64, t.kind, t.name)]
);

/**
 * When the listener last received an EDDN message, for the API's health endpoint and the silence
 * alert. A single row.
 */
export const eddnStatus = pgTable(
	'eddn_status',
	{
		id: integer().primaryKey().default(1),
		lastMessageAt: timestamp({ withTimezone: true }).notNull()
	},
	(t) => [check('eddn_status_single_row', sql`${t.id} = 1`)]
);

/** Observed Cycle starts, which can run later than the scheduled Thursday tick. */
export const cycles = pgTable('cycles', {
	startedAt: timestamp({ withTimezone: true }).primaryKey(),
	observedAt: observedAt()
});

/** Where a Reference System we don't store was resolved from. */
export const referenceSystemSource = pgEnum('reference_system_source', ['edsm', 'spansh']);

/**
 * Systems we don't store, resolved once by exact name from EDSM or Spansh so they can be a
 * Reference System. Names are unique in any case, as in the game.
 */
export const referenceSystems = pgTable(
	'reference_systems',
	{
		/** The name as the source spells it. */
		name: text().primaryKey(),
		x: doublePrecision().notNull(),
		y: doublePrecision().notNull(),
		z: doublePrecision().notNull(),
		source: referenceSystemSource().notNull(),
		resolvedAt: timestamp({ withTimezone: true }).notNull()
	},
	(t) => [uniqueIndex('reference_systems_lower_name_idx').on(sql`lower(${t.name})`)]
);

/**
 * Names no outside source knew when last asked, so a Reference System lookup can answer "unknown"
 * without asking again until the miss is old enough that the system may have been discovered.
 */
export const unknownSystemNames = pgTable('unknown_system_names', {
	/** The name as asked for, lowercased, as names are unique in any case. */
	name: text().primaryKey(),
	checkedAt: timestamp({ withTimezone: true }).notNull()
});
