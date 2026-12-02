import {
	cycleTotals,
	latestCycleStart,
	recordCycleStart,
	type Database,
	type SystemObservation
} from '@punya/db';
import { cycleStart } from '@punya/domain';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Records the current Cycle's start when `system`, about to be written, is the first observation
 * to show it: one made after the scheduled Thursday tick whose per-Cycle totals are lower than
 * those stored from the previous Cycle. Totals only grow within a Cycle, so a drop means they
 * were reset; the tick itself can run late, so the schedule alone can't tell. The start recorded
 * is that observation's time, the earliest we know the Cycle had begun.
 */
export async function detectCycleStart(db: Database, system: SystemObservation): Promise<void> {
	const { reinforcement, undermining, observedAt } = system;
	if (reinforcement == null || undermining == null) return;
	const scheduled = cycleStart(observedAt);

	const recorded = await latestCycleStart(db);
	if (recorded !== undefined && recorded >= scheduled) return;

	const stored = await cycleTotals(db, system.id64);
	if (stored?.reinforcement == null || stored.undermining == null) return;
	// Only totals from the Cycle just ended are known to be no lower than any before the reset.
	const previousStart = scheduled.getTime() - WEEK_MS;
	const fromPreviousCycle =
		stored.observedAt < scheduled && stored.observedAt.getTime() >= previousStart;
	if (!fromPreviousCycle) return;

	if (reinforcement < stored.reinforcement || undermining < stored.undermining) {
		await recordCycleStart(db, observedAt);
	}
}
