import { sql, type Column, type SQL } from 'drizzle-orm';
import type { Position } from './position.ts';

/** A system's name and position: all a Reference System needs. */
export interface NamedPosition extends Position {
	name: string;
}

/** The columns of a table that holds systems by name and coordinates. */
interface NamedPositionColumns {
	name: Column;
	x: Column;
	y: Column;
	z: Column;
}

/** Selects a system's name and position from `table`. */
export function namedPositionOf<T extends NamedPositionColumns>({
	name,
	x,
	y,
	z
}: T): Pick<T, keyof NamedPositionColumns> {
	return { name, x, y, z };
}

/**
 * Whether `column` holds `name` in any case, as system names are unique in any case in the game.
 * Matches an index on `lower(column)`.
 */
export function namedInAnyCase(column: Column, name: string): SQL {
	return sql`lower(${column}) = ${name.toLowerCase()}`;
}
