// The SQL equivalent of the module's pandas code, shown with <SqlCompare> when the SQL toggle is
// on. `sql/pairs.test.ts` checks that pandas, PostgreSQL and SQLite return the same rows.
import type { SqlPair } from '#lib/sql/pair.ts';

export default {
	moving: {
		pandas: String.raw`readings.query("module_id == 'TYC'")["temp_c"].rolling(3, min_periods=1).mean()`,
		sql: "SELECT AVG(temp_c) OVER (\n  PARTITION BY module_id\n  ORDER BY taken_at\n  ROWS BETWEEN 2 PRECEDING AND CURRENT ROW\n) AS temp_c\nFROM readings\nWHERE module_id = 'TYC'\nORDER BY taken_at;"
	}
} satisfies Record<string, SqlPair>;
