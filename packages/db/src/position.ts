import { customType } from 'drizzle-orm/pg-core';

/** Galactic coordinates in light years, with Sol at the origin. */
export interface Position {
	x: number;
	y: number;
	z: number;
}

/**
 * A PostGIS `POINTZ` in a plain Cartesian space (SRID 0), so distances come out in light years.
 * Only ever generated from plain coordinate columns and used in SQL for the spatial index, never
 * read back: the coordinate columns are the readable copy.
 */
export const pointZ = customType<{ data: never; driverData: never }>({
	dataType: () => 'geometry(PointZ, 0)'
});
