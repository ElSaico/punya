import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { systems, systemsWithin, type Database } from './index.ts';
import { startTestDatabase, type TestDatabase } from '@punya/db/testing';

const observedAt = new Date('2026-11-26T08:00:00Z');

function system(id64: bigint, name: string, x: number, y: number, z: number) {
	return { id64, name, position: { x, y, z }, powerplayState: 'Unoccupied' as const, observedAt };
}

describe('systemsWithin', () => {
	let testDb: TestDatabase;
	let db: Database;

	beforeAll(async () => {
		testDb = await startTestDatabase();
		db = testDb.db;
		await db
			.insert(systems)
			.values([
				system(10477373803n, 'Sol', 0, 0, 0),
				system(1458376315610n, 'Alpha Centauri', 3.03125, -0.09375, 3.15625),
				system(10477373804n, "Barnard's Star", -3.03125, 1.375, 4.9375),
				system(9467047454n, 'Wolf 359', 3.875, 6.46875, -1.90625),
				system(3932277478114n, 'Lave', 75.75, 48.75, 70.75)
			]);
	});

	afterAll(() => testDb?.stop());

	it('returns systems within the distance of a point, nearest first', async () => {
		const found = await systemsWithin(db, { x: 0, y: 0, z: 0 }, 6);

		expect(found.map((s) => s.name)).toEqual(['Sol', 'Alpha Centauri', "Barnard's Star"]);
		expect(found.map((s) => s.distanceLy)).toEqual([
			0,
			expect.closeTo(4.37712, 5),
			expect.closeTo(5.95466, 5)
		]);
	});

	it('measures from any point and returns each system as stored', async () => {
		const [lave, ...others] = await systemsWithin(db, { x: 75, y: 48, z: 70 }, 2);

		expect(others).toEqual([]);
		expect(lave).toMatchObject({
			id64: 3932277478114n,
			name: 'Lave',
			position: { x: 75.75, y: 48.75, z: 70.75 },
			powerplayState: 'Unoccupied',
			conflictProgress: [],
			strongholdCarrier: false,
			observedAt
		});
	});
});
