import {
	preferredActivity,
	strongholdCarrierBlocks,
	weakerConfidence,
	type Activity,
	type Confidence
} from './activities.ts';
import {
	meritFormula,
	REFERENCE_CARD,
	type MeritFormula,
	type MeritUnit
} from './merit-formulas.ts';
import type { Power } from './powers.ts';
import type { Operation, PowerplaySystem } from './system.ts';

/** An estimate's spread; `min === max` when nothing unknown moves it. */
export interface MeritRange {
	min: number;
	max: number;
}

export interface MeritEstimateInput {
	activity: Activity;
	operation: Operation;
	pledgedPower: Power;
	/** The system the Operation targets; its control progress and Stronghold Carrier set modifiers. */
	system?: PowerplaySystem;
	/** The commander's Powerplay rank, if they entered it. */
	rank?: number;
	/** How many of the formula's units the commander plans, for a Merit Projection. */
	quantity?: number;
}

export interface MeritEstimate {
	formula: MeritFormula;
	/** Merits per unit of `formula.unit`: rounded for a hack or scan, unrounded for tons and credits. */
	rate: MeritRange;
	/** Merits for the planned quantity, set when a quantity is given. */
	projection?: MeritRange;
	/** The quantity the projection counts, after any power commodity allowance. */
	quantity?: MeritRange;
	confidence: Confidence;
	sources: string[];
}

const FORUM_POST =
	'https://forums.frontier.co.uk/threads/powerplay-2-0-activities.629227/post-10469729';

const PREFERRED_BONUS = 0.5;
const EXPLORATION_DATA: readonly Activity[] = ['cartography-data', 'biological-samples'];
/** Units handed in one at a time, so Control Points round up for each. */
const ACTION_UNITS: readonly MeritUnit[] = ['hack', 'scan', 'ship-scan'];

// Merit modifiers (reference card); Focused Undermining is out of v1.
const GENERAL_UNDERMINING = 0.15;
const GENERAL_REINFORCEMENT = -0.35;
const RESISTANCE: MeritRange = { min: -0.2, max: 0.3 };
const OVERKILL = -0.2;
const EMERGENCY_DEFENCE = 0.35;
/** System Strength, Beyond Frontline and System Rank together; none of them is in our data. */
const UNDERMINING_PENALTIES: MeritRange = { min: -0.5, max: 0 };

/**
 * Power commodities a commander can collect each 30 minutes, by rank: 15 at rank 1, 60 at rank 12 and
 * 250 from rank 100, interpolated between those reports (reference card and forum, low confidence).
 */
const ALLOWANCE_BY_RANK: readonly (readonly [rank: number, allowance: number])[] = [
	[1, 15],
	[12, 60],
	[100, 250]
];

/** Power commodities per 30 minutes for `rank`, or the full spread when rank is unset. */
export function powerCommodityAllowance(rank?: number): MeritRange {
	if (rank === undefined) return { min: 15, max: 250 };
	const allowance = interpolate(ALLOWANCE_BY_RANK, rank);
	return { min: allowance, max: allowance };
}

/**
 * Estimates the Merits an Activity earns, following the reference card: base Control Points, +50%
 * for a Preferred Activity then round up, Control Point penalties (Undermining), then × 4 (× 6 for
 * exploration data) × (1 + the merit modifiers added together). `undefined` when no formula exists.
 */
export function estimateMerits(input: MeritEstimateInput): MeritEstimate | undefined {
	const formula = meritFormula(input.activity, input.operation);
	if (formula === undefined) return undefined;

	const preferred = preferredActivity(input.pledgedPower, input.activity, input.operation);
	const penalties = controlPointPenalties(input);
	const modifiers = meritModifiers(input);
	const meritsPerControlPoint = EXPLORATION_DATA.includes(input.activity) ? 6 : 4;
	const bonus = preferred === undefined ? 1 : 1 + PREFERRED_BONUS;

	const merits = (units: number, bound: keyof MeritRange, round: boolean) => {
		const up = (value: number) => (round ? Math.ceil(value - 1e-9) : value);
		const afterBonus = up(formula.baseControlPoints * units * bonus);
		const afterPenalties = up(afterBonus * (1 + penalties[bound]));
		const value = afterPenalties * meritsPerControlPoint * (1 + modifiers[bound]);
		// `+ 0` turns the −0 a −100% penalty leaves into 0.
		return (round ? Math.round(value) : value) + 0;
	};
	// Each hack or scan is its own hand-in, rounded on its own; tons and credits round per load.
	const perAction = ACTION_UNITS.includes(formula.unit);
	const total = (units: number, bound: keyof MeritRange) =>
		perAction ? merits(1, bound, true) * units : merits(units, bound, true);

	let confidence = weakerConfidence(formula.confidence, preferred?.confidence ?? 'high');
	const estimate: MeritEstimate = {
		formula,
		rate: { min: merits(1, 'min', perAction), max: merits(1, 'max', perAction) },
		confidence,
		sources: [...new Set([formula.source, REFERENCE_CARD, ...(preferred ? [FORUM_POST] : [])])]
	};
	if (input.quantity === undefined) return estimate;

	const quantity = plannedQuantity(input);
	if (input.activity === 'power-commodities' && input.rank !== undefined) {
		// The allowance is interpolated, so a projection it caps is low confidence.
		if (quantity.max < input.quantity) confidence = 'low';
	}
	return {
		...estimate,
		confidence,
		quantity,
		projection: { min: total(quantity.min, 'min'), max: total(quantity.max, 'max') }
	};
}

function plannedQuantity({ activity, quantity = 0, rank }: MeritEstimateInput): MeritRange {
	if (activity !== 'power-commodities') return { min: quantity, max: quantity };
	const allowance = powerCommodityAllowance(rank);
	return { min: Math.min(quantity, allowance.min), max: Math.min(quantity, allowance.max) };
}

function controlPointPenalties({ activity, operation, system }: MeritEstimateInput): MeritRange {
	if (operation !== 'Undermining') return { min: 0, max: 0 };
	const target = system?.controllingPower;
	if (
		system?.strongholdCarrier &&
		target !== undefined &&
		strongholdCarrierBlocks(activity, target)
	) {
		return { min: -1, max: -1 };
	}
	return UNDERMINING_PENALTIES;
}

function meritModifiers({ operation, system }: MeritEstimateInput): MeritRange {
	switch (operation) {
		case 'Acquisition':
			return { min: 0, max: 0 };
		case 'Undermining':
			return { min: GENERAL_UNDERMINING, max: GENERAL_UNDERMINING };
		case 'Reinforcement': {
			const { emergencyDefence, overkill } = reinforcementStanding(system?.stateProgress);
			return {
				min: GENERAL_REINFORCEMENT + RESISTANCE.min + emergencyDefence.min + overkill.min,
				max: GENERAL_REINFORCEMENT + RESISTANCE.max + emergencyDefence.max + overkill.max
			};
		}
	}
}

/**
 * Emergency Defence pays when net Undermining has pushed a system below its State's threshold;
 * Overkill penalises a system already past its next threshold or at maximum Stronghold.
 */
function reinforcementStanding(stateProgress: number | undefined): {
	emergencyDefence: MeritRange;
	overkill: MeritRange;
} {
	if (stateProgress === undefined) {
		return {
			emergencyDefence: { min: 0, max: EMERGENCY_DEFENCE },
			overkill: { min: OVERKILL, max: 0 }
		};
	}
	const only = (value: number) => ({ min: value, max: value });
	return {
		emergencyDefence: only(stateProgress < 0 ? EMERGENCY_DEFENCE : 0),
		overkill: only(stateProgress >= 1 ? OVERKILL : 0)
	};
}

function interpolate(points: readonly (readonly [number, number])[], x: number): number {
	const [first] = points;
	const last = points[points.length - 1];
	if (first === undefined || last === undefined) throw new Error('No points to interpolate');
	if (x <= first[0]) return first[1];
	if (x >= last[0]) return last[1];
	for (let i = 1; i < points.length; i++) {
		const [x0, y0] = points[i - 1]!;
		const [x1, y1] = points[i]!;
		if (x <= x1) return Math.floor(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
	}
	return last[1];
}
