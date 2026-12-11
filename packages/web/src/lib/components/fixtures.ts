/** Story fixtures: Site and Route Opportunities as the domain shapes them. */
import type { DataAge, PowerplaySystem, RouteOpportunity, SiteOpportunity } from '@punya/domain';

const MINUTE = 60_000;
const NOW = Date.parse('2026-12-11T19:00:00Z');

function system(name: string, extra: Partial<PowerplaySystem> = {}): PowerplaySystem {
	return {
		name,
		state: 'Fortified',
		controllingPower: 'Pranav Antal',
		supportedBy: [],
		conflictProgress: [],
		strongholdCarrier: false,
		...extra
	};
}

function unoccupied(name: string): PowerplaySystem {
	return {
		name,
		state: 'Unoccupied',
		supportedBy: ['Pranav Antal'],
		conflictProgress: [],
		strongholdCarrier: false
	};
}

function age(inputs: [string, number, boolean?][]): DataAge {
	const ages = inputs.map(([input, minutes, previousCycle = false]) => ({
		input,
		observedAt: new Date(NOW - minutes * MINUTE).toISOString(),
		ageMs: minutes * MINUTE,
		previousCycle
	}));
	const oldest = ages.reduce((a, b) => (b.ageMs > a.ageMs ? b : a));
	return {
		observedAt: oldest.observedAt,
		ageMs: oldest.ageMs,
		previousCycle: oldest.previousCycle,
		inputs: ages
	};
}

export const SITE: SiteOpportunity = {
	candidate: {
		name: 'Resource Extraction Site [High]',
		system: system('NGC 1981 Sector ZU-Y d27'),
		distanceLy: 12.4,
		observedAt: {}
	},
	operation: 'Reinforcement',
	contested: false,
	meritRate: { min: 80, max: 120 },
	rateUnit: 'million-credits-bounties',
	confidence: 'high',
	sources: [],
	jumps: 1,
	dataAge: age([
		['system', 50],
		['powerplayState', 134]
	]),
	notes: []
};

export const CONTESTED_SITE: SiteOpportunity = {
	...SITE,
	candidate: {
		...SITE.candidate,
		name: 'Compromised Nav Beacon',
		system: unoccupied('HIP 8762'),
		distanceLy: 38.9
	},
	operation: 'Acquisition',
	contested: true,
	meritRate: { min: 120, max: 120 },
	confidence: 'low',
	jumps: 2,
	dataAge: age([
		['system', 20],
		['conflictProgress', 4 * 24 * 60 + 90, true]
	])
};

export const ROUTE: RouteOpportunity = {
	candidate: {
		origin: {
			name: 'Jameson Memorial',
			system: system('Shinrarta Dezhra', { state: 'Stronghold' }),
			distanceLy: 52.1
		},
		destination: {
			name: 'Garriott Reach',
			system: system('Trapezium Sector AL-X c1-11', { state: 'Exploited' }),
			distanceLy: 61.7
		},
		distanceLy: 24.6,
		profitRatio: 0.52,
		creditsPerTon: 18_400,
		observedAt: {}
	},
	operation: 'Reinforcement',
	contested: false,
	meritRate: { min: 0.3, max: 0.4 },
	rateUnit: 'ton',
	meritProjection: { min: 230, max: 300 },
	confidence: 'high',
	sources: [],
	jumps: 3,
	routeJumps: 2,
	dataAge: age([
		['originMarket', 25],
		['destinationMarket', 134],
		['powerplayState', 50]
	]),
	notes: []
};

export const OPPORTUNITIES = [SITE, CONTESTED_SITE, ROUTE];
