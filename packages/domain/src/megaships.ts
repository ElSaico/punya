/** Lowell-class names come as "Lowell-Class Science Vessel" or "LTT 12345 Lowell-class Researcher". */
const LOWELL_CLASS = /\bLowell[- ]class\b/i;

/** How many Uplinks a non-dockable megaship carries, from its signal name: two on a Lowell-class, one otherwise. */
export function uplinks(megashipName: string): number {
	return LOWELL_CLASS.test(megashipName) ? 2 : 1;
}
