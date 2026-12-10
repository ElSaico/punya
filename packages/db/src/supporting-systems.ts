import { MAX_SUPPORTING_RANGE_LY, type Power, type PowerplayState } from '@punya/domain';
import { sql, type AnyColumn, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { systems } from './schema.ts';

/**
 * A Fortified or Stronghold system near an Unoccupied system: one of its Supporting Systems if the
 * distance is within the range of its Powerplay State.
 */
export interface PossibleSupportingSystem {
	power: Power;
	state: PowerplayState;
	distanceLy: number;
	observedAt: Date;
}

/** A possible Supporting System as `jsonb_build_object` gives it, with its time as text. */
export type RawPossibleSupportingSystem = Omit<PossibleSupportingSystem, 'observedAt'> & {
	observedAt: string;
};

const supporter = alias(systems, 'supporter');

/**
 * A subquery giving, for the Unoccupied system `target` (the `systems` table or an alias of it), the
 * Fortified and Stronghold systems within the furthest Supporting System range, observed since
 * `observedSince`; an empty list for a controlled system.
 */
export function possibleSupportingSystemsOf(
	target: Record<'position' | 'powerplayState', AnyColumn>,
	observedSince: Date
): SQL<RawPossibleSupportingSystem[]> {
	return sql<RawPossibleSupportingSystem[]>`(
		SELECT coalesce(jsonb_agg(jsonb_build_object(
			'power', ${supporter.controllingPower},
			'state', ${supporter.powerplayState},
			'distanceLy', ST_3DDistance(${supporter.position}, ${target.position}),
			'observedAt', ${supporter.observedAt}
		)), '[]'::jsonb)
		FROM ${systems} AS supporter
		WHERE ${target.powerplayState} = 'Unoccupied'
			AND ${supporter.powerplayState} IN ('Fortified', 'Stronghold')
			AND ${supporter.observedAt} >= ${observedSince.toISOString()}::timestamptz
			AND ST_3DDWithin(${supporter.position}, ${target.position}, ${MAX_SUPPORTING_RANGE_LY}::float8)
	)`;
}

/** The possible Supporting Systems a `possibleSupportingSystemsOf` subquery returned. */
export function parsePossibleSupportingSystems(
	raw: readonly RawPossibleSupportingSystem[]
): PossibleSupportingSystem[] {
	return raw.map((s) => ({ ...s, observedAt: new Date(s.observedAt) }));
}
