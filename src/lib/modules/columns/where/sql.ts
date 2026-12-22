// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	clean: {
		pandas: String.raw`readings["temp_c"].mask(readings["temp_c"] > 30)`,
		sql: 'SELECT CASE WHEN temp_c > 30 THEN NULL ELSE temp_c END AS temp_c\nFROM readings;'
	}
} satisfies Record<string, SqlPair>;
