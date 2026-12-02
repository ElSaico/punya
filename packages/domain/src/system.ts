import { isCapital, type Power } from './powers.ts';

export type PowerplayState = 'Unoccupied' | 'Exploited' | 'Fortified' | 'Stronghold';

export type Operation = 'Acquisition' | 'Reinforcement' | 'Undermining';

export const OPERATIONS: readonly Operation[] = ['Acquisition', 'Reinforcement', 'Undermining'];

export interface ConflictProgress {
	power: Power;
	/** Progress towards acquiring the system, as a fraction of the acquisition threshold. */
	progress: number;
}

/** What the domain needs to know about a system's Powerplay standing. */
export interface PowerplaySystem {
	name: string;
	state: PowerplayState;
	/** Absent when the system is Unoccupied. */
	controllingPower?: Power;
	/** Powers with a Supporting System whose range covers this system. */
	supportedBy: readonly Power[];
	/** Each Power's progress towards acquiring an Unoccupied system. */
	conflictProgress: readonly ConflictProgress[];
	strongholdCarrier: boolean;
	/**
	 * How far a controlled system is through its Powerplay State: below 0 once net Undermining has
	 * pushed it under the threshold of the State below, 1 or more at or past the next threshold.
	 * Absent when unknown.
	 */
	stateProgress?: number;
}

/** What an Activity in `system` does for `pledgedPower`, or `undefined` if it serves none. */
export function resolveOperation(
	system: PowerplaySystem,
	pledgedPower: Power
): Operation | undefined {
	if (system.state === 'Unoccupied' || system.controllingPower === undefined) {
		return system.supportedBy.includes(pledgedPower) ? 'Acquisition' : undefined;
	}
	if (isCapital(system.name)) return undefined;
	return system.controllingPower === pledgedPower ? 'Reinforcement' : 'Undermining';
}

const SUPPORTING_RANGE_LY: Partial<Record<PowerplayState, number>> = {
	Fortified: 20,
	Stronghold: 30
};

/** How far a system in `state` supports Acquisition: `undefined` when it is no Supporting System. */
export function supportingRangeLy(state: PowerplayState): number | undefined {
	return SUPPORTING_RANGE_LY[state];
}

/** The furthest a Supporting System's range reaches, from a Stronghold. */
export const MAX_SUPPORTING_RANGE_LY = Math.max(...Object.values(SUPPORTING_RANGE_LY));

/** Whether `candidate` is a Supporting System of `pledgedPower` for a system `distanceLy` away. */
export function isSupportingSystem(
	candidate: PowerplaySystem,
	distanceLy: number,
	pledgedPower: Power
): boolean {
	const range = supportingRangeLy(candidate.state);
	return range !== undefined && candidate.controllingPower === pledgedPower && distanceLy <= range;
}

/**
 * Conflict progress a Power must reach for an Acquisition conflict: 36,000 of the 120,000 Control
 * Points needed to acquire (SOTL reference card).
 */
export const CONFLICT_THRESHOLD = 0.3;

/** Powers past the conflict threshold in an Unoccupied system. */
export function contenders(system: PowerplaySystem): Power[] {
	if (system.state !== 'Unoccupied') return [];
	return system.conflictProgress
		.filter(({ progress }) => progress >= CONFLICT_THRESHOLD)
		.map(({ power }) => power);
}

export function isContested(system: PowerplaySystem): boolean {
	return contenders(system).length >= 2;
}
