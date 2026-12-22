// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	hotDry: {
		pandas: String.raw`readings.query("temp_c > 25 and humidity_pct < 70")`,
		sql: 'SELECT *\nFROM readings\nWHERE temp_c > 25\n  AND humidity_pct < 70;'
	}
} satisfies Record<string, SqlPair>;
