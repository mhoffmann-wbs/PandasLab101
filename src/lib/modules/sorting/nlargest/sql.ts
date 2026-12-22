// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	top: {
		pandas: String.raw`harvests.nlargest(5, "kg")`,
		sql: 'SELECT *\nFROM harvests\nORDER BY kg DESC, harvest_id\nLIMIT 5;'
	}
} satisfies Record<string, SqlPair>;
