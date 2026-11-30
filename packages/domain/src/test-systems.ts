import type { PowerplaySystem } from './index.ts';

/** A Powerplay system for test cases: Unoccupied and out of every Power's range unless overridden. */
export function system(overrides: Partial<PowerplaySystem> = {}): PowerplaySystem {
	return {
		name: 'Test System',
		state: 'Unoccupied',
		supportedBy: [],
		conflictProgress: [],
		strongholdCarrier: false,
		...overrides
	};
}
