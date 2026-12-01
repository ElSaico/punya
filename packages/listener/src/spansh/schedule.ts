import { hasSystems, type Database } from '@punya/db';
import { SPANSH_DUMPS } from './download.ts';
import { importSpanshFrom, type ImportSummary } from './import.ts';

/** Spansh publishes the last day's dump at about 05:00 UTC; reconcile an hour later. */
const RECONCILE_HOUR_UTC = 6;

/**
 * Runs the bootstrap and the nightly reconcile for the listener process, one import at a time, so
 * a long bootstrap and a reconcile never write the same rows at once.
 */
export function runSpanshImports(db: Database): void {
	let running: Promise<unknown> = Promise.resolve();
	const enqueue = (label: string, task: () => Promise<ImportSummary | undefined>) => {
		running = running.then(task).then(
			(summary) => {
				if (summary !== undefined) console.log(`spansh: ${label} done`, summary);
			},
			(error: unknown) => console.error(`spansh: ${label} failed`, error)
		);
	};

	// A bootstrap stopped halfway leaves the database non-empty; `spansh:import` finishes it.
	enqueue('bootstrap', async () =>
		(await hasSystems(db)) ? undefined : importSpanshFrom(db, SPANSH_DUMPS.populated)
	);

	const scheduleReconcile = () => {
		setTimeout(
			() => {
				enqueue('nightly reconcile', () => importSpanshFrom(db, SPANSH_DUMPS.lastDay));
				scheduleReconcile();
			},
			nextReconcileAt(new Date()).getTime() - Date.now()
		);
	};
	scheduleReconcile();
}

/** The next reconcile time strictly after `now`. */
function nextReconcileAt(now: Date): Date {
	const next = new Date(now);
	next.setUTCHours(RECONCILE_HOUR_UTC, 0, 0, 0);
	if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
	return next;
}
