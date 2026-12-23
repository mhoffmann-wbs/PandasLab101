// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	size: {
		pandas: String.raw`readings.groupby("module_id", as_index=False).size()`,
		sql: 'SELECT module_id, COUNT(*) AS size\nFROM readings\nGROUP BY module_id\nORDER BY module_id;'
	}
} satisfies Record<string, SqlPair>;
