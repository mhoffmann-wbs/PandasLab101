// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	planting: {
		pandas: String.raw`harvests[["planting_id"]].drop_duplicates()`,
		sql: 'SELECT DISTINCT planting_id\nFROM harvests;'
	}
} satisfies Record<string, SqlPair>;
