import type { PossibleSupportingSystem, RouteSystemRow } from '@punya/db';
import {
	strongholdCarrierBlocks,
	supportingRangeLy,
	type Activity,
	type Power,
	type PowerplaySystem
} from '@punya/domain';

/** What a stored system tells the domain; a Site's and a Route end's system both carry it. */
export type StoredSystem = Omit<RouteSystemRow, 'possibleSupportingSystems'>;

/** A stored system as the domain sees it, and the Supporting Systems whose range covers it. */
export interface JudgedSystem {
	system: PowerplaySystem;
	supporting: PossibleSupportingSystem[];
}

/** `stored` as the domain sees it, given the possible Supporting Systems the query found near it. */
export function judgedSystem(
	stored: StoredSystem,
	possibleSupportingSystems: readonly PossibleSupportingSystem[]
): JudgedSystem {
	const supporting = possibleSupportingSystems.filter(
		({ state, distanceLy }) => distanceLy <= (supportingRangeLy(state) ?? -Infinity)
	);
	return {
		system: {
			name: stored.name,
			state: stored.powerplayState,
			...(stored.controllingPower === null ? {} : { controllingPower: stored.controllingPower }),
			supportedBy: [...new Set(supporting.map(({ power }) => power))].sort(),
			conflictProgress: stored.conflictProgress,
			strongholdCarrier: stored.strongholdCarrier,
			...(stored.stateProgress === null ? {} : { stateProgress: stored.stateProgress })
		},
		supporting
	};
}

/**
 * When the Stronghold Carrier presence that decides whether `activity` can undermine `stored` was
 * observed: `undefined` when no carrier observation bears on it, `'stale'` when it was observed
 * before `observedSince`. Carriers only sit in Strongholds, and only block Undermining.
 */
export function strongholdCarrierInput(
	activity: Activity,
	stored: StoredSystem,
	pledgedPower: Power,
	observedSince: Date
): Date | 'stale' | undefined {
	const target = stored.controllingPower;
	if (
		stored.powerplayState !== 'Stronghold' ||
		target === null ||
		target === pledgedPower ||
		!strongholdCarrierBlocks(activity, target) ||
		stored.strongholdCarrierObservedAt === null
	) {
		return undefined;
	}
	return stored.strongholdCarrierObservedAt < observedSince
		? 'stale'
		: stored.strongholdCarrierObservedAt;
}

/** When the newest Supporting System of `pledgedPower` was observed: the best evidence for Acquisition. */
export function newestSupport(
	supporting: readonly PossibleSupportingSystem[],
	pledgedPower: Power
): Date | undefined {
	return supporting
		.filter(({ power }) => power === pledgedPower)
		.map(({ observedAt }) => observedAt)
		.reduce<Date | undefined>(
			(newest, at) => (newest === undefined || at > newest ? at : newest),
			undefined
		);
}

/** `inputs` as ISO timestamps, as candidates report them. */
export function isoTimes(inputs: Record<string, Date>): Record<string, string> {
	return Object.fromEntries(Object.entries(inputs).map(([input, at]) => [input, at.toISOString()]));
}
