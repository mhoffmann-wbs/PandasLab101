// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	notWarm: {
		pandas: String.raw`readings[~(readings["temp_c"] > 22)]`,
		sql: 'SELECT *\nFROM readings\nWHERE NOT (temp_c > 22)\n   OR temp_c IS NULL;'
	}
} satisfies Record<string, SqlPair>;
