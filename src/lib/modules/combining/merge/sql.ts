// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	harvests: {
		pandas: String.raw`harvests.merge(plantings, on="planting_id")`,
		sql: 'SELECT h.*, p.crop_id, p.module_id, p.sown, p.plants\nFROM harvests h\nJOIN plantings p ON p.planting_id = h.planting_id\nORDER BY h.harvest_id;'
	}
} satisfies Record<string, SqlPair>;
