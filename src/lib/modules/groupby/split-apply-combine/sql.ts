// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	mean: {
		pandas: String.raw`readings.groupby("module_id")["temp_c"].mean()`,
		sql: 'SELECT module_id, AVG(temp_c) AS temp_c\nFROM readings\nGROUP BY module_id\nORDER BY module_id;',
		index: true
	}
} satisfies Record<string, SqlPair>;
