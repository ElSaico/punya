/** Keeps a visitor with no Pledged Power on the home page, where they can pick one (V1-11-05). */
import type { CommanderSettings } from './settings.ts';

/** Whether a visitor at `pathname` must be taken to the home page, `/`. */
export function mustGoHome(pathname: string, settings: CommanderSettings): boolean {
	return settings.pledgedPower === undefined && pathname !== '/';
}
