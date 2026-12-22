// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	first: {
		pandas: String.raw`readings.head(3)`,
		sql: 'SELECT *\nFROM readings\nORDER BY reading_id\nLIMIT 3;'
	}
} satisfies Record<string, SqlPair>;
