// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	change: {
		pandas: String.raw`readings.assign(change=readings.groupby("module_id")["temp_c"].diff())[["reading_id", "change"]]`,
		sql: 'SELECT reading_id,\n       temp_c - LAG(temp_c) OVER (PARTITION BY module_id ORDER BY taken_at) AS change\nFROM readings\nORDER BY reading_id;'
	}
} satisfies Record<string, SqlPair>;
