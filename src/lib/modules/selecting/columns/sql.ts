// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	pick: {
		pandas: String.raw`readings[["module_id", "temp_c"]]`,
		sql: 'SELECT module_id, temp_c\nFROM readings;'
	}
} satisfies Record<string, SqlPair>;
