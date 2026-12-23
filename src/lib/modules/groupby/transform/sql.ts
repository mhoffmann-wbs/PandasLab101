// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	deviation: {
		pandas: String.raw`readings.assign(module_mean=readings.groupby("module_id")["temp_c"].transform("mean"))`,
		sql: 'SELECT *, AVG(temp_c) OVER (PARTITION BY module_id) AS module_mean\nFROM readings\nORDER BY reading_id;'
	}
} satisfies Record<string, SqlPair>;
