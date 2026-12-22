// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	slice: {
		pandas: String.raw`readings.iloc[5:11]`,
		sql: 'SELECT *\nFROM readings\nORDER BY reading_id\nLIMIT 6 OFFSET 5;'
	}
} satisfies Record<string, SqlPair>;
