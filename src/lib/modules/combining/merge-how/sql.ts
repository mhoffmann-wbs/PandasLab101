// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	left: {
		pandas: String.raw`plantings.merge(harvests, on="planting_id", how="left")`,
		sql: 'SELECT p.*, h.harvest_id, h.harvested, h.kg, h.grade\nFROM plantings p\nLEFT JOIN harvests h ON h.planting_id = p.planting_id\nORDER BY p.planting_id, h.harvest_id;'
	}
} satisfies Record<string, SqlPair>;
