import { customType } from 'drizzle-orm/pg-core';

/** Galactic coordinates in light years, with Sol at the origin. */
export interface Position {
	x: number;
	y: number;
	z: number;
}

/**
 * A PostGIS `POINTZ` in a plain Cartesian space (SRID 0), so distances come out in light years.
 * Written as WKT; read back from the hex EWKB that PostGIS returns.
 */
export const pointZ = customType<{ data: Position; driverData: string }>({
	dataType: () => 'geometry(PointZ, 0)',
	toDriver: ({ x, y, z }) => `POINT Z (${x} ${y} ${z})`,
	fromDriver: parseEwkbPointZ
});

const WKB_POINT = 1;
const EWKB_Z_FLAG = 0x80000000;
const EWKB_SRID_FLAG = 0x20000000;

function parseEwkbPointZ(hex: string): Position {
	const bytes = Buffer.from(hex, 'hex');
	const littleEndian = bytes.readUInt8(0) === 1;
	const type = littleEndian ? bytes.readUInt32LE(1) : bytes.readUInt32BE(1);
	if ((type & 0xffff) !== WKB_POINT || (type & EWKB_Z_FLAG) === 0) {
		throw new Error(`Expected an EWKB POINT Z, got type 0x${type.toString(16)}`);
	}
	let offset = 5 + ((type & EWKB_SRID_FLAG) !== 0 ? 4 : 0);
	const read = () => {
		const value = littleEndian ? bytes.readDoubleLE(offset) : bytes.readDoubleBE(offset);
		offset += 8;
		return value;
	};
	return { x: read(), y: read(), z: read() };
}
